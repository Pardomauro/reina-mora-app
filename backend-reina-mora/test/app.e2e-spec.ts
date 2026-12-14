import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

/**
 * Pruebas e2e contra la app real (misma configuración que main.ts).
 * Requiere el .env y la base de datos levantada. Solo hace lecturas: no crea datos.
 */
describe('API Reina Mora (e2e)', () => {
  let app: NestExpressApplication;
  let server: ReturnType<NestExpressApplication['getHttpServer']>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = configureApp(moduleRef.createNestApplication<NestExpressApplication>());
    await app.init();
    server = app.getHttpServer();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api responde el estado y envía encabezados de seguridad', async () => {
    const res = await request(server).get('/api').expect(200);
    expect(res.body).toMatchObject({ servicio: 'reina-mora-api', estado: 'ok' });
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('el catálogo es público', async () => {
    const res = await request(server).get('/api/productos').expect(200);
    expect(res.body).toHaveProperty('data');
    expect(res.body).toHaveProperty('meta');
    await request(server).get('/api/categorias').expect(200);
  });

  it.each(['/api/admin/productos', '/api/admin/pedidos', '/api/admin/perdidas', '/api/admin/estadisticas/resumen'])(
    '%s exige token',
    async (ruta) => {
      await request(server).get(ruta).expect(401);
    },
  );

  it('rechaza un token inválido', async () => {
    await request(server).get('/api/auth/me').set('Authorization', 'Bearer abc.def.ghi').expect(401);
  });

  it('login con credenciales incorrectas -> 401 con mensaje genérico', async () => {
    const res = await request(server)
      .post('/api/auth/login')
      .send({ email: 'nadie@ejemplo.com', password: 'incorrecta123' })
      .expect(401);
    expect(res.body.message).toBe('Email o contraseña incorrectos');
  });

  it('rechaza campos que no están en el DTO', async () => {
    await request(server)
      .post('/api/auth/login')
      .send({ email: 'nadie@ejemplo.com', password: 'incorrecta123', esAdmin: true })
      .expect(400);
  });

  it('CORS permite solo el frontend configurado', async () => {
    const [permitido] = app.get(ConfigService).getOrThrow<string[]>('FRONTEND_URL');
    const ok = await request(server).get('/api').set('Origin', permitido);
    expect(ok.headers['access-control-allow-origin']).toBe(permitido);
    const otro = await request(server).get('/api').set('Origin', 'https://sitio-malicioso.com');
    expect(otro.headers['access-control-allow-origin']).toBeUndefined();
  });
});
