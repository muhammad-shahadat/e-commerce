import fs from 'node:fs'
import bcrypt from 'bcrypt'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const envText = fs.readFileSync(
  new URL('../.env.test', import.meta.url),
  'utf8',
)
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

process.env.DATABASE_URL = databaseUrl
process.env.JWT_SECRET = 'batch2-integration-secret'

const [{ default: pool }, { default: app }] = await Promise.all([
  import('../config/db.js'),
  import('../src/app.js'),
])

const testPassword = 'Batch2-Test-Password!'
const testEmail = 'batch2-admin@example.test'

describe('Batch 2 ecommerce_test integration', () => {
  beforeAll(async () => {
    const hashPassword = await bcrypt.hash(testPassword, 12)
    await pool.query(
      `INSERT INTO users (name, username, email, hash_password, role, is_banned)
       VALUES ($1, $2, $3, $4, 'admin', FALSE)
       ON CONFLICT (LOWER(email)) DO UPDATE
       SET hash_password = EXCLUDED.hash_password,
           role = 'admin',
           is_banned = FALSE`,
      ['Batch 2 Admin', 'batch2-admin', testEmail, hashPassword],
    )
  })

  afterAll(async () => {
    await pool.query('DELETE FROM users WHERE email = $1', [testEmail])
    await pool.end()
  })

  it('logs in, returns me, and logs out in ecommerce_test', async () => {
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'batch2-admin', password: testPassword })

    expect(login.status).toBe(200)
    expect(login.headers['set-cookie']).toBeDefined()

    const cookie = login.headers['set-cookie'][0].split(';')[0]

    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', cookie)

    expect(me.status).toBe(200)
    expect(me.body.payload.email).toBe(testEmail)
    expect(me.body.payload).not.toHaveProperty('hash_password')

    const logout = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', cookie)

    expect(logout.status).toBe(200)
  })

  it('blocks protected category writes without an admin cookie', async () => {
    const response = await request(app)
      .post('/api/v1/categories')
      .send({ categoryName: 'Protected Category' })

    expect(response.status).toBe(401)
  })
})
