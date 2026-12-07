const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

const pad = (n: number) => n.toString().padStart(2, '0');
const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export const formatLongDate = (date: Date) =>
  `${DAYS[date.getDay()]}, ${date.getDate()} de ${MONTHS[date.getMonth()]}`;

export const formatTime = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

export const formatShortDate = (date: Date) =>
  `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;

/** "Hoy", "Ayer" o "Lunes, 30 de noviembre": encabezado de grupo en la lista de movimientos. */
export function formatDayLabel(date: Date, now = new Date()): string {
  if (sameDay(date, now)) return 'Hoy';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(date, yesterday)) return 'Ayer';
  return formatLongDate(date);
}

export function formatRelativeDateTime(date: Date, now = new Date()): string {
  const label = formatDayLabel(date, now);
  const day =
    label === 'Hoy' || label === 'Ayer'
      ? label
      : `${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3)}`;
  return `${day} · ${formatTime(date)}`;
}

/** "hoy, 9:29" o "5/12, 9:29": momento de la última sincronización. */
export function formatLastUpdated(date: Date, now = new Date()): string {
  const time = `${date.getHours()}:${pad(date.getMinutes())}`;
  return sameDay(date, now) ? `hoy, ${time}` : `${date.getDate()}/${date.getMonth() + 1}, ${time}`;
}

export const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);

export const endOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
