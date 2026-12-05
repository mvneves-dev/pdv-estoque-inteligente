export type FormaPagamento = 'pix' | 'credito' | 'debito' | 'dinheiro';
export type StatusVenda = 'concluida' | 'estornada';
export type TipoMovimentacao = 'ENTRADA_COMPRA' | 'SAIDA_VENDA' | 'ESTORNO_VENDA' | 'AJUSTE_INVENTARIO' | 'PERDA_AVARIA';
export interface Produto { id:string; sku:string; codigoBarras:string; nome:string; categoria:string; custo:number; preco:number; estoque:number; estoqueMinimo:number; ativo:boolean; criadoEm:string }
export interface ItemCarrinho { produtoId:string; quantidade:number }
export interface ItemVenda { produtoId:string; sku:string; nome:string; quantidade:number; precoUnitario:number; custoUnitario:number; subtotal:number }
export interface Venda { id:string; numero:number; criadaEm:string; itens:ItemVenda[]; subtotal:number; desconto:number; total:number; custoTotal:number; lucroBruto:number; formaPagamento:FormaPagamento; valorRecebido:number; troco:number; status:StatusVenda; estornadaEm?:string; motivoEstorno?:string }
export interface MovimentacaoEstoque { id:string; produtoId:string; sku:string; nomeProduto:string; tipo:TipoMovimentacao; quantidade:number; saldoAnterior:number; saldoResultante:number; motivo:string; referencia?:string; criadaEm:string }
export interface ItemCurvaABC { produtoId:string;sku:string;nome:string;categoria:string;quantidadeVendida:number;faturamento:number;lucroBruto:number;percentual:number;percentualAcumulado:number;classe:'A'|'B'|'C';prioridade:'Crítica'|'Atenção'|'Estável';estoque:number;estoqueMinimo:number }
export interface ConfigIA { apiKey:string;baseUrl:string;model:string }
export interface EstadoPDV { produtos:Produto[];vendas:Venda[];movimentacoes:MovimentacaoEstoque[];proximaVenda:number;configIA:ConfigIA }
export type Navegacao = 'caixa'|'estoque'|'historico'|'abc';
