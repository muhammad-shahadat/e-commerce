import { useNavigate } from 'react-router-dom'

import Item from '../user/Item'
import { useGetRelatedProducts } from '../../hooks/useProductQueries'
import { ProductGridSkeleton } from '../shared/Skeletons'

const RelatedProducts = ({ categoryId, currentProductId }) => {
  const limit = 12
  const navigate = useNavigate()

  const {
    data: relatedProducts,
    isLoading,
    isError,
  } = useGetRelatedProducts(categoryId, currentProductId, limit)

  const categorySlug = relatedProducts?.[0]?.category_slug
  const handleSeeMore = () => {
    if (categorySlug) {
      navigate(`/shop?category=${encodeURIComponent(categorySlug)}`)
    } else {
      navigate('/shop')
    }
  }

  if (isLoading) {
    return (
      <section className="w-full border-t border-gray-100 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <ProductGridSkeleton count={4} />
        </div>
      </section>
    )
  }

  if (isError) {
    return (
      <div className="w-full border-t border-gray-100 py-12 text-center">
        <p className="text-red-500 font-medium">
          Failed to load related products.
        </p>
      </div>
    )
  }

  if (!relatedProducts || relatedProducts.length === 0) return null

  return (
    <section className="w-full border-t border-gray-100 bg-white px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 sm:gap-10">
        <div className="flex flex-col items-start gap-2">
          <h2 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            Related Products
          </h2>
          <p className="text-sm text-gray-500">
            You might also like these collections
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {relatedProducts?.map((product, index) => {
            let currentPrice =
              Number(product.base_price) +
              Number(product.min_price_modifier || 0)

            currentPrice =
              currentPrice - currentPrice * (product.discount_percent / 100)

            return (
              <div
                key={product.id}
                className="min-w-0 animate-in fade-in duration-500"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <Item
                  id={product.id}
                  title={product.title}
                  image={product.main_image}
                  newPrice={currentPrice}
                  oldPrice={
                    Number(product.base_price) +
                    Number(product.min_price_modifier || 0)
                  }
                  slug={product.slug}
                />
              </div>
            )
          })}
        </div>

        {/* --- Action Button --- */}
        <div>
          <button
            onClick={handleSeeMore}
            className="min-h-11 font-semibold text-blue-600 underline underline-offset-4 transition hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            See More Suggestions
          </button>
        </div>
      </div>
    </section>
  )
}

export default RelatedProducts
