import { formatAmountInput, formatMoney, parseAmountToCents } from '../money';

describe('formatMoney', () => {
  it.each([
    [1_250_000, 'DOP', 'RD$ 12,500.00'],
    [0, 'DOP', 'RD$ 0.00'],
    [5, 'DOP', 'RD$ 0.05'],
    [342_050, 'DOP', 'RD$ 3,420.50'],
    [120_000, 'USD', 'US$ 1,200.00'],
    [123_456_789_01, 'DOP', 'RD$ 123,456,789.01'],
    [-1_000, 'DOP', '−RD$ 10.00'],
  ])('%p centavos en %s → %s', (cents, currency, expected) => {
    expect(formatMoney(cents, currency)).toBe(expected);
  });
});

describe('parseAmountToCents', () => {
  it.each([
    ['5,000.00', 500_000],
    ['5000', 500_000],
    ['0.5', 50],
    ['0.05', 5],
    ['12,500.99', 1_250_099],
  ])('"%s" → %p centavos', (input, expected) => {
    expect(parseAmountToCents(input)).toBe(expected);
  });

  it.each(['', 'abc', '1.234', '-5', '1.2.3'])('"%s" no es un monto válido', (input) => {
    expect(parseAmountToCents(input)).toBeNull();
  });
});

describe('formatAmountInput', () => {
  it.each([
    ['5000', '5,000'],
    ['5000.5', '5,000.5'],
    ['5000.567', '5,000.56'],
    ['0005', '5'],
    ['.5', '0.5'],
    ['1a2b3', '123'],
  ])('"%s" → "%s"', (input, expected) => {
    expect(formatAmountInput(input)).toBe(expected);
  });
});
