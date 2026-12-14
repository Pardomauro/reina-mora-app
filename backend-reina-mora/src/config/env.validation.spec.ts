import 'reflect-metadata';
import { validateEnv } from './env.validation.js';

const base = {
  DATABASE_URL: 'mysql://user:pass@localhost:3306/db',
  JWT_SECRET: 'x'.repeat(32),
  WHATSAPP_NUMBER: '5491112345678',
  FRONTEND_URL: 'http://localhost:5173',
};

describe('validateEnv', () => {
  it('acepta una configuración mínima y aplica valores por defecto', () => {
    const env = validateEnv(base);
    expect(env.PORT).toBe(3000);
    expect(env.JWT_EXPIRES_IN).toBe('8h');
    expect(env.TRUST_PROXY).toBe(false);
  });

  it('normaliza el número de WhatsApp a solo dígitos', () => {
    expect(validateEnv({ ...base, WHATSAPP_NUMBER: '+54 9 11 1234-5678' }).WHATSAPP_NUMBER).toBe('5491112345678');
  });

  it('rechaza un número de WhatsApp inválido', () => {
    expect(() => validateEnv({ ...base, WHATSAPP_NUMBER: '12ab' })).toThrow(/WHATSAPP_NUMBER/);
  });

  it('acepta varias URLs de frontend separadas por coma', () => {
    const env = validateEnv({ ...base, FRONTEND_URL: 'https://reinamora.com/, https://www.reinamora.com' });
    expect(env.FRONTEND_URL).toEqual(['https://reinamora.com', 'https://www.reinamora.com']);
  });

  it('rechaza una URL de frontend inválida', () => {
    expect(() => validateEnv({ ...base, FRONTEND_URL: 'no es url' })).toThrow(/FRONTEND_URL/);
  });

  it('interpreta TRUST_PROXY "true" / "false"', () => {
    expect(validateEnv({ ...base, TRUST_PROXY: 'true' }).TRUST_PROXY).toBe(true);
    expect(validateEnv({ ...base, TRUST_PROXY: 'false' }).TRUST_PROXY).toBe(false);
  });

  it('valida la zona horaria TZ', () => {
    expect(validateEnv({ ...base, TZ: 'America/Argentina/Buenos_Aires' }).TZ).toBe('America/Argentina/Buenos_Aires');
    expect(() => validateEnv({ ...base, TZ: 'Marte/Olympus' })).toThrow(/TZ/);
  });

  it('exige JWT_SECRET de al menos 32 caracteres y DATABASE_URL mysql', () => {
    expect(() => validateEnv({ ...base, JWT_SECRET: 'corto' })).toThrow(/JWT_SECRET/);
    expect(() => validateEnv({ ...base, DATABASE_URL: 'postgres://x' })).toThrow(/DATABASE_URL/);
  });
});
