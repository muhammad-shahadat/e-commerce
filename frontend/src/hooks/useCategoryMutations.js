import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

import api, { getApiPayload } from '../api/api'

export const useCreateCategories = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (catData) => {
      const res = await api.post('/api/v1/categories', catData)
      return getApiPayload(res)
    },

    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      const name = variables.categoryName || 'Category'
      toast.success(`${name} Created Successfully`)
    },

    onError: (err) => {
      toast.error(err.response?.data?.message || 'Error creating category!')
    },
  })
}
