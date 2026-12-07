import { PASSWORD_MIN_LENGTH } from './account';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface RegisterErrors {
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export function validateRegister(input: {
  email: string;
  password: string;
  confirmPassword: string;
}): RegisterErrors {
  const errors: RegisterErrors = {};
  if (!EMAIL.test(input.email.trim())) errors.email = 'Ingresa un correo válido.';
  if (input.password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `Debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`;
  } else if (!/[A-Za-z]/.test(input.password) || !/\d/.test(input.password)) {
    errors.password = 'Debe incluir al menos una letra y un número.';
  }
  if (input.confirmPassword !== input.password)
    errors.confirmPassword = 'Las contraseñas no coinciden.';
  return errors;
}

export function validateLogin(input: { email: string; password: string }) {
  return {
    email: input.email.trim() ? undefined : 'Ingresa tu correo electrónico.',
    password: input.password ? undefined : 'Ingresa tu contraseña.',
  };
}
