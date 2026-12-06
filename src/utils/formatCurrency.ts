const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

/** Formats a numeric monetary value in Brazilian Reais (e.g. R$ 45,00). */
export function formatCurrency(value: number): string {
  return brlFormatter.format(value);
}
