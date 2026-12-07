import { Account, AccountType, TransactionType } from './types';

export const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = {
  checking: 'Corriente',
  savings: 'Ahorros',
};

export const TRANSACTION_TYPE_LABEL: Record<TransactionType, string> = {
  credit: 'Crédito',
  debit: 'Débito',
};

/** La cuenta no tiene número propio: se muestran los últimos 4 caracteres de su id. */
export const maskedAccountNumber = (account: Pick<Account, 'id'>) =>
  `•••• ${account.id.replace(/-/g, '').slice(-4).toUpperCase()}`;

/** "ana.perez@correo.com" → "Ana": el modelo de usuario solo guarda el correo. */
export function greetingName(email: string): string {
  const first = email.split('@')[0].split(/[._\-+]/)[0] ?? '';
  return first ? first.charAt(0).toUpperCase() + first.slice(1) : email;
}

export const DESCRIPTION_MAX_LENGTH = 60;
export const PASSWORD_MIN_LENGTH = 8;
