import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { formatCurrency } from '../src/utils/formatCurrency.js'
import {
  getNextProductStep,
  getProductFormAction,
  hasMainProductImage,
} from '../src/utils/productFormFlow.js'

describe('admin product form flow', () => {
  it('keeps the second step as Continue and only exposes submit on step three', () => {
    assert.equal(getProductFormAction(1, 3), 'continue')
    assert.equal(getNextProductStep(1, 3), 2)
    assert.equal(getProductFormAction(2, 3), 'submit')
  })

  it('requires a selected main image', () => {
    assert.equal(hasMainProductImage(null), false)
    assert.equal(hasMainProductImage({ file: null }), false)
    assert.equal(hasMainProductImage({ file: { name: 'cover.png' } }), true)
  })
})

describe('admin product currency display', () => {
  it('formats prices with the configured store currency symbol', () => {
    const formatted = formatCurrency(1234.5, {
      currency_code: 'BDT',
      currency_symbol: '৳',
    })

    assert.ok(formatted.startsWith('৳'))
    assert.ok(!formatted.startsWith('$'))
  })
})
