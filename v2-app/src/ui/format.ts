export function formatMoney(value: number): string {
  return Math.floor(value).toLocaleString('pt-BR');
}
