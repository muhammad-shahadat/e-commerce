import 'dotenv/config'
import bcrypt from 'bcrypt'
import { Pool } from 'pg'

const databaseUrl = process.env.TEST_DATABASE_URL
if (!databaseUrl) {
  throw new Error('TEST_DATABASE_URL is required')
}

const parsed = new URL(databaseUrl)
const host = parsed.hostname.toLowerCase()
const databaseName = parsed.pathname.replace(/^\//, '')

if (
  (host !== 'localhost' && host !== '127.0.0.1') ||
  databaseName !== 'ecommerce_test'
) {
  throw new Error('Admin seed is allowed only for local ecommerce_test')
}

const adminName = process.env.ADMIN_NAME
const adminUsername = process.env.ADMIN_USERNAME
const adminEmail = process.env.ADMIN_EMAIL
const adminPassword = process.env.ADMIN_PASSWORD

if (!adminName || !adminUsername || !adminEmail || !adminPassword) {
  throw new Error(
    'Set ADMIN_NAME, ADMIN_USERNAME, ADMIN_EMAIL, and ADMIN_PASSWORD',
  )
}

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: false,
})

try {
  const hashPassword = await bcrypt.hash(adminPassword, 12)
  await pool.query(
    `INSERT INTO users (name, username, email, hash_password, role, is_banned)
     VALUES ($1, $2, $3, $4, 'admin', FALSE)
     ON CONFLICT (LOWER(email)) DO UPDATE
     SET name = EXCLUDED.name,
         username = EXCLUDED.username,
         hash_password = EXCLUDED.hash_password,
         role = 'admin',
         is_banned = FALSE`,
    [adminName, adminUsername, adminEmail, hashPassword],
  )
  console.log('Test admin seeded successfully in ecommerce_test')
} finally {
  await pool.end()
}
