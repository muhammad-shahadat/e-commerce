import { Minus, Plus, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'

import { useGetSettings } from '../../../hooks/useSettingsQueries'
import useCartStore from '../../../stores/useCartStore'
import { formatCurrency } from '../../../utils/formatCurrency'
import SafeImage from '../../shared/SafeImage'

const CartItemsProduct = ({ product }) => {
  const { data: settings } = useGetSettings()
  const { decreaseQuantity, addToCart, removeFromCart } = useCartStore()
  const {
    id,
    variantId,
    title,
    image,
    newPrice,
    quantity,
    variantName,
    stockQuantity,
  } = product
  const hasKnownStock =
    stockQuantity !== undefined &&
    stockQuantity !== null &&
    Number.isSafeInteger(Number(stockQuantity)) &&
    Number(stockQuantity) >= 0
  const canIncrease = hasKnownStock && quantity < Number(stockQuantity)
  const isOverStock = hasKnownStock && quantity > Number(stockQuantity)

  const handleIncrease = () => {
    if (!hasKnownStock) {
      toast.error('Stock is not available for this item. Please remove it and add it again.')
      return
    }
    if (!addToCart(product)) {
      toast.error('You have reached the available stock for this item.')
    }
  }

  return (
    <article className="flex gap-3 py-4 first:pt-1 last:pb-1 sm:gap-5 sm:py-5">
      <SafeImage
        src={image}
        alt={title}
        className="h-28 w-24 shrink-0 rounded-xl bg-gray-50 object-cover sm:h-36 sm:w-28"
      />
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="line-clamp-2 text-sm font-semibold leading-5 text-gray-900 sm:text-base">
              {title}
            </h2>
            {variantName && (
              <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                {variantName}
              </p>
            )}
            <p className="mt-2 text-sm font-bold text-gray-700">
              {formatCurrency(newPrice, settings)}
              <span className="ml-1 font-normal text-gray-400">/ item</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => removeFromCart(id, variantId)}
            aria-label={`Remove ${title} from bag`}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-400 transition hover:bg-red-50 hover:text-[#ff4433] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Trash2 size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="inline-flex h-11 items-center rounded-xl border border-gray-200 bg-white">
              <button
                type="button"
                onClick={() => decreaseQuantity(id, variantId)}
                aria-label={`Decrease ${title} quantity`}
                className="flex h-10 w-10 items-center justify-center rounded-l-xl text-gray-600 transition hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                <Minus size={15} aria-hidden="true" />
              </button>
              <span
                className="min-w-8 text-center text-sm font-semibold text-gray-900"
                aria-live="polite"
              >
                {quantity}
              </span>
              <button
                type="button"
                onClick={handleIncrease}
                disabled={!canIncrease}
                aria-label={`Increase ${title} quantity`}
                className="flex h-10 w-10 items-center justify-center rounded-r-xl text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:text-gray-300 focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                <Plus size={15} aria-hidden="true" />
              </button>
            </div>
            {isOverStock && (
              <p className="mt-1 text-xs font-medium text-red-600" role="alert">
                Only {stockQuantity} available. Reduce quantity to continue.
              </p>
            )}
            {!hasKnownStock && (
              <p className="mt-1 max-w-56 text-xs text-amber-700">
                Remove this older item and add it again to refresh stock.
              </p>
            )}
          </div>
          <p className="text-base font-bold text-gray-900 sm:text-lg">
            {formatCurrency(quantity * newPrice, settings)}
          </p>
        </div>
      </div>
    </article>
  )
}

export default CartItemsProduct
