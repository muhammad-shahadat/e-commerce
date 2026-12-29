import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'

const poolQuery = vi.fn()
const bcryptCompare = vi.fn()
const jwtSign = vi.fn()
const jwtVerify = vi.fn()

vi.mock('../config/db.js', () => ({
  default: {
    query: poolQuery,
  },
}))

vi.mock('bcrypt', () => ({
  default: {
    compare: bcryptCompare,
  },
}))

vi.mock('jsonwebtoken', () => ({
  default: {
    sign: jwtSign,
    verify: jwtVerify,
  },
}))

const { default: app } = await import('../src/app.js')

const adminRoutes = [
  { method: 'get', path: '/api/v1/auth/me' },
  { method: 'post', path: '/api/v1/auth/logout' },
  { method: 'post', path: '/api/v1/categories', body: { categoryName: 'Test' } },
  { method: 'patch', path: '/api/v1/categories/11111111-1111-4111-8111-111111111111', expectedStatus: 404 },
  { method: 'delete', path: '/api/v1/categories/11111111-1111-4111-8111-111111111111', expectedStatus: 404 },
  { method: 'get', path: '/api/v1/admin/products', expectedStatus: 404 },
  { method: 'post', path: '/api/v1/products' },
  { method: 'patch', path: '/api/v1/products/test-slug/basic-info' },
  { method: 'patch', path: '/api/v1/products/test-slug/images' },
  { method: 'patch', path: '/api/v1/products/test-slug/variants' },
  { method: 'patch', path: '/api/v1/products/test-slug/inventory' },
  { method: 'delete', path: '/api/v1/products/11111111-1111-4111-8111-111111111111' },
  { method: 'get', path: '/api/v1/orders' },
  { method: 'get', path: '/api/v1/orders/11111111-1111-4111-8111-111111111111' },
  { method: 'patch', path: '/api/v1/orders/11111111-1111-4111-8111-111111111111' },
  { method: 'get', path: '/api/v1/admin/dashboard/stats' },
  { method: 'get', path: '/api/v1/admin/dashboard/charts' },
  { method: 'get', path: '/api/v1/admin/inventory/low-stock' },
  { method: 'patch', path: '/api/v1/admin/settings', expectedStatus: 404 },
]

describe('Batch 2 admin auth', () => {
  beforeEach(() => {
    poolQuery.mockReset()
    bcryptCompare.mockReset()
    jwtSign.mockReset()
    jwtVerify.mockReset()
  })

  it.each(
    adminRoutes.flatMap((route) => [
      { ...route, cookie: undefined, caseName: 'missing cookie' },
      { ...route, cookie: 'admin_token=invalid-token', caseName: 'invalid cookie' },
    ]),
  )('rejects $method $path with $caseName', async ({ method, path, body, cookie, expectedStatus }) => {
    if (cookie) {
      jwtVerify.mockImplementation(() => {
        throw new Error('invalid token')
      })
    }

    let req = request(app)[method](path)
    if (cookie) {
      req = req.set('Cookie', cookie)
    }
    if (body) {
      req = req.send(body)
    }

    const response = await req

    expect(response.status).toBe(expectedStatus || 401)
    expect(poolQuery).not.toHaveBeenCalled()
  })

  it('logs in an active admin and sets an HTTP-only cookie', async () => {
    poolQuery
      .mockResolvedValueOnce({
        rows: [{
          id: '11111111-1111-4111-8111-111111111111',
          name: 'Test Admin',
          username: 'test-admin',
          email: 'admin@example.test',
          hash_password: 'bcrypt-hash',
          role: 'admin',
          is_banned: false,
        }],
      })
      .mockResolvedValueOnce({ rows: [] })

    bcryptCompare.mockResolvedValue(true)
    jwtSign.mockReturnValue('signed-test-token')

    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'test-admin', password: 'test-password' })

    expect(response.status).toBe(200)
    expect(response.body.payload.role).toBe('admin')
    expect(response.headers['set-cookie'][0]).toContain('HttpOnly')
    expect(response.headers['set-cookie'][0]).toContain('admin_token=')
  })

  it('returns a generic 401 for invalid credentials', async () => {
    poolQuery.mockResolvedValue({ rows: [] })

    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'missing', password: 'wrong' })

    expect(response.status).toBe(401)
    expect(response.body.message).toBe('Invalid credentials')
  })

  it('returns the admin profile for a valid session', async () => {
    jwtVerify.mockReturnValue({
      sub: '11111111-1111-4111-8111-111111111111',
    })
    poolQuery.mockResolvedValue({
      rows: [{
        id: '11111111-1111-4111-8111-111111111111',
        name: 'Test Admin',
        username: 'test-admin',
        email: 'admin@example.test',
        role: 'admin',
        is_banned: false,
      }],
    })

    const response = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', 'admin_token=signed-test-token')

    expect(response.status).toBe(200)
    expect(response.body.payload).not.toHaveProperty('hash_password')
  })

  it('clears the admin cookie on logout', async () => {
    jwtVerify.mockReturnValue({
      sub: '11111111-1111-4111-8111-111111111111',
    })
    poolQuery.mockResolvedValue({
      rows: [{
        id: '11111111-1111-4111-8111-111111111111',
        name: 'Test Admin',
        username: 'test-admin',
        email: 'admin@example.test',
        role: 'admin',
        is_banned: false,
      }],
    })

    const response = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', 'admin_token=signed-test-token')

    expect(response.status).toBe(200)
    expect(response.headers['set-cookie'][0]).toContain('admin_token=;')
  })
})
