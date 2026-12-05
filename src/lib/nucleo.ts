/// <reference types="vite/client" />
import type { ConfigIA, EstadoPDV, MovimentacaoEstoque, Produto, Venda } from './tipos';
import { produtosExemplo, vendasExemplo, movimentacoesExemplo } from './exemplos';

export const PREFIXO_STORAGE = 'app:pdv-estoque-inteligente:';
export const CHAVE_ESTADO = `${PREFIXO_STORAGE}estado`;
const configPadrao: ConfigIA = { apiKey: import.meta.env.VITE_OPENAI_API_KEY ?? '', baseUrl: import.meta.env.VITE_OPENAI_BASE_URL || 'https://api.openai.com', model: import.meta.env.VITE_OPENAI_MODEL || 'gpt-4o-mini' };
export function gerarId(): string { return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`; }
export function formatarMoeda(valor: number): string { return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number.isFinite(valor) ? valor : 0); }
export function formatarDataHora(valor: string): string { const data = new Date(valor); return Number.isNaN(data.getTime()) ? '—' : new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(data); }
export function arredondarMoeda(valor: number): number { return Math.round((valor + Number.EPSILON) * 100) / 100; }
export function estadoInicial(): EstadoPDV { return { produtos: structuredClone(produtosExemplo), vendas: structuredClone(vendasExemplo), movimentacoes: structuredClone(movimentacoesExemplo), proximaVenda: Math.max(0, ...vendasExemplo.map(v => v.numero)) + 1, configIA: { ...configPadrao } }; }
const objeto=(value:unknown):value is Record<string,unknown>=>Boolean(value)&&typeof value==='object'&&!Array.isArray(value);
const string=(value:unknown):value is string=>typeof value==='string';
const finito=(value:unknown):value is number=>typeof value==='number'&&Number.isFinite(value);
const dataValida=(value:unknown)=>string(value)&&!Number.isNaN(Date.parse(value));
function produtoValido(value:unknown):value is Produto{if(!objeto(value))return false;return ['id','sku','codigoBarras','nome','categoria'].every(k=>string(value[k]))&&['custo','preco','estoque','estoqueMinimo'].every(k=>finito(value[k]))&&typeof value.ativo==='boolean'&&dataValida(value.criadoEm)&&Number.isInteger(value.estoque)&&Number.isInteger(value.estoqueMinimo)&&(value.estoque as number)>=0&&(value.estoqueMinimo as number)>=0&&(value.custo as number)>=0&&(value.preco as number)>=0;}
function itemVendaValido(value:unknown):boolean{if(!objeto(value))return false;return string(value.produtoId)&&string(value.sku)&&string(value.nome)&&Number.isInteger(value.quantidade)&&Number(value.quantidade)>0&&['precoUnitario','custoUnitario','subtotal'].every(k=>finito(value[k])&&Number(value[k])>=0);}
function vendaValida(value:unknown):value is Venda{if(!objeto(value))return false;if(!string(value.id)||!Number.isInteger(value.numero)||Number(value.numero)<=0||!dataValida(value.criadaEm)||!Array.isArray(value.itens)||value.itens.length===0||!value.itens.every(itemVendaValido))return false;if(!['subtotal','desconto','total','custoTotal','valorRecebido','troco','lucroBruto'].every(k=>finito(value[k])))return false;if(['subtotal','desconto','total','custoTotal','valorRecebido','troco'].some(k=>Number(value[k])<0)||Number(value.desconto)>Number(value.subtotal))return false;if(Math.abs(Number(value.subtotal)-Number(value.desconto)-Number(value.total))>.02)return false;if(!['pix','credito','debito','dinheiro'].includes(String(value.formaPagamento))||!['concluida','estornada'].includes(String(value.status)))return false;if(value.status==='estornada'&&(!dataValida(value.estornadaEm)||!string(value.motivoEstorno)||!value.motivoEstorno.trim()))return false;return true;}
const tiposMovimentacao=['ENTRADA_COMPRA','SAIDA_VENDA','ESTORNO_VENDA','AJUSTE_INVENTARIO','PERDA_AVARIA'];
function movimentacaoValida(value:unknown):value is MovimentacaoEstoque{if(!objeto(value))return false;if(!['id','produtoId','sku','nomeProduto','motivo'].every(k=>string(value[k]))||!tiposMovimentacao.includes(String(value.tipo))||!dataValida(value.criadaEm))return false;if(!Number.isInteger(value.quantidade)||Number(value.quantidade)===0||!Number.isInteger(value.saldoAnterior)||!Number.isInteger(value.saldoResultante)||Number(value.saldoAnterior)<0||Number(value.saldoResultante)<0)return false;if(Number(value.saldoAnterior)+Number(value.quantidade)!==Number(value.saldoResultante))return false;if(['ENTRADA_COMPRA','ESTORNO_VENDA'].includes(String(value.tipo))&&Number(value.quantidade)<0)return false;if(['SAIDA_VENDA','PERDA_AVARIA'].includes(String(value.tipo))&&Number(value.quantidade)>0)return false;return value.referencia===undefined||string(value.referencia);}
export function validarEstado(value:unknown):value is EstadoPDV{
  if(!objeto(value)||!Array.isArray(value.produtos)||!Array.isArray(value.vendas)||!Array.isArray(value.movimentacoes))return false;
  const produtos:Produto[]=[],vendas:Venda[]=[],movimentacoes:MovimentacaoEstoque[]=[];
  for(const item of value.produtos as unknown[]){if(!produtoValido(item))return false;produtos.push(item);}
  for(const item of value.vendas as unknown[]){if(!vendaValida(item))return false;vendas.push(item);}
  for(const item of value.movimentacoes as unknown[]){if(!movimentacaoValida(item))return false;movimentacoes.push(item);}
  const ids=new Set<string>(),skus=new Set<string>(),barcodes=new Set<string>();
  for(const p of produtos){const sku=p.sku.trim().toLocaleLowerCase('pt-BR');if(ids.has(p.id)||skus.has(sku)||barcodes.has(p.codigoBarras))return false;ids.add(p.id);skus.add(sku);barcodes.add(p.codigoBarras);}
  const productIds=new Set(produtos.map(p=>p.id));
  if(vendas.some(v=>v.itens.some(i=>!productIds.has(i.produtoId)))||movimentacoes.some(m=>!productIds.has(m.produtoId)))return false;
  for(const produto of produtos){const movimentoAtual=movimentacoes.find(m=>m.produtoId===produto.id);if(movimentoAtual?movimentoAtual.saldoResultante!==produto.estoque:produto.estoque!==0)return false;}
  const numeros=new Set<number>(),vendaIds=new Set<string>();for(const v of vendas){if(numeros.has(v.numero)||vendaIds.has(v.id))return false;numeros.add(v.numero);vendaIds.add(v.id);}
  const movementIds=new Set<string>();for(const movement of movimentacoes){if(movementIds.has(movement.id))return false;movementIds.add(movement.id);}
  if(!Number.isInteger(value.proximaVenda)||Number(value.proximaVenda)<=Math.max(0,...numeros))return false;
  const config=value.configIA;if(!objeto(config)||!string(config.apiKey)||!string(config.baseUrl)||!string(config.model))return false;
  return true;
}
export function carregarEstado(): EstadoPDV { try { const raw=localStorage.getItem(CHAVE_ESTADO);if(!raw)return estadoInicial();const parsed:unknown=JSON.parse(raw);if(!validarEstado(parsed))return estadoInicial();return{...parsed,configIA:{...configPadrao,...parsed.configIA,apiKey:parsed.configIA.apiKey||configPadrao.apiKey}};}catch{return estadoInicial();} }
export function salvarEstado(estado:EstadoPDV):void{try{localStorage.setItem(CHAVE_ESTADO,JSON.stringify(estado));}catch{/* armazenamento indisponível no contexto atual */}}
export function exportarBackup(estado:EstadoPDV):void{const backup={produto:'pdv-estoque-inteligente',versao:1,exportadoEm:new Date().toISOString(),estado:{...estado,configIA:{...estado.configIA,apiKey:''}}},blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`backup-pdv-${new Date().toISOString().slice(0,10)}.json`;link.click();URL.revokeObjectURL(url);}
export async function importarBackup(file:File):Promise<EstadoPDV>{const raw:unknown=JSON.parse(await file.text());if(!objeto(raw))throw new Error('O arquivo não contém um backup válido.');const candidate=raw.estado??raw;if(!validarEstado(candidate))throw new Error('O backup está incompleto ou possui dados inválidos.');return{...candidate,configIA:{...configPadrao,...candidate.configIA,apiKey:candidate.configIA.apiKey||configPadrao.apiKey}};}
