import type { EstadoPDV, ItemCurvaABC } from './tipos';

export function calcularCurvaABC(estado: EstadoPDV): ItemCurvaABC[] {
  const aggregate = new Map<string, { quantidade: number; faturamento: number; lucro: number }>();
  for (const venda of estado.vendas) {
    if (venda.status !== 'concluida') continue;
    let descontoRestante = venda.desconto;
    for (const [index, item] of venda.itens.entries()) {
      const descontoItem = index === venda.itens.length - 1
        ? descontoRestante
        : Math.min(descontoRestante, Math.round((venda.desconto * (item.subtotal / (venda.subtotal || 1)) + Number.EPSILON) * 100) / 100);
      descontoRestante = Math.max(0, descontoRestante - descontoItem);
      const atual = aggregate.get(item.produtoId) ?? { quantidade: 0, faturamento: 0, lucro: 0 };
      const faturamento = Math.max(0, item.subtotal - descontoItem);
      aggregate.set(item.produtoId, { quantidade: atual.quantidade + item.quantidade, faturamento: atual.faturamento + faturamento, lucro: atual.lucro + faturamento - item.custoUnitario * item.quantidade });
    }
  }
  const total = [...aggregate.values()].reduce((sum, item) => sum + item.faturamento, 0);
  if (total <= 0) return [];
  const ranked = [...aggregate.entries()]
    .map(([produtoId, values]) => ({ produto: estado.produtos.find(p => p.id === produtoId), ...values }))
    .filter(item => item.produto)
    .sort((a, b) => b.faturamento - a.faturamento || a.produto!.nome.localeCompare(b.produto!.nome, 'pt-BR'));
  let acumulado = 0;
  return ranked.map(item => {
    const percentual = item.faturamento / total * 100;
    const acumuladoAnterior = acumulado;
    acumulado += percentual;
    const classe: ItemCurvaABC['classe'] = acumuladoAnterior < 80 ? 'A' : acumuladoAnterior < 95 ? 'B' : 'C';
    const produto = item.produto!;
    const prioridade: ItemCurvaABC['prioridade'] = produto.estoque === 0 || produto.estoque < produto.estoqueMinimo
      ? 'Crítica'
      : (classe === 'A' || classe === 'B') && produto.estoque <= produto.estoqueMinimo * 1.5 ? 'Atenção' : 'Estável';
    return { produtoId: produto.id, sku: produto.sku, nome: produto.nome, categoria: produto.categoria, quantidadeVendida: item.quantidade,
      faturamento: Math.round(item.faturamento * 100) / 100, lucroBruto: Math.round(item.lucro * 100) / 100, percentual, percentualAcumulado: acumulado,
      classe, prioridade, estoque: produto.estoque, estoqueMinimo: produto.estoqueMinimo };
  });
}

const quote = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
export function exportarParaCSV(rows: ItemCurvaABC[], filename = 'curva-abc.csv'): void {
  const headers = ['SKU', 'Produto', 'Quantidade vendida', 'Faturamento', 'Lucro bruto', 'Participação (%)', 'Acumulado (%)', 'Classe', 'Prioridade de reposição', 'Estoque', 'Estoque mínimo'];
  const values = rows.map(item => [item.sku, item.nome, item.quantidadeVendida, item.faturamento.toFixed(2), item.lucroBruto.toFixed(2), item.percentual.toFixed(2), item.percentualAcumulado.toFixed(2), item.classe, item.prioridade, item.estoque, item.estoqueMinimo]);
  const content = [headers, ...values].map(row => row.map(quote).join(';')).join('\r\n');
  const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob), anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click(); URL.revokeObjectURL(url);
}
