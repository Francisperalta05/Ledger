import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TransactionType } from '../domain/types';

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Accounts: undefined;
  AccountDetail: { accountId: string; name: string };
  NewTransaction: { accountId: string; type: TransactionType };
  Transactions: { accountId: string; name: string };
};

export type ScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<
  RootStackParamList,
  T
>;
