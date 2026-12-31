import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import api, { getApiPayload } from '../api/api'

export const useGetSettings = () =>
  useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const res = await api.get('/api/v1/settings')
      return getApiPayload(res)
    },
    staleTime: 1000 * 60 * 5,
  })

export const useUpdateSettings = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (settings) => {
      const res = await api.patch('/api/v1/admin/settings', settings)
      return getApiPayload(res)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-low-stock'] })
    },
  })
}
