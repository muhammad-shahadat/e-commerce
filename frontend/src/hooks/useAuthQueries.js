import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import api, { getApiPayload } from '../api/api'

export const useGetAdmin = () =>
  useQuery({
    queryKey: ['auth', 'admin'],
    queryFn: async () => {
      const res = await api.get('/api/v1/auth/me')
      return getApiPayload(res)
    },
    retry: false,
  })

export const useAdminLogin = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (credentials) => {
      const res = await api.post('/api/v1/auth/login', credentials)
      return getApiPayload(res)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth'] })
    },
  })
}

export const useGuestAdminLogin = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      const res = await api.post('/api/v1/auth/guest-login')
      return getApiPayload(res)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth'] })
    },
  })
}

export const useAdminLogout = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      const res = await api.post('/api/v1/auth/logout')
      return getApiPayload(res)
    },
    onSuccess: () => {
      queryClient.clear()
    },
  })
}
