import fs from 'node:fs'
import { randomUUID } from 'node:crypto'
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
process.env.JWT_SECRET = 'batch4-integration-secret'

const [{ default: pool }, { default: app }] = await Promise.all([
  import('../config/db.js'),
  import('../src/app.js'),
])

const suffix = randomUUID().replace(/-/g, '').slice(0, 12)
const testPassword = 'Batch4-Test-Password!'
const testEmail = `batch4-${suffix}@example.test`
const testUsername = `batch4-${suffix}`
const orderPhonePrefix = `b4-${suffix}`
let adminCookie
let categoryId
let pricedProductId
let pricedVariantId
let lastStockProductId
let lastStockVariantId
let originalSettings

const checkout = (variantId, productId, phoneSuffix) => ({
  customer_name: 'Batch 4 Guest',
  customer_email: `guest-${phoneSuffix}@example.test`,
  customer_phone: `${orderPhonePrefix}-${phoneSuffix.slice(0, 2)}`,
  shipping_address_line1: '12 Test Road',
  shipping_city: 'Dhaka',
  shipping_country: 'Bangladesh',
  payment_method: 'CARD',
  total: 0.02,
  shipping_charge: 0.01,
  items: [
    {
      product_id: productId,
      product_variant_id: variantId,
      price: 0.01,
      quantity: 2,
    },
  ],
})

describe('Batch 4 orders and inventory ecommerce_test integration', () => {
  beforeAll(async () => {
    const hashPassword = await bcrypt.hash(testPassword, 12)
    await pool.query(
      `INSERT INTO users (name, username, email, hash_password, role, is_banned)
       VALUES ($1, $2, $3, $4, 'admin', FALSE)`,
      ['Batch 4 Admin', testUsername, testEmail, hashPassword],
    )

    const settingsResult = await pool.query(
      'SELECT * FROM store_settings WHERE id = 1',
    )
    originalSettings = settingsResult.rows[0]
    await pool.query(
      `UPDATE store_settings
       SET shipping_inside_dhaka = 37,
           shipping_outside_dhaka = 81,
           free_shipping_threshold = NULL
       WHERE id = 1`,
    )

    const categoryResult = await pool.query(
      `INSERT INTO categories (name, slug, category_code)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [`Batch 4 ${suffix}`, `batch4-${suffix}`, `B4${suffix.slice(0, 6)}`],
    )
    categoryId = categoryResult.rows[0].id

    const pricedProduct = await pool.query(
      `INSERT INTO products (
         title, slug, base_price, discount_percent, sku, category_id, is_active
       )
       VALUES ($1, $2, 1000, 10, $3, $4, TRUE)
       RETURNING id`,
      [
        `Batch 4 Pricing ${suffix}`,
        `batch4-pricing-${suffix}`,
        `B4-P-${suffix}`,
        categoryId,
      ],
    )
    pricedProductId = pricedProduct.rows[0].id

    const pricedVariant = await pool.query(
      `INSERT INTO product_variants (product_id, price_modifier, sku)
       VALUES ($1, 50, $2)
       RETURNING id`,
      [pricedProductId, `B4-PV-${suffix}`],
    )
    pricedVariantId = pricedVariant.rows[0].id
    await pool.query(
      `INSERT INTO inventory (product_variant_id, quantity)
       VALUES ($1, 5)`,
      [pricedVariantId],
    )

    const lastStockProduct = await pool.query(
      `INSERT INTO products (
         title, slug, base_price, discount_percent, sku, category_id, is_active
       )
       VALUES ($1, $2, 200, 0, $3, $4, TRUE)
       RETURNING id`,
      [
        `Batch 4 Last Stock ${suffix}`,
        `batch4-last-stock-${suffix}`,
        `B4-L-${suffix}`,
        categoryId,
      ],
    )
    lastStockProductId = lastStockProduct.rows[0].id

    const lastStockVariant = await pool.query(
      `INSERT INTO product_variants (product_id, price_modifier, sku)
       VALUES ($1, 0, $2)
       RETURNING id`,
      [lastStockProductId, `B4-LV-${suffix}`],
    )
    lastStockVariantId = lastStockVariant.rows[0].id
    await pool.query(
      `INSERT INTO inventory (product_variant_id, quantity)
       VALUES ($1, 1)`,
      [lastStockVariantId],
    )

    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: testUsername, password: testPassword })
    expect(login.status).toBe(200)
    adminCookie = login.headers['set-cookie'][0].split(';')[0]
  })

  afterAll(async () => {
    await pool.query(
      'DELETE FROM orders WHERE customer_phone LIKE $1',
      [`${orderPhonePrefix}%`],
    )
    if (pricedProductId) {
      await pool.query('DELETE FROM products WHERE id = $1', [pricedProductId])
    }
    if (lastStockProductId) {
      await pool.query('DELETE FROM products WHERE id = $1', [lastStockProductId])
    }
    if (categoryId) {
      await pool.query('DELETE FROM categories WHERE id = $1', [categoryId])
    }
    await pool.query('DELETE FROM users WHERE email = $1', [testEmail])

    if (originalSettings) {
      await pool.query(
        `UPDATE store_settings
         SET shipping_inside_dhaka = $1,
             shipping_outside_dhaka = $2,
             free_shipping_threshold = $3
         WHERE id = 1`,
        [
          originalSettings.shipping_inside_dhaka,
          originalSettings.shipping_outside_dhaka,
          originalSettings.free_shipping_threshold,
        ],
      )
    }

    await pool.end()
  })

  it('uses database pricing, deducts stock, and restores stock once on cancellation', async () => {
    const response = await request(app)
      .post('/api/v1/orders')
      .send(checkout(pricedVariantId, pricedProductId, 'pricing'))

    expect(response.status).toBe(201)
    const { order, items } = response.body.payload
    expect(order.payment_method).toBe('COD')
    expect(order.subtotal).toBe('1900.00')
    expect(order.shipping_charge).toBe('37.00')
    expect(order.total).toBe('1937.00')
    expect(order.order_number).toMatch(/^ORD-\d{4}-[A-F0-9]{16}$/)
    expect(order.tracking_token).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    )
    expect(items[0].price).toBe('950.00')
    expect(items[0].subtotal).toBe('1900.00')

    let inventory = await pool.query(
      'SELECT quantity FROM inventory WHERE product_variant_id = $1',
      [pricedVariantId],
    )
    expect(inventory.rows[0].quantity).toBe(3)

    const cancel = await request(app)
      .patch(`/api/v1/orders/${order.id}`)
      .set('Cookie', adminCookie)
      .send({ status: 'cancelled', admin_note: 'Batch 4 cancellation' })
    expect(cancel.status).toBe(200)
    expect(cancel.body.payload.order.stock_restored).toBe(true)
    expect(cancel.body.payload.order.admin_note).toBe('Batch 4 cancellation')

    inventory = await pool.query(
      'SELECT quantity FROM inventory WHERE product_variant_id = $1',
      [pricedVariantId],
    )
    expect(inventory.rows[0].quantity).toBe(5)

    const repeatCancel = await request(app)
      .patch(`/api/v1/orders/${order.id}`)
      .set('Cookie', adminCookie)
      .send({ status: 'cancelled' })
    expect(repeatCancel.status).toBe(200)

    inventory = await pool.query(
      'SELECT quantity FROM inventory WHERE product_variant_id = $1',
      [pricedVariantId],
    )
    expect(inventory.rows[0].quantity).toBe(5)

    const tracking = await request(app)
      .get(`/api/v1/orders/track?token=${order.tracking_token}`)
    expect(tracking.status).toBe(200)
    expect(tracking.body.payload.order.status).toBe('cancelled')
    expect(tracking.body.payload.order).not.toHaveProperty('admin_note')
    expect(tracking.body.payload.items[0].product_title_snapshot).toBe(
      `Batch 4 Pricing ${suffix}`,
    )

    const phoneTracking = await request(app)
      .get(
        `/api/v1/orders/track?orderNumber=${order.order_number}&phone=${orderPhonePrefix}-pr`,
      )
    expect(phoneTracking.status).toBe(200)
    expect(phoneTracking.body.payload.order).not.toHaveProperty('customer_phone')

    const invalidTransition = await request(app)
      .patch(`/api/v1/orders/${order.id}`)
      .set('Cookie', adminCookie)
      .send({ status: 'completed' })
    expect(invalidTransition.status).toBe(409)

    const adminOrder = await request(app)
      .get(`/api/v1/orders/${order.id}`)
      .set('Cookie', adminCookie)
    expect(adminOrder.status).toBe(200)
    expect(adminOrder.body.payload.order).toHaveProperty('subtotal', '1900.00')
    expect(adminOrder.body.payload.items[0]).toHaveProperty(
      'variant_label_snapshot',
    )

    const orderList = await request(app)
      .get(`/api/v1/orders?search=${order.order_number}&limit=500`)
      .set('Cookie', adminCookie)
    expect(orderList.status).toBe(200)
    expect(orderList.body.payload.pagination.limit).toBe(100)
    expect(
      orderList.body.payload.orders.some(
        (listedOrder) => listedOrder.order_number === order.order_number,
      ),
    ).toBe(true)
  })

  it('allows only one concurrent checkout for the final stock item', async () => {
    const firstCheckout = checkout(
      lastStockVariantId,
      lastStockProductId,
      'last-stock-a',
    )
    const secondCheckout = checkout(
      lastStockVariantId,
      lastStockProductId,
      'last-stock-b',
    )
    firstCheckout.items[0].quantity = 1
    secondCheckout.items[0].quantity = 1

    const responses = await Promise.all([
      request(app).post('/api/v1/orders').send(firstCheckout),
      request(app).post('/api/v1/orders').send(secondCheckout),
    ])

    expect(responses.map((response) => response.status).sort()).toEqual([
      201,
      409,
    ])

    const inventory = await pool.query(
      'SELECT quantity FROM inventory WHERE product_variant_id = $1',
      [lastStockVariantId],
    )
    expect(inventory.rows[0].quantity).toBe(0)
  })
})
