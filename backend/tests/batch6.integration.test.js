import fs from 'node:fs'
import { randomUUID } from 'node:crypto'
import bcrypt from 'bcrypt'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const envText = fs.readFileSync(new URL('../.env.test', import.meta.url), 'utf8')
const testUrlLine = envText
  .split(/\r?\n/)
  .find((line) => line.startsWith('TEST_DATABASE_URL='))

if (!testUrlLine) {
  throw new Error('TEST_DATABASE_URL is missing')
}

const databaseUrl = testUrlLine.slice('TEST_DATABASE_URL='.length)
const parsed = new URL(databaseUrl)
if (
  !['localhost', '127.0.0.1'].includes(parsed.hostname.toLowerCase()) ||
  parsed.pathname.replace(/^\//, '') !== 'ecommerce_test'
) {
  throw new Error('Unsafe test database')
}

process.env.DATABASE_URL = databaseUrl
process.env.JWT_SECRET = 'batch6-integration-secret'

const [{ default: pool }, { default: app }] = await Promise.all([
  import('../config/db.js'),
  import('../src/app.js'),
])

const suffix = randomUUID().replace(/-/g, '').slice(0, 12)
const testPassword = 'Batch6-Test-Password!'
const testEmail = `batch6-${suffix}@example.test`
const testUsername = `batch6-${suffix}`
const testPhone = '+8801811293727'
let adminCookie
let categoryId
let productId
let variantId
let orderId
let trackingToken
let orderNumber
let originalSettings

describe('Batch 6 dashboard threshold ecommerce_test integration', () => {
  beforeAll(async () => {
    const settings = await pool.query(
      'SELECT low_stock_threshold FROM store_settings WHERE id = 1',
    )
    originalSettings = settings.rows[0]

    const hashPassword = await bcrypt.hash(testPassword, 4)
    await pool.query(
      `INSERT INTO users (name, username, email, hash_password, role, is_banned)
       VALUES ($1, $2, $3, $4, 'admin', FALSE)`,
      ['Batch 6 Admin', testUsername, testEmail, hashPassword],
    )

    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: testUsername, password: testPassword })
    expect(login.status).toBe(200)
    adminCookie = login.headers['set-cookie'][0].split(';')[0]

    const settingsUpdate = await request(app)
      .patch('/api/v1/admin/settings')
      .set('Cookie', adminCookie)
      .send({ low_stock_threshold: 7 })
    expect(settingsUpdate.status).toBe(200)

    const category = await request(app)
      .post('/api/v1/categories')
      .set('Cookie', adminCookie)
      .send({
        categoryName: `Batch 6 ${suffix}`,
        categoryCode: `B6${suffix.slice(0, 6)}`,
      })
    expect(category.status).toBe(201)
    categoryId = category.body.payload.id
    expect(categoryId).toBeTruthy()

    const product = await pool.query(
      `INSERT INTO products (
         title, slug, base_price, discount_percent, sku, category_id, is_active
       )
       VALUES ($1, $2, 500, 0, $3, $4, TRUE)
       RETURNING id`,
      [
        `Batch 6 Low Stock ${suffix}`,
        `batch6-low-stock-${suffix}`,
        `B6-P-${suffix}`,
        categoryId,
      ],
    )
    productId = product.rows[0].id

    const variant = await pool.query(
      `INSERT INTO product_variants (product_id, price_modifier, sku)
       VALUES ($1, 0, $2)
       RETURNING id`,
      [productId, `B6-V-${suffix}`],
    )
    variantId = variant.rows[0].id
    await pool.query(
      'INSERT INTO inventory (product_variant_id, quantity) VALUES ($1, 3)',
      [variantId],
    )
  })

  afterAll(async () => {
    if (orderId) {
      await pool.query('DELETE FROM orders WHERE id = $1', [orderId])
    }
    if (productId) {
      await pool.query('DELETE FROM products WHERE id = $1', [productId])
    }
    if (categoryId) {
      await pool.query('DELETE FROM categories WHERE id = $1', [categoryId])
    }
    await pool.query('DELETE FROM users WHERE email = $1', [testEmail])
    if (originalSettings) {
      await pool.query(
        'UPDATE store_settings SET low_stock_threshold = $1 WHERE id = 1',
        [originalSettings.low_stock_threshold],
      )
    }
    await pool.end()
  })

  it('uses the store threshold in stats and low-stock listing', async () => {
    const stats = await request(app)
      .get('/api/v1/admin/dashboard/stats')
      .set('Cookie', adminCookie)
    expect(stats.status).toBe(200)
    expect(stats.body.payload.lowStockThreshold).toBe(7)
    expect(stats.body.payload.lowStockProducts).toBeGreaterThanOrEqual(1)

    const defaultListing = await request(app)
      .get(
        `/api/v1/admin/inventory/low-stock?search=${encodeURIComponent(
          `Batch 6 Low Stock ${suffix}`,
        )}`,
      )
      .set('Cookie', adminCookie)
    expect(defaultListing.status).toBe(200)
    expect(defaultListing.body.payload.filters.threshold).toBe(7)
    expect(
      defaultListing.body.payload.products.some(
        (item) => item.variant_id === variantId,
      ),
    ).toBe(true)

    const overrideListing = await request(app)
      .get(
        `/api/v1/admin/inventory/low-stock?threshold=2&search=${encodeURIComponent(
          `Batch 6 Low Stock ${suffix}`,
        )}`,
      )
      .set('Cookie', adminCookie)
    expect(overrideListing.status).toBe(200)
    expect(overrideListing.body.payload.filters.threshold).toBe(2)
    expect(
      overrideListing.body.payload.products.some(
        (item) => item.variant_id === variantId,
      ),
    ).toBe(false)

    const invalidListing = await request(app)
      .get('/api/v1/admin/inventory/low-stock?threshold=-1')
      .set('Cookie', adminCookie)
    expect(invalidListing.status).toBe(400)
  })

  it('runs a full checkout, cancellation restock, and guest tracking flow', async () => {
    const checkout = await request(app).post('/api/v1/orders').send({
      customer_name: 'Batch 6 Guest',
      customer_email: `guest-${suffix}@example.test`,
      customer_phone: testPhone,
      shipping_address_line1: 'Batch 6 Test Road',
      shipping_city: 'Dhaka',
      shipping_country: 'Bangladesh',
      items: [
        {
          product_id: productId,
          product_variant_id: variantId,
          quantity: 1,
        },
      ],
    })
    expect(checkout.status).toBe(201)
    orderId = checkout.body.payload.order.id
    orderNumber = checkout.body.payload.order.order_number
    trackingToken = checkout.body.payload.order.tracking_token

    const stockAfterOrder = await pool.query(
      'SELECT quantity FROM inventory WHERE product_variant_id = $1',
      [variantId],
    )
    expect(stockAfterOrder.rows[0].quantity).toBe(2)

    const cancellation = await request(app)
      .patch(`/api/v1/orders/${orderId}`)
      .set('Cookie', adminCookie)
      .send({ status: 'cancelled', admin_note: 'Batch 6 cancellation test' })
    expect(cancellation.status).toBe(200)

    const stockAfterCancellation = await pool.query(
      'SELECT quantity FROM inventory WHERE product_variant_id = $1',
      [variantId],
    )
    expect(stockAfterCancellation.rows[0].quantity).toBe(3)

    const tracking = await request(app).get(
      `/api/v1/orders/track?token=${trackingToken}`,
    )
    expect(tracking.status).toBe(200)
    expect(tracking.body.payload.order.order_number).toBe(orderNumber)
    expect(tracking.body.payload.order.status).toBe('cancelled')
    expect(tracking.body.payload.order).not.toHaveProperty('admin_note')

    const orderLookup = await request(app).get(
      `/api/v1/orders/track?orderNumber=${encodeURIComponent(
        orderNumber.replace(/^ORD-/i, '').toLowerCase(),
      )}&phone=01811293727`,
    )
    expect(orderLookup.status).toBe(200)
    expect(orderLookup.body.payload.order.order_number).toBe(orderNumber)

    const prefixedLookup = await request(app).get(
      `/api/v1/orders/track?orderNumber=${encodeURIComponent(
        orderNumber.toLowerCase(),
      )}&phone=%2B8801811293727`,
    )
    expect(prefixedLookup.status).toBe(200)
    expect(prefixedLookup.body.payload.order.order_number).toBe(orderNumber)
  })
})
