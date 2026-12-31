import { useQuery } from '@tanstack/react-query'

import api, { getApiPayload } from '../api/api'

const useGetCategories = () => {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await api.get('/api/v1/categories')
      return getApiPayload(res)
    },

    retry: false,
    staleTime: Infinity,
  })
}

export default useGetCategories
