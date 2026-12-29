import fs from 'node:fs'
import { Pool } from 'pg'

const testEnvPath = new URL('../.env.test', import.meta.url)
const envText = fs.readFileSync(testEnvPath, 'utf8')
const testUrlLine = envText
  .split(/\r?\n/)
  .find((line) => line.startsWith('TEST_DATABASE_URL='))

if (!testUrlLine) {
  throw new Error('TEST_DATABASE_URL is missing')
}

const databaseUrl = testUrlLine.slice('TEST_DATABASE_URL='.length)
const parsed = new URL(databaseUrl)
const host = parsed.hostname.toLowerCase()
const databaseName = parsed.pathname.replace(/^\//, '')

if (
  (host !== 'localhost' && host !== '127.0.0.1') ||
  databaseName !== 'ecommerce_test'
) {
  throw new Error('Unsafe test database')
}

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: false,
})

try {
  await pool.query('DROP SCHEMA public CASCADE')
  await pool.query('CREATE SCHEMA public')
  await pool.query('GRANT ALL ON SCHEMA public TO public')

  const schemaPath = new URL('../../dbSchema_v2.sql', import.meta.url)
  const schemaSql = fs.readFileSync(schemaPath, 'utf8')
  await pool.query(schemaSql)

  console.log('ecommerce_test schema initialized')
} finally {
  await pool.end()
}
