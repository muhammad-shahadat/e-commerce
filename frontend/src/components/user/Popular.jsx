import { Link } from 'react-router-dom'
import { ArrowRight, Loader2 } from 'lucide-react'

import Item from './Item'
import { QueryEmpty, QueryError } from '../shared/QueryState'
import { ProductGridSkeleton } from '../shared/Skeletons'
import { useGetProducts } from '../../hooks/useProductQueries'

const Popular = () => {
  const { data, isLoading, isError, isFetching, refetch } = useGetProducts({
    sort: 'popular',
    limit: 8,
    page: 1,
  })
  const products = data?.productData || []

  return (
    <section className="bg-white px-4 py-12 sm:px-6 md:py-16 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold text-blue-600">Customer favorites</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              Popular right now
            </h2>
            <p className="mt-2 text-sm text-gray-500 sm:text-base">
              Discover the pieces everyone is talking about.
            </p>
          </div>
          <Link
            to="/shop?sort=popular"
            className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-gray-700 transition hover:text-blue-600 sm:self-auto"
          >
            Shop popular picks <ArrowRight size={17} />
          </Link>
        </div>

        {isLoading ? (
          <ProductGridSkeleton count={8} />
        ) : isError ? (
          <QueryError message="Popular products could not be loaded." onRetry={refetch} />
        ) : products.length === 0 ? (
          <QueryEmpty message="Popular picks are on their way. Check back soon." />
        ) : (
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
        )}

        {isFetching && !isLoading && (
          <div className="mt-5 flex items-center justify-center gap-2 text-xs text-gray-500" role="status">
            <Loader2 size={14} className="animate-spin" />
            Updating popular picks
          </div>
        )}
      </div>
    </section>
  )
}

export default Popular
