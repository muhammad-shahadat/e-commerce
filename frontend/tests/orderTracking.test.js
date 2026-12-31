import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { QueryClient, QueryObserver } from '@tanstack/react-query'

import { isOrderTrackingLoading } from '../src/utils/isOrderTrackingLoading.js'

describe('order tracking initial state', () => {
  it('does not treat a disabled token query as an active lookup', () => {
    const queryClient = new QueryClient()
    const queryObserver = new QueryObserver(queryClient, {
      queryKey: ['tracked-order', ''],
      queryFn: async () => ({}),
      enabled: false,
    })
    const tokenQuery = queryObserver.getCurrentResult()

    assert.equal(tokenQuery.isPending, true)
    assert.equal(tokenQuery.isFetching, false)
    assert.equal(
      isOrderTrackingLoading({ isPending: false }, tokenQuery),
      false,
    )
    assert.equal(isOrderTrackingLoading({ isPending: true }, tokenQuery), true)

    queryObserver.destroy()
    queryClient.clear()
  })
})
