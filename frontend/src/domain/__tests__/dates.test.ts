import {
  endOfDay,
  formatDayLabel,
  formatLastUpdated,
  formatLongDate,
  formatRelativeDateTime,
  formatShortDate,
  startOfDay,
} from '../dates';

const NOW = new Date(2026, 11, 5, 10, 0);

describe('fechas en español', () => {
  it('formatea la fecha larga, corta y la hora', () => {
    expect(formatLongDate(NOW)).toBe('Sábado, 5 de diciembre');
    expect(formatShortDate(new Date(2026, 10, 1))).toBe('01/11/2026');
  });

  it('agrupa por Hoy, Ayer o fecha completa', () => {
    expect(formatDayLabel(new Date(2026, 11, 5, 8, 15), NOW)).toBe('Hoy');
    expect(formatDayLabel(new Date(2026, 11, 4, 16, 40), NOW)).toBe('Ayer');
    expect(formatDayLabel(new Date(2026, 10, 30, 19, 5), NOW)).toBe('Lunes, 30 de noviembre');
  });

  it('muestra fecha relativa corta de un movimiento', () => {
    expect(formatRelativeDateTime(new Date(2026, 11, 5, 8, 15), NOW)).toBe('Hoy · 08:15');
    expect(formatRelativeDateTime(new Date(2026, 10, 30, 7, 0), NOW)).toBe('30 nov · 07:00');
  });

  it('describe la última actualización', () => {
    expect(formatLastUpdated(new Date(2026, 11, 5, 9, 29), NOW)).toBe('hoy, 9:29');
    expect(formatLastUpdated(new Date(2026, 11, 3, 9, 29), NOW)).toBe('3/12, 9:29');
  });

  it('calcula el inicio y el fin del día', () => {
    expect(startOfDay(NOW).getHours()).toBe(0);
    expect(endOfDay(NOW).getMilliseconds()).toBe(999);
  });
});
