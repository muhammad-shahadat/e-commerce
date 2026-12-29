import { beforeEach, describe, expect, it, vi } from 'vitest'
import express from 'express'
import request from 'supertest'

const poolQuery = vi.fn()

vi.mock('../config/db.js', () => ({
  default: {
    query: poolQuery,
  },
}))

const { default: app } = await import('../src/app.js')
const { validateUuidParam, validationErrorHandler } =
  await import('../src/middleware/validationHelper.js')

describe('Batch 1 foundation', () => {
  beforeEach(() => {
    poolQuery.mockReset()
  })

  it('serves the unversioned health probe with security headers', async () => {
    const response = await request(app).get('/health')

    expect(response.status).toBe(200)
    expect(response.text).toBe('OK')
    expect(response.headers['x-powered-by']).toBeUndefined()
    expect(response.headers['x-content-type-options']).toBe('nosniff')
  })

  it('reports ready when PostgreSQL responds', async () => {
    poolQuery.mockResolvedValue({ rows: [{ '?column?': 1 }] })

    const response = await request(app).get('/ready')

    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
  })

  it('reports 503 when PostgreSQL is unavailable', async () => {
    poolQuery.mockRejectedValue(new Error('unavailable'))

    const response = await request(app).get('/ready')

    expect(response.status).toBe(503)
    expect(response.body.success).toBe(false)
  })

  it('rejects an invalid UUID parameter', async () => {
    const testApp = express()
    testApp.get(
      '/items/:id',
      validateUuidParam('id'),
      validationErrorHandler,
      (req, res) => res.status(200).json({ success: true }),
    )

    const response = await request(testApp).get('/items/not-a-uuid')

    expect(response.status).toBe(400)
    expect(response.body.success).toBe(false)
  })

  it('mounts existing modules under /api/v1', async () => {
    poolQuery.mockResolvedValue({ rows: [] })
    const response = await request(app).get('/api/v1/categories')

    expect(response.status).not.toBe(404)
  })
})
