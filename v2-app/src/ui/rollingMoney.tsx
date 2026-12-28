import { useEffect, useRef, useState } from 'react';
import { formatMoney } from './format';

/**
 * Equivalente leve ao NumberFlow para o HUD: dígitos rolam com
 * transform, sem dependência nova e sem esconder o valor de leitores
 * de tela. Separadores pt-BR ficam estáveis; só algarismos animam.
 */
export function RollingMoney({ value }: { value: number }) {
  // Throttle visual (~10/s): em idle rápido o dígito não vira ruído.
  const [shown, setShown] = useState(value);
  const lastShownAt = useRef(0);
  useEffect(() => {
    const wait = Math.max(0, 100 - (Date.now() - lastShownAt.current));
    const timer = setTimeout(() => {
      lastShownAt.current = Date.now();
      setShown(value);
    }, wait);
    return () => clearTimeout(timer);
  }, [value]);
  const formatted = formatMoney(shown);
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
