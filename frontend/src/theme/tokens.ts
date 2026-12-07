export const colors = {
  primary: '#1E4FA8',
  primaryPressed: '#173E85',
  primarySoft: '#EAF0FB',
  primaryLoading: '#3A66B8',
  primaryBorder: '#C9D3E6',
  onPrimaryMuted: '#D6E0F5',
  credit: '#12805C',
  creditSoft: '#E5F3EC',
  debit: '#C2362F',
  debitSoft: '#FBEAE8',
  debitText: '#9C2A24',
  warning: '#6B4500',
  warningSoft: '#FFF3D6',
  warningBorder: '#F2D48A',
  warningDot: '#B7791F',
  textPrimary: '#15181D',
  textStrong: '#3D434E',
  textSecondary: '#5B6270',
  textTertiary: '#737A87',
  textPlaceholder: '#8A919E',
  textDisabled: '#A3A9B4',
  borderStrong: '#D5D9E0',
  border: '#E3E6EB',
  divider: '#EEF0F3',
  disabled: '#E9ECF0',
  neutralSoft: '#F0F2F5',
  background: '#F5F6F8',
  surface: '#FFFFFF',
  overlay: 'rgba(16,20,28,0.45)',
  shadow: 'rgb(16,24,40)',
} as const;

/** Escala base 4. Margen de pantalla 16 · entre tarjetas 12 · entre secciones 24. */
export const spacing = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 24, xl: 32, xxl: 48 } as const;

export const radii = { sm: 6, md: 12, lg: 16, xl: 24, pill: 999 } as const;

export const typography = {
  display: { fontSize: 32, lineHeight: 40, fontWeight: '600', letterSpacing: -0.5 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '600', letterSpacing: -0.4 },
  amount: { fontSize: 24, lineHeight: 30, fontWeight: '600', letterSpacing: -0.3 },
  stateTitle: { fontSize: 20, lineHeight: 26, fontWeight: '600' },
  heading: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' },
  bodySmall: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
} as const;

export const tabularNums = { fontVariant: ['tabular-nums'] } as const;

export const shadows = {
  fab: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 6,
  },
  segment: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
} as const;
