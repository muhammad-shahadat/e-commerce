import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

import api from '../api/api'
import { getApiPayload } from '../api/api'
import useProductStore from '../stores/useProductStore'

export const useCreateProducts = () => {
  const queryClient = useQueryClient()
  const { onProductSuccess } = useProductStore()

  return useMutation({
    mutationFn: async (formData) => {
      const res = await api.post('/api/v1/products', formData)
      return getApiPayload(res)
    },

    onSuccess: (data, variables, context) => {
      onProductSuccess(data) // Zustand update
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['admin-products'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      const title = variables.get('title') // variables received formData that is not js object. so used get()
      toast.success(`${title} Created Successfully`)
    },

    onError: (err) => {
      toast.error(err.response?.data?.message || 'Error creating product!')
    },
  })
}

export const useUpdateProductBasicInfo = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ slug, updateData }) => {
      // কন্ট্রোলার অনুযায়ী PATCH মেথড এবং URL-এ slug পাস হবে
      const res = await api.patch(
        `/api/v1/products/${slug}/basic-info`,
        updateData,
      )
      return getApiPayload(res)
    },

    onSuccess: (data, variables) => {
      // প্রোডাক্ট লিস্ট এবং ওই স্পেসিফিক প্রোডাক্টের ক্যাশ ডাটা ইনভ্যালিডেট করা
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['admin-products'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-low-stock'] })
      queryClient.invalidateQueries({ queryKey: ['product', variables.slug] })

      toast.success('Product basic information updated successfully!')
    },

    onError: (err) => {
      const errorMessage =
        err.response?.data?.message || 'Failed to update product info!'
      toast.error(errorMessage)
    },
  })
}

export const useUpdateProductImages = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ slug, formData }) => {
      // হেডার ছাড়াই একদম ক্লিন রিকোয়েস্ট, এক্সিওস নিজেই ফর্মডাটা হ্যান্ডেল করবে
      const res = await api.patch(`/api/v1/products/${slug}/images`, formData)
      return getApiPayload(res)
    },

    onSuccess: (data, variables) => {
      // ক্যাশ ইনভ্যালিডেশন
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['admin-products'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-low-stock'] })
      queryClient.invalidateQueries({ queryKey: ['product', variables.slug] })

      toast.success('Product images updated successfully! 🚀')
    },

    onError: (err) => {
      const errorMessage =
        err.response?.data?.message || 'Failed to update product images!'
      toast.error(errorMessage)
    },
  })
}

export const useSyncProductVariants = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ slug, variants, total_quantity }) => {
      // এখানে ডাটা JSON বডিতে যাবে, ফর্ম-ডাটা নয়
      const res = await api.patch(`/api/v1/products/${slug}/variants`, {
        total_quantity,
        variants,
      })
      return getApiPayload(res)
    },

    onSuccess: (data, variables) => {
      // ক্যাশ ইনভ্যালিডেশন যাতে এডিট পেজে লেটেস্ট ডাটা রিফ্লেক্ট করে
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['admin-products'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-low-stock'] })
      queryClient.invalidateQueries({ queryKey: ['product', variables.slug] })
      toast.success(data?.message || 'Product variants synced successfully! 🚀')
    },

    onError: (err) => {
      const errorMessage =
        err.response?.data?.message || 'Failed to sync product variants!'
      toast.error(errorMessage)
    },
  })
}

export const useUpdateSingleInventory = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ slug, product_variant_id, stock_quantity }) => {
      const res = await api.patch(`/api/v1/products/${slug}/inventory`, {
        product_variant_id,
        stock_quantity,
      })
      return getApiPayload(res)
    },

    onSuccess: (data, variables) => {
      // ক্যাশ রিফ্রেশ যাতে এডিট পেজে স্টক সাথে সাথে আপডেট হয়
      queryClient.invalidateQueries({ queryKey: ['dashboard-low-stock'] })
      queryClient.invalidateQueries({ queryKey: ['admin-products'] })
      queryClient.invalidateQueries({ queryKey: ['product', variables.slug] })
      toast.success(data?.message || 'Inventory updated successfully! 📦')
    },

    onError: (err) => {
      const errorMessage =
        err.response?.data?.message || 'Failed to update inventory!'
      toast.error(errorMessage)
    },
  })
}

export const useDeleteProduct = () => {
  const queryClient = useQueryClient()

  return useMutation({
    // mutationFn এ আমরা প্রোডাক্ট আইডি (id) রিসিভ করব
    mutationFn: async (id) => {
      const res = await api.delete(`/api/v1/products/${id}`)
      return getApiPayload(res)
    },

    // variables এর ভেতরে মূলত ওই পাস করা id-টাই পাওয়া যাবে
    onSuccess: (data, variables) => {
      // ১. প্রোডাক্টস লিস্ট ক্যাশ ইনভ্যালিডেট করা (যাতে টেবিল অটো-রিফ্রেশ হয়)
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['admin-products'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })

      // ২. সাকসেস মেসেজ টোস্ট আকারে দেখানো
      toast.success('Product Deleted Successfully')
    },

    onError: (err) => {
      // ব্যাকএন্ডের custom error message (যেমন: "This product cannot be deleted because...") হ্যান্ডেল করা
      const errorMessage =
        err.response?.data?.message || 'Error deleting product!'
      toast.error(errorMessage)
    },
  })
}
