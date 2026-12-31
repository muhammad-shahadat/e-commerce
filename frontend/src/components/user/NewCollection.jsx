import { useState } from 'react'
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import Item from '../user/Item'
import { QueryEmpty, QueryError } from '../shared/QueryState'
import { ProductGridSkeleton } from '../shared/Skeletons'
import { useGetProducts } from '../../hooks/useProductQueries'

const NewCollection = () => {
  const [currentPage, setCurrentPage] = useState(1)
  const { data, isLoading, isError, isFetching, refetch } = useGetProducts({
    sort: 'new',
    limit: 8,
    page: currentPage,
  })
  const products = data?.productData || []
  const pagination = data?.pagination || {}

  const handleNext = () => {
    if (pagination.nextPage && !isFetching) {
      setCurrentPage((page) => page + 1)
    }
  }

  const handlePrev = () => {
    if (pagination.previousPage && !isFetching) {
      setCurrentPage((page) => page - 1)
    }
  }

  return (
    <section className="bg-gray-50 px-4 py-12 sm:px-6 md:py-16 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold text-blue-600">Just added</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              New arrivals
            </h2>
            <p className="mt-2 text-sm text-gray-500 sm:text-base">
              Fresh finds for the season ahead.
            </p>
          </div>
          {isFetching && !isLoading && (
            <span className="inline-flex items-center gap-2 text-sm text-gray-500" role="status">
              <Loader2 size={16} className="animate-spin text-blue-600" />
              Updating collection
            </span>
          )}
        </div>

        {isLoading ? (
          <ProductGridSkeleton count={8} />
        ) : isError ? (
          <QueryError message="New arrivals could not be loaded." onRetry={refetch} />
        ) : products.length === 0 ? (
          <QueryEmpty message="New arrivals will appear here as soon as they're available." />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {products.map((product) => {
                const oldPrice =
                  Number(product.base_price) +
                  Number(product.min_price_modifier || 0)
                const discount = Number(product.discount_percent || 0)
                const currentPrice = oldPrice - oldPrice * (discount / 100)

                return (
                  <Item
                    key={product.id}
                    id={product.id}
                    title={product.title}
                    image={product.main_image}
                    newPrice={currentPrice}
                    oldPrice={oldPrice}
                    slug={product.slug}
                  />
                )
              })}
            </div>

            {pagination.totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={!pagination.previousPage || isFetching}
                  aria-label="Previous page of new arrivals"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 transition hover:border-blue-600 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={20} />
                </button>
                <span className="text-sm font-semibold text-gray-600" aria-live="polite">
                  {pagination.currentPage || currentPage} / {pagination.totalPages}
                </span>
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={!pagination.nextPage || isFetching}
                  aria-label="Next page of new arrivals"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 transition hover:border-blue-600 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}

export default NewCollection
