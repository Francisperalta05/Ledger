import { gql, TypedDocumentNode } from '@apollo/client';
import {
  Account,
  AccountSummary,
  AccountType,
  Transaction,
  TransactionType,
} from '../../domain/types';

const ACCOUNT_FIELDS = gql`
  fragment AccountFields on Account {
    id
    name
    type
    currency
    balance
    status
    createdAt
  }
`;

const TRANSACTION_FIELDS = gql`
  fragment TransactionFields on Transaction {
    id
    accountId
    type
    amount
    balanceAfter
    description
    createdAt
  }
`;

interface AuthPayload {
  accessToken: string;
  user: { id: string; email: string };
}

export const LOGIN: TypedDocumentNode<
  { login: AuthPayload },
  { input: { email: string; password: string } }
> = gql`
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      accessToken
      user {
        id
        email
      }
    }
  }
`;

export const REGISTER: TypedDocumentNode<
  { register: AuthPayload },
  { input: { email: string; password: string } }
> = gql`
  mutation Register($input: RegisterInput!) {
    register(input: $input) {
      accessToken
      user {
        id
        email
      }
    }
  }
`;

export const MY_ACCOUNTS: TypedDocumentNode<{ myAccounts: Account[] }, Record<string, never>> = gql`
  query MyAccounts {
    myAccounts {
      ...AccountFields
    }
  }
  ${ACCOUNT_FIELDS}
`;

export const ACCOUNT: TypedDocumentNode<{ account: Account }, { id: string }> = gql`
  query Account($id: ID!) {
    account(id: $id) {
      ...AccountFields
    }
  }
  ${ACCOUNT_FIELDS}
`;

export const CREATE_ACCOUNT: TypedDocumentNode<
  { createAccount: Account },
  { input: { name: string; type: AccountType; currency: string } }
> = gql`
  mutation CreateAccount($input: CreateAccountInput!) {
    createAccount(input: $input) {
      ...AccountFields
    }
  }
  ${ACCOUNT_FIELDS}
`;

export const ACCOUNT_SUMMARY: TypedDocumentNode<
  { accountSummary: AccountSummary },
  { accountId: string }
> = gql`
  query AccountSummary($accountId: ID!) {
    accountSummary(accountId: $accountId) {
      accountId
      currency
      balance
      totalCredits
      totalDebits
    }
  }
`;

export interface TransactionsData {
  transactions: { items: Transaction[]; total: number; hasNextPage: boolean };
}

export interface TransactionsVariables {
  accountId: string;
  filter?: { type?: TransactionType; from?: string; to?: string };
  page?: { limit?: number; offset?: number };
}

export const TRANSACTIONS: TypedDocumentNode<TransactionsData, TransactionsVariables> = gql`
  query Transactions($accountId: ID!, $filter: TransactionFilterInput, $page: PageInput) {
    transactions(accountId: $accountId, filter: $filter, page: $page) {
      total
      hasNextPage
      items {
        ...TransactionFields
      }
    }
  }
  ${TRANSACTION_FIELDS}
`;

export interface TransactionInput {
  accountId: string;
  amount: number;
  description?: string | null;
  idempotencyKey?: string;
}

export const CREDIT_ACCOUNT: TypedDocumentNode<
  { creditAccount: Transaction },
  { input: TransactionInput }
> = gql`
  mutation CreditAccount($input: TransactionInput!) {
    creditAccount(input: $input) {
      ...TransactionFields
    }
  }
  ${TRANSACTION_FIELDS}
`;

export const DEBIT_ACCOUNT: TypedDocumentNode<
  { debitAccount: Transaction },
  { input: TransactionInput }
> = gql`
  mutation DebitAccount($input: TransactionInput!) {
    debitAccount(input: $input) {
      ...TransactionFields
    }
  }
  ${TRANSACTION_FIELDS}
`;
