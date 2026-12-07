export type AccountType = 'checking' | 'savings';
export type AccountStatus = 'active' | 'closed';
export type TransactionType = 'credit' | 'debit';
export type Currency = 'DOP' | 'USD' | (string & {});

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  currency: Currency;
  balance: number;
  status: AccountStatus;
  createdAt: string;
}

export interface Transaction {
  id: string;
  accountId: string;
  type: TransactionType;
  amount: number;
  balanceAfter: number;
  description: string | null;
  createdAt: string;
}

export interface AccountSummary {
  accountId: string;
  currency: Currency;
  balance: number;
  totalCredits: number;
  totalDebits: number;
}

export interface TransactionFilter {
  type?: TransactionType;
  from?: Date;
  to?: Date;
}

export interface Session {
  token: string;
  email: string;
}
