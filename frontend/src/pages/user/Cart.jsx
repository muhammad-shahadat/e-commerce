import { ArrowLeft, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router-dom'

import CartItemsProduct from '../../components/user/CartItemsProduct/CartItemsProduct'
import CartItemsTotal from '../../components/user/CartItemsTotal/CartItemsTotal'
import useCartStore from '../../stores/useCartStore'

const Cart = () => {
  const cartItems = useCartStore((state) => state.cartItems)
  const itemCount = useCartStore((state) => state.getTotalCartItems())

  return (
    <div className="min-h-[65vh] bg-gray-50/70 py-9 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-col gap-3 border-b border-gray-100 pb-6 sm:mb-9 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">
              Your selection
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              Shopping bag
            </h1>
          </div>
          {cartItems.length > 0 && (
            <p className="text-sm text-gray-500">
              {itemCount} {itemCount === 1 ? 'item' : 'items'}
            </p>
          )}
        </div>

        {cartItems.length > 0 ? (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
            <section
              aria-label="Items in your shopping bag"
              className="divide-y divide-gray-100 rounded-2xl border border-gray-100 bg-white p-3 shadow-sm sm:p-5"
            >
              {cartItems.map((item, index) => (
                <CartItemsProduct
                  key={`${item.id}-${item.variantId}-${index}`}
                  product={item}
                />
              ))}
            </section>
            <CartItemsTotal />
          </div>
        ) : (
          <section className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-gray-100 bg-white px-5 py-16 text-center shadow-sm">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <ShoppingBag size={27} aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">
              Your bag is taking a break
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-6 text-gray-500">
              Find something you love and it will be waiting here for you.
            </p>
            <Link
              to="/shop"
              className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <ArrowLeft size={17} aria-hidden="true" />
              Explore the collection
            </Link>
          </section>
        )}
      </div>
    </div>
  )
}

export default Cart
