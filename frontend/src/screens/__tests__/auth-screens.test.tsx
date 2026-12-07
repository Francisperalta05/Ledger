import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { LOGIN, REGISTER } from '../../data/graphql/operations';
import { sessionStorage } from '../../data/session-storage';
import {
  anyVariables,
  graphqlError,
  renderWithProviders,
  screenProps,
} from '../../test-utils/render';
import { LoginScreen } from '../LoginScreen';
import { RegisterScreen } from '../RegisterScreen';

const authResult = (field: 'login' | 'register') => ({
  data: {
    [field]: {
      accessToken: 'jwt',
      user: { __typename: 'User', id: 'u1', email: 'ana@correo.com' },
    },
  },
});

async function fillLogin(email: string, password: string) {
  await fireEvent.changeText(screen.getByTestId('email-input'), email);
  await fireEvent.changeText(screen.getByTestId('password-input'), password);
  await fireEvent.press(screen.getByRole('button', { name: 'Iniciar sesión' }));
}

describe('LoginScreen', () => {
  it('muestra el estado de carga y guarda la sesión al iniciar', async () => {
    await renderWithProviders(<LoginScreen {...screenProps('Login', undefined)} />, {
      session: null,
      mocks: [
        {
          request: { query: LOGIN, variables: anyVariables },
          result: authResult('login'),
          delay: 300,
        },
      ],
    });

    await fillLogin('ana@correo.com', 'secret123');

    expect(await screen.findByRole('button', { name: 'Iniciando sesión…' })).toBeDisabled();
    await waitFor(async () =>
      expect(await sessionStorage.load()).toEqual({ token: 'jwt', email: 'ana@correo.com' }),
    );
  });

  it('muestra el error de credenciales del diseño', async () => {
    await renderWithProviders(<LoginScreen {...screenProps('Login', undefined)} />, {
      session: null,
      mocks: [
        {
          request: { query: LOGIN, variables: anyVariables },
          result: graphqlError('UNAUTHENTICATED'),
        },
      ],
    });

    await fillLogin('ana@correo.com', 'incorrecta');

    expect(
      await screen.findByText('Correo o contraseña incorrectos. Inténtalo de nuevo.'),
    ).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByTestId('password-input'), 'otra-clave1');
    expect(screen.queryByText('Correo o contraseña incorrectos. Inténtalo de nuevo.')).toBeNull();
  });

  it('valida campos vacíos sin llamar a la API y navega a registro', async () => {
    const props = screenProps('Login', undefined);
    await renderWithProviders(<LoginScreen {...props} />, { session: null });

    await fireEvent.press(screen.getByRole('button', { name: 'Iniciar sesión' }));
    expect(screen.getByText('Ingresa tu correo electrónico.')).toBeOnTheScreen();

    await fireEvent.press(screen.getByText('Crear cuenta'));
    expect(props.navigation.navigate).toHaveBeenCalledWith('Register');
  });
});

describe('RegisterScreen', () => {
  const fill = async (email: string, password: string, confirm: string) => {
    await fireEvent.changeText(screen.getByTestId('register-email-input'), email);
    await fireEvent.changeText(screen.getByTestId('register-password-input'), password);
    await fireEvent.changeText(screen.getByTestId('register-confirm-input'), confirm);
    await fireEvent.press(screen.getByRole('button', { name: 'Crear cuenta' }));
  };

  it('muestra los errores de validación del diseño', async () => {
    await renderWithProviders(<RegisterScreen {...screenProps('Register', undefined)} />, {
      session: null,
    });

    await fill('ana.perez@correo', '12345', '123456');

    expect(screen.getByText('Ingresa un correo válido.')).toBeOnTheScreen();
    expect(screen.getByText('Debe tener al menos 8 caracteres.')).toBeOnTheScreen();
    expect(screen.getByText('Las contraseñas no coinciden.')).toBeOnTheScreen();
  });

  it('muestra el error del servidor (correo ya registrado)', async () => {
    await renderWithProviders(<RegisterScreen {...screenProps('Register', undefined)} />, {
      session: null,
      mocks: [
        {
          request: { query: REGISTER, variables: anyVariables },
          result: graphqlError(
            'VALIDATION_ERROR',
            'Ya existe un usuario registrado con ese correo.',
          ),
        },
      ],
    });

    await fill('ana@correo.com', 'secret123', 'secret123');

    expect(
      await screen.findByText('Ya existe un usuario registrado con ese correo.'),
    ).toBeOnTheScreen();
  });

  it('registra e inicia sesión', async () => {
    await renderWithProviders(<RegisterScreen {...screenProps('Register', undefined)} />, {
      session: null,
      mocks: [
        { request: { query: REGISTER, variables: anyVariables }, result: authResult('register') },
      ],
    });

    await fill('ana@correo.com', 'secret123', 'secret123');

    await waitFor(async () => expect(await sessionStorage.load()).toMatchObject({ token: 'jwt' }));
  });
});
