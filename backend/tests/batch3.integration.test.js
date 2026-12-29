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
process.env.JWT_SECRET = 'batch3-integration-secret'

const [{ default: pool }, { default: app }] = await Promise.all([
  import('../config/db.js'),
  import('../src/app.js'),
])

const testPassword = 'Batch3-Test-Password!'
const testEmail = 'batch3-admin@example.test'
let originalSettings
let parentId
let categoryId

describe('Batch 3 ecommerce_test integration', () => {
  beforeAll(async () => {
    const hashPassword = await bcrypt.hash(testPassword, 12)
    await pool.query(
      `INSERT INTO users (name, username, email, hash_password, role, is_banned)
       VALUES ($1, $2, $3, $4, 'admin', FALSE)
       ON CONFLICT (LOWER(email)) DO UPDATE
       SET hash_password = EXCLUDED.hash_password,
           role = 'admin',
           is_banned = FALSE`,
      ['Batch 3 Admin', 'batch3-admin', testEmail, hashPassword],
    )

    const settings = await pool.query(
      'SELECT * FROM store_settings WHERE id = 1',
    )
    originalSettings = settings.rows[0]
  })

  afterAll(async () => {
    await pool.query(
      `DELETE FROM categories
       WHERE slug LIKE 'batch3-%'
          OR category_code LIKE 'B3%'`,
    )
    await pool.query('DELETE FROM users WHERE email = $1', [testEmail])

    if (originalSettings) {
      await pool.query(
        `UPDATE store_settings
         SET store_name = $1, currency_code = $2, currency_symbol = $3,
             shipping_inside_dhaka = $4, shipping_outside_dhaka = $5,
             free_shipping_threshold = $6, low_stock_threshold = $7,
             contact_email = $8, contact_phone = $9
         WHERE id = 1`,
        [
          originalSettings.store_name,
          originalSettings.currency_code,
          originalSettings.currency_symbol,
          originalSettings.shipping_inside_dhaka,
          originalSettings.shipping_outside_dhaka,
          originalSettings.free_shipping_threshold,
          originalSettings.low_stock_threshold,
          originalSettings.contact_email,
          originalSettings.contact_phone,
        ],
      )
    }

    await pool.end()
  })

  it('fetches public store settings', async () => {
    const response = await request(app).get('/api/v1/settings')

    expect(response.status).toBe(200)
    expect(response.body.payload).toHaveProperty('store_name')
    expect(response.body.payload).toHaveProperty('shipping_inside_dhaka')
  })

  it('blocks unauthenticated admin settings and category writes', async () => {
    const settings = await request(app)
      .patch('/api/v1/admin/settings')
      .send({ store_name: 'Unauthorized' })
    const category = await request(app)
      .post('/api/v1/categories')
      .send({ categoryName: 'Batch 3 Unauthorized' })
    const update = await request(app)
      .patch('/api/v1/categories/11111111-1111-4111-8111-111111111111')
      .send({ name: 'Changed' })

    expect(settings.status).toBe(401)
    expect(category.status).toBe(401)
    expect(update.status).toBe(401)
  })

  it('logs in and updates settings with the admin cookie', async () => {
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'batch3-admin', password: testPassword })

    expect(login.status).toBe(200)
    const cookie = login.headers['set-cookie'][0].split(';')[0]

    const response = await request(app)
      .patch('/api/v1/admin/settings')
      .set('Cookie', cookie)
      .send({
        store_name: 'Batch 3 Store',
        currency_code: 'BDT',
        currency_symbol: '৳',
        shipping_inside_dhaka: 75,
        shipping_outside_dhaka: 150,
        free_shipping_threshold: 3000,
        low_stock_threshold: 7,
      })

    expect(response.status).toBe(200)
    expect(response.body.payload.store_name).toBe('Batch 3 Store')
    expect(response.body.payload.low_stock_threshold).toBe(7)
  })

  it('creates, updates, lists, and rejects invalid category operations', async () => {
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'batch3-admin', password: testPassword })
    const cookie = login.headers['set-cookie'][0].split(';')[0]

    const createParent = await request(app)
      .post('/api/v1/categories')
      .set('Cookie', cookie)
      .send({
        categoryName: 'Batch 3 Parent',
        categoryCode: 'B3PAR',
      })
    expect(createParent.status).toBe(201)
    parentId = createParent.body.payload.id

    const missingParent = await request(app)
      .post('/api/v1/categories')
      .set('Cookie', cookie)
      .send({
        categoryName: 'Batch 3 Missing Parent',
        parentId: '11111111-1111-4111-8111-111111111111',
      })
    expect(missingParent.status).toBe(404)

    const createChild = await request(app)
      .post('/api/v1/categories')
      .set('Cookie', cookie)
      .send({
        categoryName: 'Batch 3 Child',
        categoryCode: 'B3CHI',
        parentId,
      })
    expect(createChild.status).toBe(201)
    categoryId = createChild.body.payload.id

    const update = await request(app)
      .patch(`/api/v1/categories/${categoryId}`)
      .set('Cookie', cookie)
      .send({ name: 'Batch 3 Updated Child', categoryCode: 'B3UPD' })
    expect(update.status).toBe(200)
    expect(update.body.payload.category_code).toBe('B3UPD')

    const selfParent = await request(app)
      .patch(`/api/v1/categories/${categoryId}`)
      .set('Cookie', cookie)
      .send({ parentId: categoryId })
    expect(selfParent.status).toBe(400)

    const list = await request(app)
      .get('/api/v1/categories?q=Batch 3&limit=100')
    expect(list.status).toBe(200)
    expect(list.body.payload.some((category) => category.id === categoryId)).toBe(true)
  })

  it('deletes a category with the admin cookie', async () => {
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'batch3-admin', password: testPassword })
    const cookie = login.headers['set-cookie'][0].split(';')[0]

    const deleteChild = await request(app)
      .delete(`/api/v1/categories/${categoryId}`)
      .set('Cookie', cookie)
    expect(deleteChild.status).toBe(200)

    const deleteParent = await request(app)
      .delete(`/api/v1/categories/${parentId}`)
      .set('Cookie', cookie)
    expect(deleteParent.status).toBe(200)
  })
})
