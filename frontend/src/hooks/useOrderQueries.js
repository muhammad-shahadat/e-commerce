import { useMutation, useQuery } from '@tanstack/react-query'
import api, { getApiPayload } from '../api/api'

// ১. সব অর্ডারের লিস্ট আনার হুক (ফিল্টার সহ)
export const useGetOrders = (params) => {
  return useQuery({
    queryKey: ['orders', params],
    queryFn: async () => {
      const res = await api.get('/api/v1/orders', { params })
      return getApiPayload(res)
    },
    placeholderData: (previousData) => previousData,
    staleTime: 1000 * 60 * 2, // ২ মিনিট ডাটা ফ্রেশ থাকবে
  })
}

// ২. সিঙ্গেল অর্ডারের ডিটেইলস আনার হুক
export const useGetOrder = (id) => {
  return useQuery({
    queryKey: ['order', id],
    queryFn: async () => {
      const res = await api.get(`/api/v1/orders/${id}`)
      return getApiPayload(res)
    },
    enabled: !!id, // আইডি থাকলে তবেই ফায়ার হবে
  })
}

export const useTrackOrder = () =>
  useMutation({
    mutationFn: async ({ trackingToken, orderNumber, phone }) => {
      const params = trackingToken
        ? { token: trackingToken }
        : { orderNumber, phone }
      const res = await api.get('/api/v1/orders/track', {
        params,
        timeout: 10000,
      })
      return getApiPayload(res)
    },
  })

export const useGetTrackedOrder = (trackingToken, enabled = true) =>
  useQuery({
    queryKey: ['tracked-order', trackingToken],
    queryFn: async () => {
      const res = await api.get('/api/v1/orders/track', {
        params: { token: trackingToken },
        timeout: 10000,
      })
      return getApiPayload(res)
    },
    enabled: Boolean(trackingToken) && enabled,
    retry: false,
  })
