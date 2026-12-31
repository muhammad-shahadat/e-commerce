import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'

import Item from '../../components/user/Item'
import { ProductGridSkeleton } from '../../components/shared/Skeletons'
import useGetCategories from '../../hooks/useCategoryQueries'
import { useGetProducts } from '../../hooks/useProductQueries'

const SORT_OPTIONS = [
  { label: 'Newest arrivals', value: 'new' },
  { label: 'Most popular', value: 'popular' },
  { label: 'Best sellers', value: 'bestseller' },
  { label: 'Price: low to high', value: 'price_asc' },
  { label: 'Price: high to low', value: 'price_desc' },
]

const FILTER_KEYS = ['category', 'search', 'sort', 'minPrice', 'maxPrice', 'inStock']

const ShopFilters = ({
  idPrefix,
  categories,
  category,
  sort,
  inStock,
  minPrice,
  maxPrice,
  priceError,
  onFilterChange,
  onPriceSubmit,
  onMinPriceChange,
  onMaxPriceChange,
  onClear,
}) => (
  <div className="space-y-6 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
    <div className="flex items-center justify-between">
      <h2 className="text-sm font-bold text-gray-900">Refine your selection</h2>
      <button
        type="button"
        onClick={onClear}
        className="min-h-11 px-2 text-xs font-semibold text-blue-600 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        Clear all
      </button>
    </div>

    <div>
      <label
        htmlFor={`${idPrefix}-category`}
        className="mb-2 block text-xs font-bold uppercase tracking-wide text-gray-500"
      >
        Category
      </label>
      <select
        id={`${idPrefix}-category`}
        value={category}
        onChange={(event) => onFilterChange('category', event.target.value)}
        className="min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10"
      >
        <option value="">All categories</option>
        {categories?.map((item) => (
          <option key={item.id} value={item.slug}>
            {item.name}
          </option>
        ))}
      </select>
    </div>

    <div>
      <label
        htmlFor={`${idPrefix}-sort`}
        className="mb-2 block text-xs font-bold uppercase tracking-wide text-gray-500"
      >
        Sort by
      </label>
      <select
        id={`${idPrefix}-sort`}
        value={sort}
        onChange={(event) => onFilterChange('sort', event.target.value)}
        className="min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10"
      >
        <option value="">Featured</option>
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>

    <form onSubmit={onPriceSubmit}>
      <fieldset>
        <legend className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">
          Price range
        </legend>
        <div className="grid grid-cols-2 gap-2">
          <label className="sr-only" htmlFor={`${idPrefix}-min-price`}>
            Minimum price
          </label>
          <input
            id={`${idPrefix}-min-price`}
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            placeholder="Min"
            value={minPrice}
            onChange={(event) => onMinPriceChange(event.target.value)}
            className="h-11 min-w-0 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10"
          />
          <label className="sr-only" htmlFor={`${idPrefix}-max-price`}>
            Maximum price
          </label>
          <input
            id={`${idPrefix}-max-price`}
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            placeholder="Max"
            value={maxPrice}
            onChange={(event) => onMaxPriceChange(event.target.value)}
            className="h-11 min-w-0 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10"
          />
        </div>
        {priceError && (
          <p className="mt-2 text-xs text-red-600" role="alert">
            {priceError}
          </p>
        )}
        <button
          type="submit"
          className="mt-3 min-h-11 w-full rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 transition hover:border-blue-600 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          Apply price
        </button>
      </fieldset>
    </form>

    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium text-gray-700">
      <input
        type="checkbox"
        checked={inStock}
        onChange={(event) =>
          onFilterChange('inStock', event.target.checked ? 'true' : '')
        }
        className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-600"
      />
      In-stock items
    </label>
  </div>
)

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const [searchText, setSearchText] = useState(searchParams.get('search') || '')
  const [minPriceDraft, setMinPriceDraft] = useState(
    searchParams.get('minPrice') || '',
  )
  const [maxPriceDraft, setMaxPriceDraft] = useState(
    searchParams.get('maxPrice') || '',
  )
  const [priceError, setPriceError] = useState('')

  const { data: categories } = useGetCategories()
  const category = searchParams.get('category') || ''
  const sort = searchParams.get('sort') || ''
  const search = searchParams.get('search') || ''
  const minPrice = searchParams.get('minPrice') || ''
  const maxPrice = searchParams.get('maxPrice') || ''
  const inStock = searchParams.get('inStock') === 'true'
  const requestedPage = Number(searchParams.get('page'))
  const page =
    Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1

  const {
    data,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetProducts({
    category,
    search,
    sort,
    ...(minPrice ? { minPrice } : {}),
    ...(maxPrice ? { maxPrice } : {}),
    ...(inStock ? { inStock: 'true' } : {}),
    page,
    limit: 12,
  })

  const productList = data?.productData || []
  const pagination = data?.pagination || {}

  useEffect(() => {
    setSearchText(search)
    setMinPriceDraft(minPrice)
    setMaxPriceDraft(maxPrice)
    setPriceError('')
  }, [search, minPrice, maxPrice])

  useEffect(() => {
    const rawPage = searchParams.get('page')
    if (rawPage && (!Number.isInteger(Number(rawPage)) || Number(rawPage) < 1)) {
      const nextParams = new URLSearchParams(searchParams)
      nextParams.delete('page')
      setSearchParams(nextParams, { replace: true })
      return
    }

    if (!isFetching && pagination.totalPages !== undefined && rawPage) {
      const lastPage = Math.max(Number(pagination.totalPages) || 1, 1)
      if (page > lastPage) {
        const nextParams = new URLSearchParams(searchParams)
        nextParams.set('page', String(lastPage))
        setSearchParams(nextParams, { replace: true })
      }
    }
  }, [isFetching, page, pagination.totalPages, searchParams, setSearchParams])

  const handleUpdateFilter = (key, value) => {
    const nextParams = new URLSearchParams(searchParams)
    if (value) nextParams.set(key, value)
    else nextParams.delete(key)
    if (key !== 'page') nextParams.delete('page')
    setSearchParams(nextParams)
  }

  const handleSearchSubmit = (event) => {
    event.preventDefault()
    handleUpdateFilter('search', searchText.trim())
  }

  const handlePriceSubmit = (event) => {
    event.preventDefault()
    const min = minPriceDraft.trim()
    const max = maxPriceDraft.trim()

    if (
      (min && (!Number.isFinite(Number(min)) || Number(min) < 0)) ||
      (max && (!Number.isFinite(Number(max)) || Number(max) < 0))
    ) {
      setPriceError('Enter valid non-negative prices.')
      return
    }
    if (min && max && Number(min) > Number(max)) {
      setPriceError('Minimum price must not exceed maximum price.')
      return
    }

    setPriceError('')
    const nextParams = new URLSearchParams(searchParams)
    if (min) nextParams.set('minPrice', min)
    else nextParams.delete('minPrice')
    if (max) nextParams.set('maxPrice', max)
    else nextParams.delete('maxPrice')
    nextParams.delete('page')
    setSearchParams(nextParams)
  }

  const handleClearFilters = () => {
    const nextParams = new URLSearchParams(searchParams)
    FILTER_KEYS.forEach((key) => nextParams.delete(key))
    nextParams.delete('page')
    setSearchParams(nextParams)
  }

  const filterProps = {
    categories,
    category,
    sort,
    inStock,
    minPrice: minPriceDraft,
    maxPrice: maxPriceDraft,
    priceError,
    onFilterChange: handleUpdateFilter,
    onPriceSubmit: handlePriceSubmit,
    onMinPriceChange: setMinPriceDraft,
    onMaxPriceChange: setMaxPriceDraft,
    onClear: handleClearFilters,
  }

  const currentPage = Number(pagination.currentPage) || page

  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 pt-9 sm:px-6 sm:pt-12 lg:px-8">
      <section className="mb-8 flex flex-col justify-between gap-5 sm:mb-10 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-sm font-semibold text-blue-600">
            Thoughtful finds for every day
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            Shop the collection
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-gray-500 sm:text-base">
            Browse the full collection and find something you will love.
          </p>
        </div>
        <form
          onSubmit={handleSearchSubmit}
          role="search"
          className="relative w-full sm:max-w-sm"
        >
          <label htmlFor="shop-search" className="sr-only">
            Search products
          </label>
          <input
            id="shop-search"
            type="search"
            placeholder="Search products..."
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            className="h-12 w-full rounded-xl border border-gray-200 bg-white py-2 pl-4 pr-12 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10"
          />
          <button
            type="submit"
            aria-label="Search"
            className="absolute right-1 top-1 flex h-10 w-10 items-center justify-center rounded-lg text-gray-500 transition hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <Search size={19} />
          </button>
        </form>
      </section>

      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8">
        <aside className="hidden lg:block" aria-label="Product filters">
          <ShopFilters {...filterProps} idPrefix="desktop-shop" />
        </aside>

        <section className="min-w-0" aria-label="Product collection">
          <details className="group mb-5 lg:hidden">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-800 shadow-sm marker:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 [&::-webkit-details-marker]:hidden">
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal size={17} />
                Filters and sorting
              </span>
              <span className="text-gray-400 transition group-open:rotate-180">
                <ChevronRight className="rotate-90" size={18} />
              </span>
            </summary>
            <div className="pt-3">
              <ShopFilters {...filterProps} idPrefix="mobile-shop" />
            </div>
          </details>

          <div className="mb-5 flex min-h-11 flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
            <p className="text-sm text-gray-500" aria-live="polite">
              <span className="font-semibold text-gray-900">
                {pagination.totalProducts ?? productList.length}
              </span>{' '}
              {Number(pagination.totalProducts ?? productList.length) === 1
                ? 'piece'
                : 'pieces'}
              {search && (
                <span>
                  {' '}
                  matching <span className="font-medium text-gray-700">“{search}”</span>
                </span>
              )}
            </p>
            {isFetching && !isLoading && (
              <span
                className="inline-flex items-center gap-2 text-xs font-medium text-gray-500"
                role="status"
              >
                <Loader2 size={15} className="animate-spin text-blue-600" />
                Updating collection
              </span>
            )}
          </div>

          {isError && (
            <div
              className="mb-5 flex flex-col justify-between gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700 sm:flex-row sm:items-center"
              role="alert"
            >
              <span>Products could not be loaded. Please try again.</span>
              <button
                type="button"
                onClick={() => refetch()}
                className="min-h-11 self-start font-semibold underline underline-offset-2 sm:self-auto"
              >
                Try again
              </button>
            </div>
          )}

          {isLoading ? (
            <ProductGridSkeleton count={8} />
          ) : productList.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
              {productList.map((product) => {
                const oldPrice =
                  Number(product.base_price) +
                  Number(product.min_price_modifier || 0)
                return (
                  <Item
                    key={product.id}
                    id={product.id}
                    title={product.title}
                    category={product.category_name}
                    image={product.main_image}
                    newPrice={product.effective_price}
                    oldPrice={oldPrice}
                    slug={product.slug}
                  />
                )
              })}
            </div>
          ) : isError ? null : (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-5 py-16 text-center sm:py-20">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-gray-400 shadow-sm">
                <Search size={20} />
              </div>
              <h2 className="mt-4 text-base font-semibold text-gray-900">
                No pieces found
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500">
                Try adjusting your search or filters to discover more from the collection.
              </p>
              <button
                type="button"
                onClick={handleClearFilters}
                className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-blue-600 transition hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <X size={16} />
                Clear filters
              </button>
            </div>
          )}

          {pagination.totalPages > 1 && (
            <nav
              className="mt-10 flex items-center justify-center gap-3"
              aria-label="Product pages"
            >
              <button
                type="button"
                disabled={!pagination.previousPage || isFetching}
                onClick={() =>
                  handleUpdateFilter('page', String(pagination.previousPage))
                }
                aria-label="Previous page"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 transition hover:border-blue-600 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={19} />
              </button>
              <span
                className="min-w-24 text-center text-sm font-semibold text-gray-600"
                aria-live="polite"
              >
                {currentPage} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={!pagination.nextPage || isFetching}
                onClick={() =>
                  handleUpdateFilter('page', String(pagination.nextPage))
                }
                aria-label="Next page"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 transition hover:border-blue-600 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={19} />
              </button>
            </nav>
          )}
        </section>
      </div>
    </main>
  )
}

export default Shop
