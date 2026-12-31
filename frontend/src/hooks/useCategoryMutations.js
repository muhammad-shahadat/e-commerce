import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

import api, { getApiErrorMessage, getApiPayload } from '../api/api'

const invalidateCategoryData = (queryClient) => {
  queryClient.invalidateQueries({ queryKey: ['categories'] })
  queryClient.invalidateQueries({ queryKey: ['dashboard'] })
}

const showMutationError = (error) => {
  toast.error(getApiErrorMessage(error))
}

export const useCreateCategories = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (catData) => {
      const res = await api.post('/api/v1/categories', catData)
      return getApiPayload(res)
    },

    onSuccess: (data, variables) => {
      invalidateCategoryData(queryClient)
      const name = variables.categoryName || 'Category'
      toast.success(`${name} Created Successfully`)
    },

    onError: showMutationError,
  })
}

export const useUpdateCategory = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, categoryData }) => {
      const res = await api.patch(`/api/v1/categories/${id}`, categoryData)
      return getApiPayload(res)
    },
    onSuccess: (data) => {
      invalidateCategoryData(queryClient)
      toast.success(`${data?.name || 'Category'} updated successfully.`)
    },
    onError: showMutationError,
  })
}

export const useDeleteCategory = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id) => {
      const res = await api.delete(`/api/v1/categories/${id}`)
      return getApiPayload(res)
    },
    onSuccess: (data) => {
      invalidateCategoryData(queryClient)
      toast.success(`${data?.name || 'Category'} deleted successfully.`)
    },
    onError: showMutationError,
  })
}
