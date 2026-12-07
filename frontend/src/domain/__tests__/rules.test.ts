import { greetingName, maskedAccountNumber } from '../account';
import { appError, LOGIN_ERROR_MESSAGES } from '../errors';
import { validateLogin, validateRegister } from '../validation';

describe('reglas de presentación de la cuenta', () => {
  it('saluda con la primera parte del correo', () => {
    expect(greetingName('ana.perez@correo.com')).toBe('Ana');
    expect(greetingName('juan@correo.com')).toBe('Juan');
  });

  it('enmascara el número con los últimos 4 caracteres del id', () => {
    expect(maskedAccountNumber({ id: 'a1b2c3d4-0000-0000-0000-00000000ab21' })).toBe('•••• AB21');
  });
});

describe('mapeo de errores', () => {
  it('traduce cada código a un mensaje claro', () => {
    expect(appError('INSUFFICIENT_FUNDS').message).toBe(
      'Saldo insuficiente. El monto supera tu saldo disponible.',
    );
    expect(appError('ACCOUNT_CLOSED').message).toMatch(/cerrada/);
  });

  it('usa el mensaje del servidor solo para VALIDATION_ERROR', () => {
    expect(appError('VALIDATION_ERROR', 'Ya existe un usuario.').message).toBe(
      'Ya existe un usuario.',
    );
    expect(appError('INSUFFICIENT_FUNDS', 'detalle interno').message).not.toBe('detalle interno');
  });

  it('trata un código desconocido como UNKNOWN y permite mensajes por contexto', () => {
    expect(appError('ALGO_RARO').code).toBe('UNKNOWN');
    expect(appError('UNAUTHENTICATED', undefined, LOGIN_ERROR_MESSAGES).message).toBe(
      'Correo o contraseña incorrectos. Inténtalo de nuevo.',
    );
  });
});

describe('validación de formularios', () => {
  it('valida el registro con los mensajes del diseño', () => {
    expect(
      validateRegister({ email: 'ana.perez@correo', password: '12345', confirmPassword: '123456' }),
    ).toEqual({
      email: 'Ingresa un correo válido.',
      password: 'Debe tener al menos 8 caracteres.',
      confirmPassword: 'Las contraseñas no coinciden.',
    });
    expect(
      validateRegister({ email: 'a@b.com', password: 'solotexto', confirmPassword: 'solotexto' })
        .password,
    ).toBe('Debe incluir al menos una letra y un número.');
    expect(
      validateRegister({ email: 'a@b.com', password: 'secret123', confirmPassword: 'secret123' }),
    ).toEqual({});
  });

  it('exige correo y contraseña en el login', () => {
    expect(validateLogin({ email: ' ', password: '' })).toEqual({
      email: 'Ingresa tu correo electrónico.',
      password: 'Ingresa tu contraseña.',
    });
  });
});
