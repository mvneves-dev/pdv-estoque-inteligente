import type { MovimentacaoEstoque, Produto, Venda, FormaPagamento } from './tipos';

const agora = Date.now();
const isoDiasAtras = (dias:number, hora=12) => { const d=new Date(agora-dias*86_400_000); d.setHours(hora,0,0,0); return d.toISOString(); };
const moeda=(valor:number)=>Math.round((valor+Number.EPSILON)*100)/100;
const catalogo = [
  ['p01','ELE-001','7891000000014','Notebook 14 polegadas','Computadores',2599,3499,15,5],
  ['p02','ACE-001','7891000000021','Mouse sem fio','Acessórios',48,89.9,16,6],
  ['p03','ACE-002','7891000000038','Teclado mecânico compacto','Acessórios',179,299,8,4],
  ['p04','TEL-001','7891000000045','Monitor IPS 24 polegadas','Monitores',620,899,10,4],
  ['p05','AUD-001','7891000000052','Headset USB','Áudio',115,189.9,7,3],
  ['p06','ACE-003','7891000000069','Hub USB-C 6 portas','Acessórios',92,159,5,3],
  ['p07','ACE-004','7891000000076','Webcam Full HD','Acessórios',145,229,12,4],
  ['p08','ARM-001','7891000000083','SSD externo 1 TB','Armazenamento',420,599,9,3],
  ['p09','ARM-002','7891000000090','Pen drive 64 GB','Armazenamento',24,45,30,8],
  ['p10','CAB-001','7891000000106','Cabo USB-C 1 m','Cabos',18,34.9,25,8],
  ['p11','CAB-002','7891000000113','Carregador USB-C 30 W','Cabos',68,119,18,5],
  ['p12','ACE-005','7891000000120','Suporte articulado para notebook','Acessórios',75,139,12,4],
  ['p13','RED-001','7891000000137','Roteador Wi-Fi dual band','Redes',185,289,7,3],
  ['p14','ACE-006','7891000000144','Mousepad amplo','Acessórios',32,59.9,14,5],
  ['p15','TEL-002','7891000000151','Cabo HDMI 2 m','Cabos',22,39.9,20,7],
  ['p16','ENE-001','7891000000168','Filtro de linha 5 tomadas','Energia',39,69.9,12,4]
] as const;
type CatalogTuple=typeof catalogo[number];
const itensVenda: { produtos: [CatalogTuple[0],number][]; pagamento: FormaPagamento; desconto: number }[] = [
  {produtos:[['p01',1],['p02',2]],pagamento:'credito',desconto:0},
  {produtos:[['p04',1],['p03',1]],pagamento:'pix',desconto:10},
  {produtos:[['p06',1],['p02',3]],pagamento:'debito',desconto:0},
  {produtos:[['p10',1],['p05',1]],pagamento:'dinheiro',desconto:0},
  {produtos:[['p01',1],['p06',1]],pagamento:'pix',desconto:0},
  {produtos:[['p03',2],['p04',1]],pagamento:'credito',desconto:15},
  {produtos:[['p02',4],['p05',2]],pagamento:'dinheiro',desconto:0},
  {produtos:[['p11',1],['p12',2]],pagamento:'pix',desconto:0},
  {produtos:[['p01',1],['p14',1]],pagamento:'debito',desconto:0},
  {produtos:[['p06',3],['p03',2]],pagamento:'credito',desconto:0},
  {produtos:[['p02',4],['p05',3]],pagamento:'pix',desconto:5},
  {produtos:[['p13',1],['p04',1]],pagamento:'dinheiro',desconto:0}
];
const porId=new Map(catalogo.map(p=>[p[0],p]));
const unidadesVendidas=new Map<string,number>();
for(const venda of itensVenda)for(const [id,qty] of venda.produtos)unidadesVendidas.set(id,(unidadesVendidas.get(id)??0)+qty);
export const produtosExemplo:Produto[]=catalogo.map(([id,sku,codigoBarras,nome,categoria,custo,preco,estoque,estoqueMinimo])=>({id,sku,codigoBarras,nome,categoria,custo,preco,estoque:estoque-(unidadesVendidas.get(id)??0),estoqueMinimo,ativo:true,criadoEm:isoDiasAtras(24)}));
const saldo=new Map<string,number>(catalogo.map(p=>[p[0],p[7]]));
export const vendasExemplo:Venda[]=itensVenda.map((spec,index)=>{const itens=spec.produtos.map(([id,quantidade])=>{const p=porId.get(id)!;const item:Venda['itens'][number]={produtoId:id,sku:p[1],nome:p[3],quantidade,precoUnitario:p[6],custoUnitario:p[5],subtotal:moeda(p[6]*quantidade)};return item});const subtotal=moeda(itens.reduce((n,x)=>n+x.subtotal,0)),desconto=moeda(spec.desconto),total=Math.max(0,moeda(subtotal-desconto)),custoTotal=moeda(itens.reduce((n,x)=>n+x.custoUnitario*x.quantidade,0));return{id:`venda-demo-${String(index+1).padStart(4,'0')}`,numero:index+1,criadaEm:isoDiasAtras(index%7,index%2?15:10),itens,subtotal,desconto,total,custoTotal,lucroBruto:moeda(total-custoTotal),formaPagamento:spec.pagamento,valorRecebido:spec.pagamento==='dinheiro'?Math.ceil(total/20)*20:total,troco:spec.pagamento==='dinheiro'?moeda(Math.ceil(total/20)*20-total):0,status:'concluida'};});
export const movimentacoesExemplo:MovimentacaoEstoque[]=[];
for(const p of catalogo){const saldoInicial=p[7];movimentacoesExemplo.push({id:`entrada-demo-${p[0]}`,produtoId:p[0],sku:p[1],nomeProduto:p[3],tipo:'ENTRADA_COMPRA',quantidade:saldoInicial,saldoAnterior:0,saldoResultante:saldoInicial,motivo:'Carga inicial de demonstração',criadaEm:isoDiasAtras(24)});saldo.set(p[0],saldoInicial);}
for(const venda of vendasExemplo){for(const item of venda.itens){const anterior=saldo.get(item.produtoId)??0,resultante=anterior-item.quantidade;saldo.set(item.produtoId,resultante);movimentacoesExemplo.push({id:`saida-${venda.id}-${item.produtoId}`,produtoId:item.produtoId,sku:item.sku,nomeProduto:item.nome,tipo:'SAIDA_VENDA',quantidade:-item.quantidade,saldoAnterior:anterior,saldoResultante:resultante,motivo:`Venda #${String(venda.numero).padStart(4,'0')}`,referencia:venda.id,criadaEm:venda.criadaEm});}}
movimentacoesExemplo.sort((a,b)=>Date.parse(b.criadaEm)-Date.parse(a.criadaEm)||b.id.localeCompare(a.id));
