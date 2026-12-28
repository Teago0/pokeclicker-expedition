import { formatMoney } from './format';

/**
 * Equivalente leve ao NumberFlow para o HUD: dígitos rolam com
 * transform, sem dependência nova e sem esconder o valor de leitores
 * de tela. Separadores pt-BR ficam estáveis; só algarismos animam.
 */
export function RollingMoney({ value }: { value: number }) {
  const formatted = formatMoney(value);
  const chars = [...formatted];
  return (
    <span className="rolling-money" role="img" aria-label={`Dinheiro: ₽ ${formatted}`}>
      <span className="rolling-money-symbol" aria-hidden="true">₽</span>
      <span className="rolling-money-digits" aria-hidden="true">
        {chars.map((char, index) => {
          const fromRight = chars.length - index;
          if (!/\d/.test(char)) {
            return (
              <span key={`sep-${fromRight}`} className="rolling-separator">
                {char}
              </span>
            );
          }
          const digit = Number(char);
          return (
            <span key={`digit-${fromRight}`} className="rolling-digit">
              <span
                className="rolling-digit-column"
                style={{ transform: `translateY(-${digit}em)` }}
              >
                {Array.from({ length: 10 }, (_, n) => (
                  <span key={n} className="rolling-digit-value">{n}</span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
