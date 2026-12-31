import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  clientQuery: vi.fn(),
  clientRelease: vi.fn(),
  poolConnect: vi.fn(),
}))

vi.mock('../config/db.js', () => ({
  default: {
    connect: mocks.poolConnect,
  },
}))

vi.mock('../src/helper/cloudinaryHelper.js', () => ({
  cloudinaryFileDelete: vi.fn(),
  cloudinaryFileUpload: vi.fn(),
}))

const { handleCreateProduct } = await import('../src/controllers/productController.js')

describe('product creation main image requirement', () => {
  beforeEach(() => {
    mocks.clientQuery.mockReset().mockResolvedValue({ rows: [], rowCount: 1 })
    mocks.clientRelease.mockReset()
    mocks.poolConnect
      .mockReset()
      .mockResolvedValue({
        query: mocks.clientQuery,
        release: mocks.clientRelease,
      })
  })

  it('rejects sub-images without a main image before inserting the product', async () => {
    const next = vi.fn()
    await handleCreateProduct(
      {
        body: {
          title: 'Mock product without cover',
          description: 'Test fixture',
          base_price: '25',
          discount_percent: '0',
          category_id: '11111111-1111-4111-8111-111111111111',
          variants: '[]',
          total_quantity: '1',
        },
        files: {
          subImages: [{ originalname: 'gallery.png' }],
        },
      },
      {},
      next,
    )

    expect(next).toHaveBeenCalledOnce()
    expect(next.mock.calls[0][0]).toMatchObject({
      status: 422,
      message: 'A main product image is required',
    })
    expect(mocks.clientQuery).toHaveBeenNthCalledWith(1, 'BEGIN')
    expect(mocks.clientQuery).toHaveBeenCalledWith('ROLLBACK')
    expect(
      mocks.clientQuery.mock.calls.some(([query]) =>
        String(query).includes('INSERT INTO products'),
      ),
    ).toBe(false)
    expect(mocks.clientRelease).toHaveBeenCalledOnce()
  })
})
