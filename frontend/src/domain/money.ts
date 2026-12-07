import { Currency } from './types';

const SYMBOLS: Record<string, string> = { DOP: 'RD$', USD: 'US$' };

const groupThousands = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** Centavos → "RD$ 12,500.00". Solo se convierte a pesos al mostrar. */
export function formatMoney(cents: number, currency: Currency = 'DOP'): string {
  const symbol = SYMBOLS[currency] ?? currency;
  const sign = cents < 0 ? '−' : '';
  const abs = Math.abs(Math.trunc(cents));
  const units = Math.floor(abs / 100).toString();
  const decimals = (abs % 100).toString().padStart(2, '0');
  return `${sign}${symbol} ${groupThousands(units)}.${decimals}`;
}

export const currencySymbol = (currency: Currency) => SYMBOLS[currency] ?? currency;

/**
 * Texto escrito por el usuario ("5,000.50", "5000.5") → centavos enteros, sin pasar por
 * aritmética de punto flotante. Devuelve null si el texto no es un monto válido.
 */
export function parseAmountToCents(input: string): number | null {
  const normalized = input.replace(/[,\s]/g, '');
  const match = /^(\d+)(?:\.(\d{0,2}))?$/.exec(normalized);
  if (!match) return null;
  const cents = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  return Number.isSafeInteger(cents) ? cents : null;
}

/** Da formato al monto mientras se escribe: solo dígitos y un punto, 2 decimales, "5,000.50". */
export function formatAmountInput(text: string): string {
  const clean = text.replace(/[^\d.]/g, '');
  const [rawUnits = '', ...rest] = clean.split('.');
  const units = rawUnits.replace(/^0+(?=\d)/, '');
  const grouped = groupThousands(units);
  if (rest.length === 0) return grouped;
  return `${grouped || '0'}.${rest.join('').slice(0, 2)}`;
}
