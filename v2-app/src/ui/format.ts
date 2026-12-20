export function formatMoney(value: number): string {
  return Math.floor(value).toLocaleString('pt-BR');
}

/** Decimal pt-BR com uma casa: 120,8 (não 120.8) — mesmo padrão do ₽. */
export function formatDecimal(value: number): string {
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}
