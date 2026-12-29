import {Pool} from "pg";

const databaseUrl = process.env.DATABASE_URL || '';
const isLocalDatabase =
  databaseUrl.includes('localhost') ||
  databaseUrl.includes('127.0.0.1');

const pool = new Pool({
  connectionString: databaseUrl || undefined,
  ssl: isLocalDatabase
    ? false
    : process.env.NODE_ENV === 'production'
      ? { require: true, rejectUnauthorized: false }
      : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
  maxLifetimeSeconds: false,
});

export default pool;
