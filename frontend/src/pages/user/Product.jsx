import { Link, useParams } from 'react-router-dom'

import { useGetProduct } from '../../hooks/useProductQueries'
import Breadcrumbs from '../../components/user/Breadcrumbs/Breadcrumbs'
import ProductDisplay from '../../components/user/ProductDisplay'
import DescriptionBox from '../../components/user/DescriptionBox/DescriptionBox'
import RelatedProducts from '../../components/user/RelatedProducts'
import { ProductDetailSkeleton } from '../../components/shared/Skeletons'

const Product = () => {
  const { slug } = useParams()

  const { data: productData, isLoading, isError } = useGetProduct(slug)

  if (isLoading)
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <ProductDetailSkeleton />
      </div>
    )

  if (isError || !productData)
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-7xl flex-col items-center justify-center gap-3 px-4 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Product not found</h1>
        <p className="text-sm text-gray-500">
          This product may be unavailable or the link may have changed.
        </p>
        <Link
          to="/shop"
          className="mt-2 inline-flex min-h-11 items-center rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          Browse products
        </Link>
      </div>
    )

  return (
    <div>
      <Breadcrumbs
        categoryTree={productData.categoryTree}
        title={productData.product.title}
      />

      <ProductDisplay key={productData.product.id} productData={productData} />
      <DescriptionBox description={productData.product.description} />
      <RelatedProducts
        categoryId={productData.product.category_id}
        currentProductId={productData.product.id}
      />
    </div>
  )
}

export default Product
