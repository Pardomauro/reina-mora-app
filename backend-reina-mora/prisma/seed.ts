import 'dotenv/config';
import bcrypt from 'bcrypt';
// Prisma 7 usa este adaptador oficial para conectarse a MySQL (protocolo compatible).
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { mysqlConfigFromUrl } from '../src/prisma/mysql-config.js';

const BCRYPT_ROUNDS = 12;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Falta la variable de entorno ${name} en .env`);
  return value;
}

const adapter = new PrismaMariaDb(mysqlConfigFromUrl(requireEnv('DATABASE_URL')));
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = requireEnv('ADMIN_EMAIL').toLowerCase().trim();
  const password = requireEnv('ADMIN_PASSWORD');
  const nombre = process.env.ADMIN_NOMBRE ?? 'Administrador';

  if (password.length < 8) {
    throw new Error('ADMIN_PASSWORD debe tener al menos 8 caracteres');
  }

  const existente = await prisma.admin.findUnique({ where: { email } });
  if (existente) {
    console.log(`El admin ${email} ya existe, no se modifica.`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  await prisma.admin.create({ data: { email, passwordHash, nombre } });
  console.log(`Admin ${email} creado.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
