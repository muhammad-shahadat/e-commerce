import { useState } from 'react'
import { HashLink } from 'react-router-hash-link'
import {
  Check,
  LoaderCircle,
  ShoppingBag,
  ShoppingCart,
  ShieldCheck,
  Truck,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'

import useCartStore from '../../stores/useCartStore'
import { usePlaceOrder } from '../../hooks/useOrderMutations'
import OrderModal from './OrderModal'
import { useGetSettings } from '../../hooks/useSettingsQueries'
import { formatCurrency } from '../../utils/formatCurrency'
import SafeImage from '../shared/SafeImage'

const colorNames = {
  black: '#111827',
  blue: '#2563EB',
  brown: '#92400E',
  green: '#16A34A',
  grey: '#6B7280',
  gray: '#6B7280',
  ivory: '#EEE9DF',
  midnight: '#26344A',
  navy: '#26344A',
  orange: '#EA580C',
  pink: '#EC4899',
  purple: '#9333EA',
  red: '#EF4444',
  rose: '#BD7778',
  white: '#FFFFFF',
  yellow: '#EAB308',
}

const getSwatchColor = (value) => {
  const normalizedValue = value.trim().toLowerCase()
  return colorNames[normalizedValue] || value
}

const imageOrder = (left, right) =>
  Number(Boolean(right.is_main)) - Number(Boolean(left.is_main)) ||
  Number(left.sort_order ?? 0) - Number(right.sort_order ?? 0)

const ProductDisplay = ({ productData }) => {
  const navigate = useNavigate()
  const { product, variants = [], images = [], categoryTree = [] } = productData
  const { data: settings } = useGetSettings()
  const addToCart = useCartStore((state) => state.addToCart)
  const { mutate, isPending } = usePlaceOrder()
  const [selectedVariantId, setSelectedVariantId] = useState(
    variants[0]?.product_variant_id ?? null,
  )
  const [selectedImageId, setSelectedImageId] = useState(null)
  const [showOrderModal, setShowOrderModal] = useState(false)
  const [addedToCart, setAddedToCart] = useState(false)

  const sortedImages = [...images].sort(imageOrder)
  const selectedVariant =
    variants.find(
      (variant) => variant.product_variant_id === selectedVariantId,
    ) || variants[0] || null
  const selectedOptions = selectedVariant?.options || []
  const optionGroups = variants.reduce((groups, variant) => {
    for (const option of variant.options || []) {
      const optionName = String(option.option_name || '').trim()
      const optionValue = String(option.option_value || '').trim()
      if (!optionName || !optionValue) continue

      const group = groups.find(
        (item) => item.name.toLowerCase() === optionName.toLowerCase(),
      )
      if (group) {
        if (
          !group.values.some(
            (value) => value.toLowerCase() === optionValue.toLowerCase(),
          )
        ) {
          group.values.push(optionValue)
        }
      } else {
        groups.push({ name: optionName, values: [optionValue] })
      }
    }
    return groups
  }, [])

  const matchingImages = sortedImages.filter((image) => {
    if (!image.option_name || !image.option_value) return true
    return selectedOptions.some(
      (option) =>
        option.option_name?.toLowerCase() === image.option_name.toLowerCase() &&
        option.option_value?.toLowerCase() === image.option_value.toLowerCase(),
    )
  })
  const genericImages = matchingImages.filter(
    (image) => !image.option_name || !image.option_value,
  )
  const attributeImages = matchingImages.filter(
    (image) => image.option_name && image.option_value,
  )
  const visibleImages =
    attributeImages.length > 0
      ? [...attributeImages.sort(imageOrder), ...genericImages.sort(imageOrder)]
      : genericImages.length > 0
        ? genericImages.sort(imageOrder)
        : sortedImages
  const displayImage =
    visibleImages.find((image) => image.id === selectedImageId) ||
    visibleImages[0] ||
    null

  const basePrice = Number(product.base_price) || 0
  const priceModifier = Number(selectedVariant?.price_modifier) || 0
  const oldPrice = basePrice + priceModifier
  const discountPercent = Number(product.discount_percent) || 0
  const newPrice = oldPrice - oldPrice * (discountPercent / 100)
  const inStock =
    Boolean(selectedVariant?.product_variant_id) &&
    Number(selectedVariant?.stock_quantity) > 0
  const currentCategory = categoryTree[categoryTree.length - 1]

  const selectOption = (optionName, optionValue) => {
    const candidates = variants.filter((variant) =>
      (variant.options || []).some(
        (option) =>
          option.option_name?.toLowerCase() === optionName.toLowerCase() &&
          option.option_value?.toLowerCase() === optionValue.toLowerCase(),
      ),
    )
    if (!candidates.length) return

    const matchingCurrentCombination = candidates.find((variant) =>
      selectedOptions.every((option) =>
        (variant.options || []).some(
          (candidateOption) =>
            candidateOption.option_name?.toLowerCase() ===
              option.option_name?.toLowerCase() &&
            candidateOption.option_value?.toLowerCase() ===
              option.option_value?.toLowerCase(),
        ),
      ),
    )
    const nextVariant = matchingCurrentCombination || candidates[0]
    setSelectedVariantId(nextVariant.product_variant_id)
    setSelectedImageId(null)
    setAddedToCart(false)
  }

  const handleAddToCart = () => {
    if (!inStock) return

    const added = addToCart({
      id: product.id,
      variantId: selectedVariant.product_variant_id,
      title: product.title,
      image: displayImage?.image_url,
      newPrice,
      quantity: 1,
      stockQuantity: Number(selectedVariant.stock_quantity),
      variantName: selectedOptions
        .map((option) => option.option_value)
        .join(' / '),
    })
    setAddedToCart(added)
    if (!added) {
      toast.error('You have reached the available stock for this item.')
    }
  }

  const handlePlaceOrder = (formData) => {
    if (!inStock) return

    mutate(
      {
        ...formData,
        items: [
          {
            product_id: product.id,
            product_variant_id: selectedVariant.product_variant_id,
            quantity: 1,
          },
        ],
      },
      {
        onSuccess: (data) => {
          navigate('/order-success', { state: { orderData: data } })
          setShowOrderModal(false)
        },
      },
    )
  }

  if (!product) return null

  return (
    <section className="px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="grid grid-cols-[68px_minmax(0,1fr)] gap-3 sm:grid-cols-[88px_minmax(0,1fr)] sm:gap-4">
          <div className="flex flex-col gap-3">
            {visibleImages.map((image, index) => (
              <button
                key={image.id || image.image_url}
                type="button"
                onClick={() => setSelectedImageId(image.id)}
                aria-label={`View product image ${index + 1}`}
                aria-pressed={displayImage?.id === image.id}
                className={`aspect-[3/4] min-h-11 overflow-hidden rounded-xl border-2 bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  displayImage?.id === image.id
                    ? 'border-blue-600'
                    : 'border-transparent hover:border-gray-300'
                }`}
              >
                <SafeImage
                  src={image.image_url}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
          <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-gray-50 sm:rounded-3xl">
            <SafeImage
              src={displayImage?.image_url}
              alt={`${product.title}${selectedOptions.length ? ` - ${selectedOptions.map((option) => option.option_value).join(' / ')}` : ''}`}
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        <div className="flex flex-col pt-1 lg:pt-4">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">
            {currentCategory?.name || 'Collection'}
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            {product.title}
          </h1>
          {Number(product.view_count) > 0 && (
            <p className="mt-3 text-sm text-gray-500">
              {Number(product.view_count).toLocaleString()} views
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-baseline gap-3">
            <span className="text-2xl font-bold text-gray-900">
              {formatCurrency(newPrice, settings)}
            </span>
            {oldPrice > newPrice && (
              <>
                <span className="text-base text-gray-400 line-through">
                  {formatCurrency(oldPrice, settings)}
                </span>
                <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-[#FF4433]">
                  {discountPercent}% OFF
                </span>
              </>
            )}
          </div>

          <p className="mt-5 max-w-lg text-sm leading-7 text-gray-600">
            {product.description?.slice(0, 180) ||
              'Explore the product details and available options below.'}
            {product.description?.length > 180 ? '...' : ''}
            {product.description?.length > 180 && (
              <HashLink
                smooth
                to="#full-description"
                className="ml-2 font-semibold text-blue-600 underline underline-offset-4"
              >
                View full description
              </HashLink>
            )}
          </p>

          {optionGroups.map((group) => {
            const isColorGroup = group.name.toLowerCase().includes('color')
            const selectedValue = selectedOptions.find(
              (option) =>
                option.option_name?.toLowerCase() === group.name.toLowerCase(),
            )?.option_value

            return (
              <fieldset key={group.name} className="mt-7">
                <legend className="text-sm font-semibold text-gray-900">
                  {group.name}
                  {selectedValue && (
                    <span className="font-normal text-gray-500">
                      {' '}
                      — {selectedValue}
                    </span>
                  )}
                </legend>
                <div
                  className={`mt-3 flex flex-wrap gap-2 ${
                    isColorGroup ? 'gap-3' : ''
                  }`}
                >
                  {group.values.map((value) => {
                    const isSelected =
                      selectedValue?.toLowerCase() === value.toLowerCase()
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => selectOption(group.name, value)}
                        aria-label={`Select ${group.name}: ${value}`}
                        aria-pressed={isSelected}
                        title={value}
                        className={
                          isColorGroup
                            ? `flex h-11 w-11 items-center justify-center rounded-full border-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                                isSelected
                                  ? 'border-blue-600'
                                  : 'border-transparent hover:border-gray-300'
                              }`
                            : `min-h-11 min-w-11 rounded-xl border px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                                isSelected
                                  ? 'border-gray-900 bg-gray-900 text-white'
                                  : 'border-gray-200 text-gray-700 hover:border-gray-900'
                              }`
                        }
                      >
                        {isColorGroup ? (
                          <span
                            className="h-7 w-7 rounded-full border border-black/10"
                            style={{ backgroundColor: getSwatchColor(value) }}
                          />
                        ) : (
                          value
                        )}
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            )
          })}

          <p
            className={`mt-6 text-sm font-semibold ${
              inStock ? 'text-green-700' : 'text-[#FF4433]'
            }`}
            role="status"
          >
            {inStock
              ? `${selectedVariant.stock_quantity} available`
              : selectedVariant
                ? 'Out of stock'
                : 'No in-stock variant is available'}
          </p>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!inStock}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {addedToCart ? (
                <>
                  <Check size={18} /> Added to bag
                </>
              ) : (
                <>
                  <ShoppingBag size={18} /> Add to bag
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowOrderModal(true)}
              disabled={!inStock}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-gray-200 px-5 text-sm font-bold text-gray-900 transition hover:border-blue-600 hover:text-blue-600 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <ShoppingCart size={18} /> Buy now
            </button>
          </div>

          <div className="mt-5 grid gap-3 border-t border-gray-100 pt-5 text-sm text-gray-500 sm:grid-cols-2">
            <div className="flex items-center gap-2">
              <Truck size={18} className="text-blue-600" />
              Cash on delivery
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-blue-600" />
              Secure guest checkout
            </div>
          </div>
        </div>
      </div>

      <OrderModal
        isOpenModal={showOrderModal}
        handleCloseModal={() => setShowOrderModal(false)}
        handlePlaceOrder={handlePlaceOrder}
        isPending={isPending}
      />
      {isPending && (
        <span className="sr-only">
          <LoaderCircle aria-hidden="true" />
          Order is processing
        </span>
      )}
    </section>
  )
}

export default ProductDisplay
