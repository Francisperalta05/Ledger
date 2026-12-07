import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StyleSheet, View } from 'react-native';
import { Spinner } from '../components/atoms';
import { useSession } from '../hooks/useSession';
import { AccountDetailScreen } from '../screens/AccountDetailScreen';
import { AccountsScreen } from '../screens/AccountsScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { NewTransactionScreen } from '../screens/NewTransactionScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { TransactionsScreen } from '../screens/TransactionsScreen';
import { colors } from '../theme';
import { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/** Stack único: las pantallas de sesión o las de la app según haya token. */
export function RootNavigator() {
  const { status } = useSession();

  if (status === 'loading') {
    return (
      <View style={styles.splash}>
        <Spinner />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      {status === 'signedIn' ? (
        <Stack.Group screenOptions={{ animationTypeForReplace: 'push' }}>
          <Stack.Screen name="Accounts" component={AccountsScreen} />
          <Stack.Screen name="AccountDetail" component={AccountDetailScreen} />
          <Stack.Screen name="NewTransaction" component={NewTransactionScreen} />
          <Stack.Screen name="Transactions" component={TransactionsScreen} />
        </Stack.Group>
      ) : (
        <Stack.Group screenOptions={{ animationTypeForReplace: 'pop' }}>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </Stack.Group>
      )}
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
});
