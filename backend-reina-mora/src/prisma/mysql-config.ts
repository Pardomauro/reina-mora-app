/**
 * Convierte una URL `mysql://usuario:pass@host:puerto/base` en la configuración
 * del driver que usa el adaptador oficial de Prisma 7 para MySQL
 * (`@prisma/adapter-mariadb`, compatible con el protocolo de MySQL).
 */
export function mysqlConfigFromUrl(databaseUrl: string) {
  const url = new URL(databaseUrl);
  return {
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, ''),
    connectionLimit: 10,
  };
}
