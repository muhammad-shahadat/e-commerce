import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react'

import { useDeleteProduct } from '../../hooks/useProductMutations'
import { useGetAdminProducts } from '../../hooks/useProductQueries'
import useGetCategories from '../../hooks/useCategoryQueries'
import { useGetSettings } from '../../hooks/useSettingsQueries'
import useProductStore from '../../stores/useProductStore'
import { formatCurrency } from '../../utils/formatCurrency'

const formatPrice = (value, settings) => formatCurrency(value, settings)

const getProductPrice = (product) => {
  const basePrice =
    Number(product.base_price || 0) +
    Number(product.min_price_modifier || 0)
  const discount = Number(product.discount_percent || 0)

  return {
    basePrice,
    finalPrice: basePrice * (1 - discount / 100),
    discount,
  }
}

const ProductStatus = ({ isActive }) => (
  <span
    className={`inline-flex min-h-7 items-center rounded-full px-2.5 text-xs font-semibold ${
      isActive
        ? 'bg-emerald-50 text-emerald-700'
        : 'bg-amber-50 text-amber-700'
    }`}
  >
    {isActive ? 'Active' : 'Inactive / Draft'}
  </span>
)

const StockStatus = ({ quantity }) => {
  const inStock = Number(quantity) > 0

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-sm font-medium ${
        inStock ? 'text-gray-700' : 'text-rose-600'
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          inStock ? 'bg-emerald-500' : 'bg-rose-500'
        }`}
      />
      {Number(quantity || 0).toLocaleString('en-US')}
    </span>
  )
}

const ProductListSkeleton = () => (
  <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white">
    <div className="hidden divide-y divide-gray-100 lg:block">
      {Array.from({ length: 6 }, (_, index) => (
        <div className="flex h-[88px] animate-pulse items-center gap-6 px-6" key={index}>
          <div className="h-12 w-12 rounded-xl bg-gray-100" />
          <div className="h-4 w-48 rounded bg-gray-100" />
          <div className="h-4 w-24 rounded bg-gray-100" />
          <div className="h-4 w-20 rounded bg-gray-100" />
          <div className="h-4 w-24 rounded bg-gray-100" />
          <div className="ml-auto h-9 w-20 rounded-lg bg-gray-100" />
        </div>
      ))}
    </div>
    <div className="space-y-3 p-4 lg:hidden">
      {Array.from({ length: 4 }, (_, index) => (
        <div
          className="flex animate-pulse gap-3 rounded-xl border border-gray-100 p-4"
          key={index}
        >
          <div className="h-16 w-16 shrink-0 rounded-xl bg-gray-100" />
          <div className="flex-1 space-y-3 py-1">
            <div className="h-4 w-3/4 rounded bg-gray-100" />
            <div className="h-3 w-1/2 rounded bg-gray-100" />
            <div className="h-3 w-2/3 rounded bg-gray-100" />
          </div>
        </div>
      ))}
    </div>
    <span className="sr-only" role="status">
      Loading products
    </span>
  </div>
)

const ProductList = () => {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('search') || ''
  const category = searchParams.get('category') || ''
  const status = searchParams.get('is_active') || ''
  const inStock = searchParams.get('inStock') || ''
  const sort = searchParams.get('sort') || 'newest'
  const pageParam = Number(searchParams.get('page'))
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1
  const [localSearch, setLocalSearch] = useState(search)
  const [deletingProductId, setDeletingProductId] = useState(null)

  const { lastAddedProduct, totalProductsCreated } = useProductStore()
  const {
    data: categories,
    isError: isCategoriesError,
  } = useGetCategories()
  const {
    data: settings,
    error: settingsError,
    isError: isSettingsError,
    isLoading: isSettingsLoading,
    refetch: refetchSettings,
  } = useGetSettings()
  const {
    data,
    error,
    isError,
    isFetching,
    isLoading,
    refetch,
  } = useGetAdminProducts({
    page,
    limit: 10,
    search,
    category,
    is_active: status || undefined,
    inStock: inStock || undefined,
    sort,
  })
  const { mutate: deleteProduct, isPending: isDeleting } = useDeleteProduct()

  const productList = data?.productData || []
  const pagination = data?.pagination || {}
  const totalProducts = Number(pagination.totalProducts || 0)
  const totalPages = Number(pagination.totalPages || 0)

  useEffect(() => {
    setLocalSearch(search)
  }, [search])

  useEffect(() => {
    if (localSearch === search) return undefined

    const timeoutId = setTimeout(() => {
      const nextParams = new URLSearchParams(searchParams)
      if (localSearch.trim()) nextParams.set('search', localSearch.trim())
      else nextParams.delete('search')
      nextParams.delete('page')
      setSearchParams(nextParams)
    }, 350)

    return () => clearTimeout(timeoutId)
  }, [localSearch, search, searchParams, setSearchParams])

  const updateFilter = (key, value) => {
    const nextParams = new URLSearchParams(searchParams)
    if (value) nextParams.set(key, value)
    else nextParams.delete(key)
    if (key !== 'page') nextParams.delete('page')
    setSearchParams(nextParams)
  }

  const handleDelete = (product) => {
    const confirmed = window.confirm(
      `Delete "${product.title}" permanently? Products linked to existing orders may not be deletable.`,
    )
    if (!confirmed) return

    setDeletingProductId(product.id)
    deleteProduct(product.id, {
      onSettled: () => setDeletingProductId(null),
    })
  }

  const openEdit = (product) => {
    navigate(`/admin/products/edit?slug=${encodeURIComponent(product.slug)}`)
  }

  const renderProductActions = (product) => (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => openEdit(product)}
        aria-label={`Edit ${product.title}`}
        title="Edit product"
        className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-gray-500 transition hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <Pencil size={17} />
      </button>
      <button
        type="button"
        onClick={() => handleDelete(product)}
        disabled={isDeleting}
        aria-label={`Delete ${product.title}`}
        title="Delete product"
        className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-gray-500 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {deletingProductId === product.id ? (
          <Loader2 className="animate-spin" size={17} />
        ) : (
          <Trash2 size={17} />
        )}
      </button>
    </div>
  )

  return (
    <section className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold text-blue-600">Catalog</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            Products
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your product catalog and inventory.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/admin/products/add')}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <Plus size={18} />
          Add product
        </button>
      </div>

      {lastAddedProduct && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-emerald-600">
            <Package size={17} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-emerald-900">
              Product created
            </p>
            <p className="mt-0.5 text-sm text-emerald-800">
              {lastAddedProduct.title} (SKU: {lastAddedProduct.productSku}).
              {' '}Created this session: {totalProductsCreated}.
            </p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-800">
          <SlidersHorizontal className="text-blue-600" size={17} />
          Find products
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <label className="relative sm:col-span-2 xl:col-span-1">
            <span className="sr-only">Search products</span>
            <Search
              aria-hidden="true"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
              size={17}
            />
            <input
              type="search"
              value={localSearch}
              onChange={(event) => setLocalSearch(event.target.value)}
              placeholder="Search name or SKU"
              className="min-h-11 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </label>

          <label>
            <span className="sr-only">Filter by category</span>
            <select
              value={category}
              onChange={(event) => updateFilter('category', event.target.value)}
              className="min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">All categories</option>
              {categories?.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span className="sr-only">Filter by product status</span>
            <select
              value={status}
              onChange={(event) => updateFilter('is_active', event.target.value)}
              className="min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">All statuses</option>
              <option value="true">Active</option>
              <option value="false">Inactive / Draft</option>
            </select>
          </label>

          <label>
            <span className="sr-only">Filter by stock</span>
            <select
              value={inStock}
              onChange={(event) => updateFilter('inStock', event.target.value)}
              className="min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">All stock</option>
              <option value="true">In stock</option>
              <option value="false">Out of stock</option>
            </select>
          </label>

          <label>
            <span className="sr-only">Sort products</span>
            <select
              value={sort}
              onChange={(event) => updateFilter('sort', event.target.value)}
              className="min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="newest">Newest</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="stock_asc">Stock: low to high</option>
              <option value="stock_desc">Stock: high to low</option>
              <option value="popular">Most viewed</option>
              <option value="bestseller">Best selling</option>
            </select>
          </label>
        </div>
        {isCategoriesError && (
          <p className="mt-3 text-xs text-rose-600">
            Categories could not be loaded. Other product filters are still available.
          </p>
        )}
      </div>

      {isLoading || isSettingsLoading ? (
        <ProductListSkeleton />
      ) : isError || isSettingsError ? (
        <div
          className="rounded-2xl border border-rose-100 bg-white p-8 text-center shadow-sm"
          role="alert"
        >
          <AlertCircle className="mx-auto text-rose-500" size={25} />
          <h2 className="mt-3 text-base font-semibold text-gray-900">
            {isSettingsError
              ? 'Store currency could not be loaded'
              : 'Products could not be loaded'}
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            {(isSettingsError ? settingsError : error)?.response?.data
              ?.message || 'Check your connection and try again.'}
          </p>
          <button
            type="button"
            onClick={() => {
              if (isError) refetch()
              if (isSettingsError) refetchSettings()
            }}
            className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl border border-gray-200 px-4 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Try again
          </button>
        </div>
      ) : productList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-5 py-16 text-center">
          <ShoppingBag className="mx-auto text-gray-300" size={30} />
          <h2 className="mt-3 text-base font-semibold text-gray-900">
            No products found
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Try changing the search or filters.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          {isFetching && (
            <div
              className="h-0.5 w-full animate-pulse bg-blue-500"
              role="progressbar"
              aria-label="Updating product list"
            />
          )}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[960px] text-left">
              <caption className="sr-only">Admin product list</caption>
              <thead className="border-b border-gray-100 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-5 py-4">Product</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-4 py-4">Category</th>
                  <th className="px-4 py-4">Price</th>
                  <th className="px-4 py-4">Stock</th>
                  <th className="px-4 py-4">Views / Sold</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {productList.map((product) => {
                  const { basePrice, finalPrice, discount } =
                    getProductPrice(product)

                  return (
                    <tr
                      key={product.id}
                      className="transition-colors hover:bg-gray-50/70"
                    >
                      <td className="px-5 py-4">
                        <div className="flex min-w-56 items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-gray-50">
                            {product.main_image ? (
                              <img
                                src={product.main_image}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <ShoppingBag
                                aria-hidden="true"
                                className="text-gray-300"
                                size={19}
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="max-w-64 truncate text-sm font-semibold text-gray-900">
                              {product.title}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                              SKU: {product.sku || '—'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <ProductStatus isActive={product.is_active} />
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-flex rounded-lg bg-gray-50 px-2.5 py-1.5 text-xs font-medium text-gray-600">
                          {product.category_name || 'Unassigned'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <p className="text-sm font-semibold text-gray-900">
                          {formatPrice(finalPrice, settings)}
                        </p>
                        {discount > 0 && (
                          <p className="mt-0.5 text-xs text-gray-400 line-through">
                            {formatPrice(basePrice, settings)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <StockStatus quantity={product.total_quantity} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs text-gray-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Eye aria-hidden="true" size={14} />
                          {Number(product.view_count || 0).toLocaleString('en-US')}
                        </span>
                        <span className="mt-1 block text-gray-400">
                          {Number(product.sold_count || 0).toLocaleString('en-US')} sold
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end">
                          {renderProductActions(product)}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-gray-100 lg:hidden">
            {productList.map((product) => {
              const { basePrice, finalPrice, discount } = getProductPrice(product)

              return (
                <article className="p-4 sm:p-5" key={product.id}>
                  <div className="flex items-start gap-3">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-gray-50">
                      {product.main_image ? (
                        <img
                          src={product.main_image}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ShoppingBag
                          aria-hidden="true"
                          className="text-gray-300"
                          size={21}
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold text-gray-900">
                          {product.title}
                        </h2>
                        <ProductStatus isActive={product.is_active} />
                      </div>
                      <p className="mt-1 text-xs text-gray-500">
                        {product.category_name || 'Unassigned'} · SKU:{' '}
                        {product.sku || '—'}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="text-sm font-semibold text-gray-900">
                          {formatPrice(finalPrice, settings)}
                        </span>
                        {discount > 0 && (
                          <span className="text-xs text-gray-400 line-through">
                            {formatPrice(basePrice, settings)}
                          </span>
                        )}
                        <StockStatus quantity={product.total_quantity} />
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
                    <p className="inline-flex items-center gap-2 text-xs text-gray-500">
                      <Eye aria-hidden="true" size={14} />
                      {Number(product.view_count || 0).toLocaleString('en-US')} views
                      <span aria-hidden="true">·</span>
                      {Number(product.sold_count || 0).toLocaleString('en-US')} sold
                    </p>
                    {renderProductActions(product)}
                  </div>
                </article>
              )
            })}
          </div>

          <div className="flex flex-col gap-3 border-t border-gray-100 bg-gray-50/60 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="text-sm text-gray-500" aria-live="polite">
              Showing {(page - 1) * Number(pagination.limit || 10) + 1}–
              {Math.min(page * Number(pagination.limit || 10), totalProducts)} of{' '}
              {totalProducts} products
            </p>
            {totalPages > 1 && (
              <nav
                className="flex items-center justify-between gap-2 sm:justify-end"
                aria-label="Product list pages"
              >
                <button
                  type="button"
                  onClick={() => updateFilter('page', String(page - 1))}
                  disabled={page <= 1 || isFetching}
                  className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronLeft aria-hidden="true" size={17} />
                  Previous
                </button>
                <span className="px-2 text-sm font-medium text-gray-600">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => updateFilter('page', String(page + 1))}
                  disabled={page >= totalPages || isFetching}
                  className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                  <ChevronRight aria-hidden="true" size={17} />
                </button>
              </nav>
            )}
          </div>
        </div>
      )}
    </section>
  )
}

export default ProductList
