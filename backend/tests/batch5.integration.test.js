import fs from 'node:fs'
import { randomUUID } from 'node:crypto'
import bcrypt from 'bcrypt'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

vi.mock('../src/helper/cloudinaryHelper.js', () => {
  let uploadCount = 0
  return {
    cloudinaryFileUpload: vi.fn(async () => {
      uploadCount += 1
      return {
        secure_url: `https://images.example.test/batch5-${uploadCount}.png`,
        public_id: `batch5-test-${uploadCount}`,
      }
    }),
    cloudinaryFileDelete: vi.fn(async (publicId) => ({ public_id: publicId })),
  }
})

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
process.env.JWT_SECRET = 'batch5-integration-secret'

const [{ default: pool }, { default: app }, cloudinary] = await Promise.all([
  import('../config/db.js'),
  import('../src/app.js'),
  import('../src/helper/cloudinaryHelper.js'),
])

const suffix = randomUUID().replace(/-/g, '').slice(0, 12)
const testPassword = 'Batch5-Test-Password!'
const testEmail = `batch5-${suffix}@example.test`
const testUsername = `batch5-${suffix}`
const knownPng = Buffer.from('89504e470d0a1a0a00000000', 'hex')
const productIds = []
let categoryId
let adminCookie
let productSequence = 0

const createProduct = async (overrides = {}) => {
  productSequence += 1
  const title = `Batch 5 Product ${suffix} ${productSequence}`
  const response = await request(app)
    .post('/api/v1/products')
    .set('Cookie', adminCookie)
    .field('title', title)
    .field('description', 'Batch 5 product image and inventory fixture')
    .field('base_price', String(overrides.basePrice ?? 550))
    .field('discount_percent', '5')
    .field('category_id', categoryId)
    .field(
      'variants',
      JSON.stringify([
        {
          price_modifier: 0,
          quantity: overrides.quantity ?? 7,
          options: [{ option_name: 'RAM', option_value: '8GB' }],
        },
      ]),
    )
    .field(
      'mainImageMetadata',
      JSON.stringify({
        option_name: 'Color',
        option_value: 'Red',
        sort_order: 0,
      }),
    )
    .field(
      'subImagesMetadata',
      JSON.stringify([
        { option_name: 'Color', option_value: 'Red', sort_order: 1 },
        { option_name: 'Color', option_value: 'Red', sort_order: 2 },
      ]),
    )
    .attach('mainImage', knownPng, {
      filename: 'main.png',
      contentType: 'image/png',
    })
    .attach('subImages', knownPng, {
      filename: 'sub-one.png',
      contentType: 'image/png',
    })
    .attach('subImages', knownPng, {
      filename: 'sub-two.png',
      contentType: 'image/png',
    })

  expect(response.status).toBe(201)
  const productId = response.body.payload.productId
  productIds.push(productId)
  const productResult = await pool.query(
    `SELECT p.id, p.slug, pv.id AS variant_id
     FROM products p
     JOIN product_variants pv ON pv.product_id = p.id
     WHERE p.id = $1`,
    [productId],
  )
  return { ...productResult.rows[0], title }
}

describe('Batch 5 product and image ecommerce_test integration', () => {
  beforeAll(async () => {
    const hashPassword = await bcrypt.hash(testPassword, 4)
    await pool.query(
      `INSERT INTO users (name, username, email, hash_password, role, is_banned)
       VALUES ($1, $2, $3, $4, 'admin', FALSE)`,
      ['Batch 5 Admin', testUsername, testEmail, hashPassword],
    )
    const category = await pool.query(
      `INSERT INTO categories (name, slug, category_code)
       VALUES ($1, $2, $3) RETURNING id`,
      [`Batch 5 ${suffix}`, `batch5-${suffix}`, `B5${suffix.slice(0, 6)}`],
    )
    categoryId = category.rows[0].id

    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: testUsername, password: testPassword })
    expect(login.status).toBe(200)
    adminCookie = login.headers['set-cookie'][0].split(';')[0]
  })

  afterAll(async () => {
    for (const productId of productIds) {
      await pool.query('DELETE FROM products WHERE id = $1', [productId])
    }
    if (categoryId) {
      await pool.query('DELETE FROM categories WHERE id = $1', [categoryId])
    }
    await pool.query('DELETE FROM users WHERE email = $1', [testEmail])
    await pool.end()
  })

  it('stores dynamic image attributes and returns them on the public product', async () => {
    const product = await createProduct()
    const images = await pool.query(
      `SELECT option_name, option_value, sort_order, is_main
       FROM product_images WHERE product_id = $1 ORDER BY sort_order`,
      [product.id],
    )
    expect(images.rows).toEqual([
      {
        option_name: 'Color',
        option_value: 'Red',
        sort_order: 0,
        is_main: true,
      },
      {
        option_name: 'Color',
        option_value: 'Red',
        sort_order: 1,
        is_main: false,
      },
      {
        option_name: 'Color',
        option_value: 'Red',
        sort_order: 2,
        is_main: false,
      },
    ])

    const response = await request(app).get(`/api/v1/products/${product.slug}`)
    expect(response.status).toBe(200)
    expect(response.body.payload.images[0]).toMatchObject({
      option_name: 'Color',
      option_value: 'Red',
      sort_order: 0,
      is_main: true,
    })

    const adminList = await request(app)
      .get('/api/v1/admin/products?search=Batch%205&limit=250')
      .set('Cookie', adminCookie)
    expect(adminList.status).toBe(200)
    expect(adminList.body.payload.pagination.limit).toBe(100)
    expect(
      adminList.body.payload.productData.some((item) => item.id === product.id),
    ).toBe(true)

    const filteredAdminList = await request(app)
      .get(
        `/api/v1/admin/products?search=${encodeURIComponent(product.title)}&category=${categoryId}&is_active=true&inStock=true&sort=stock_desc`,
      )
      .set('Cookie', adminCookie)
    expect(filteredAdminList.status).toBe(200)
    expect(filteredAdminList.body.payload.productData).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: product.id,
          total_quantity: 7,
          min_price_modifier: '0.00',
          view_count: expect.any(Number),
          sold_count: expect.any(Number),
        }),
      ]),
    )

    const invalidSort = await request(app)
      .get('/api/v1/admin/products?sort=invalid')
      .set('Cookie', adminCookie)
    expect(invalidSort.status).toBe(400)

    await pool.query('UPDATE products SET is_active = FALSE WHERE id = $1', [
      product.id,
    ])
    const adminDraftList = await request(app)
      .get(`/api/v1/admin/products?search=${encodeURIComponent(product.title)}`)
      .set('Cookie', adminCookie)
    expect(
      adminDraftList.body.payload.productData.some(
        (item) => item.id === product.id && item.is_active === false,
      ),
    ).toBe(true)
    const publicDraft = await request(app).get(`/api/v1/products/${product.slug}`)
    expect(publicDraft.status).toBe(404)
  })

  it('rejects invalid image signatures and validates integer inventory', async () => {
    const invalidUpload = await request(app)
      .post('/api/v1/products')
      .set('Cookie', adminCookie)
      .field('title', `Bad image ${suffix}`)
      .field('base_price', '100')
      .field('category_id', categoryId)
      .attach('mainImage', Buffer.from('not an image'), {
        filename: 'fake.png',
        contentType: 'image/png',
      })
    expect(invalidUpload.status).toBe(400)
    expect(cloudinary.cloudinaryFileUpload).not.toHaveBeenCalled()

    const product = await createProduct()
    const invalidQuantities = [null, 1.5, -1, 'not-a-number']
    for (const stock_quantity of invalidQuantities) {
      const response = await request(app)
        .patch(`/api/v1/products/${product.slug}/inventory`)
        .set('Cookie', adminCookie)
        .send({ product_variant_id: product.variant_id, stock_quantity })
      expect(response.status).toBe(400)
    }

    const validUpdate = await request(app)
      .patch(`/api/v1/products/${product.slug}/inventory`)
      .set('Cookie', adminCookie)
      .send({ product_variant_id: product.variant_id, stock_quantity: 0 })
    expect(validUpdate.status).toBe(200)
    expect(validUpdate.body.payload.inventory.quantity).toBe(0)
  })

  it('updates and deletes attribute images after commit, rejecting duplicate option names', async () => {
    const product = await createProduct()
    const originalImages = await pool.query(
      `SELECT id, public_id, is_main FROM product_images
       WHERE product_id = $1 ORDER BY sort_order`,
      [product.id],
    )
    const mainImage = originalImages.rows.find((image) => image.is_main)
    const retainedSubImage = originalImages.rows.find((image) => !image.is_main)
    const removedSubImage = originalImages.rows
      .filter((image) => !image.is_main)
      .at(-1)

    const update = await request(app)
      .patch(`/api/v1/products/${product.slug}/images`)
      .set('Cookie', adminCookie)
      .field(
        'mainImageMetadata',
        JSON.stringify({
          option_name: 'Color',
          option_value: 'Blue',
          sort_order: 0,
        }),
      )
      .field(
        'subImagesMetadata',
        JSON.stringify([
          { option_name: 'Color', option_value: 'Blue', sort_order: 3 },
        ]),
      )
      .field(
        'imageUpdates',
        JSON.stringify([
          {
            id: retainedSubImage.id,
            option_name: 'Color',
            option_value: 'Yellow',
            sort_order: 5,
          },
        ]),
      )
      .field('deletedSubPublicIds', JSON.stringify([removedSubImage.public_id]))
      .attach('mainImage', knownPng, {
        filename: 'new-main.png',
        contentType: 'image/png',
      })
      .attach('subImages', knownPng, {
        filename: 'new-sub.png',
        contentType: 'image/png',
      })

    expect(update.status).toBe(200)
    expect(cloudinary.cloudinaryFileDelete).toHaveBeenCalledWith(
      mainImage.public_id,
    )
    expect(cloudinary.cloudinaryFileDelete).toHaveBeenCalledWith(
      removedSubImage.public_id,
    )
    const images = await pool.query(
      `SELECT option_name, option_value, sort_order, is_main
       FROM product_images WHERE product_id = $1 ORDER BY sort_order`,
      [product.id],
    )
    expect(images.rows.filter((image) => image.is_main)).toHaveLength(1)
    expect(
      images.rows.some(
        (image) =>
          image.option_value === 'Yellow' &&
          image.sort_order === 5 &&
          !image.is_main,
      ),
    ).toBe(true)
    expect(
      images.rows.some((image) => image.option_value === 'Blue' && image.is_main),
    ).toBe(true)

    const duplicateOptions = await request(app)
      .patch(`/api/v1/products/${product.slug}/variants`)
      .set('Cookie', adminCookie)
      .send({
        variants: [
          {
            product_variant_id: product.variant_id,
            quantity: 7,
            options: [
              { option_name: 'RAM', option_value: '8GB' },
              { option_name: 'ram', option_value: '16GB' },
            ],
          },
        ],
      })
    expect(duplicateOptions.status).toBe(409)

      const synced = await request(app)
        .patch(`/api/v1/products/${product.slug}/variants`)
        .set('Cookie', adminCookie)
        .send({
          variants: [
            {
              product_variant_id: product.variant_id,
              quantity: 9,
              options: [
                { option_name: 'RAM', option_value: '16GB' },
                { option_name: 'Weight', option_value: '1.2kg' },
              ],
            },
          ],
        })
      expect(synced.status).toBe(200)
      const options = await pool.query(
        `SELECT option_name, option_value FROM variant_options
         WHERE product_variant_id = $1 ORDER BY option_name`,
        [product.variant_id],
      )
      expect(options.rows).toEqual([
        { option_name: 'RAM', option_value: '16GB' },
        { option_name: 'Weight', option_value: '1.2kg' },
      ])
  })

  it('filters public product prices and removes Cloudinary images after product deletion', async () => {
    const product = await createProduct({ basePrice: 420 })
    const list = await request(app)
      .get('/api/v1/products?minPrice=300&maxPrice=500&inStock=true&sort=price_asc')
    expect(list.status).toBe(200)
    expect(list.body.payload.pagination.limit).toBe(10)
    expect(
      list.body.payload.productData.some((item) => item.id === product.id),
    ).toBe(true)
    const cappedList = await request(app).get('/api/v1/products?limit=999')
    expect(cappedList.status).toBe(200)
    expect(cappedList.body.payload.pagination.limit).toBe(100)
    const invalidLimit = await request(app).get('/api/v1/products?limit=-1')
    expect(invalidLimit.status).toBe(400)

    const images = await pool.query(
      'SELECT public_id FROM product_images WHERE product_id = $1',
      [product.id],
    )
    const response = await request(app)
      .delete(`/api/v1/products/${product.id}`)
      .set('Cookie', adminCookie)
    expect(response.status).toBe(200)
    for (const image of images.rows) {
      expect(cloudinary.cloudinaryFileDelete).toHaveBeenCalledWith(
        image.public_id,
      )
    }
    const productResult = await pool.query(
      'SELECT id FROM products WHERE id = $1',
      [product.id],
    )
    expect(productResult.rowCount).toBe(0)
  })
})
