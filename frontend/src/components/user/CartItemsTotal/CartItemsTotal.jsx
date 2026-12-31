import { useState } from 'react'
import { ArrowRight, Info, ShieldCheck, Truck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import LoadingButton from '../../../components/shared/LoadingButton'
import { usePlaceOrder } from '../../../hooks/useOrderMutations'
import { useGetSettings } from '../../../hooks/useSettingsQueries'
import useCartStore from '../../../stores/useCartStore'
import { formatCurrency } from '../../../utils/formatCurrency'
import OrderModal from '../OrderModal'

const CartItemsTotal = () => {
    const navigate = useNavigate()
    const { cartItems, clearCart } = useCartStore()
    const settingsQuery = useGetSettings()
    const settings = settingsQuery.data
    const itemSubtotal = cartItems.reduce(
        (total, item) =>
            total + Number(item.newPrice || 0) * Number(item.quantity || 0),
        0,
    )
    const seenVariantIds = new Set()
    const invalidItems = cartItems.filter((item) => {
        const duplicateVariant =
            !item.variantId || seenVariantIds.has(item.variantId)
        if (item.variantId) seenVariantIds.add(item.variantId)

        const hasKnownStock =
            item.stockQuantity !== undefined &&
            item.stockQuantity !== null &&
            Number.isSafeInteger(Number(item.stockQuantity)) &&
            Number(item.stockQuantity) >= 0

        return (
            duplicateVariant ||
            !hasKnownStock ||
            !Number.isSafeInteger(Number(item.quantity)) ||
            Number(item.quantity) <= 0 ||
            Number(item.quantity) > Number(item.stockQuantity)
        )
    })
    const [showCheckout, setShowCheckout] = useState(false)
    const { mutate, isPending } = usePlaceOrder()

    const handlePlaceOrder = (formData) => {
        mutate(
            {
                ...formData,
                payment_method: 'COD',
                items: cartItems.map((item) => ({
                    product_id: item.id,
                    product_variant_id: item.variantId,
                    quantity: item.quantity,
                })),
            },
            {
                onSuccess: (orderData) => {
                    clearCart()
                    setShowCheckout(false)
                    const token = orderData?.order?.tracking_token
                    const search = token
                        ? `?token=${encodeURIComponent(token)}`
                        : ''
                    navigate(`/order-success${search}`, {
                        state: { orderData },
                    })
                },
            },
        )
    }

    return (
        <>
            <aside className="space-y-4 lg:sticky lg:top-6">
                <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
                    <h2 className="text-lg font-bold tracking-tight text-gray-900">
                        Order summary
                    </h2>
                    <div className="mt-5 space-y-4 border-y border-gray-100 py-4">
                        <div className="flex items-center justify-between gap-4 text-sm">
                            <span className="text-gray-500">
                                Items subtotal{' '}
                                <span className="text-xs">(estimate)</span>
                            </span>
                            <span className="font-semibold text-gray-900">
                                {formatCurrency(itemSubtotal, settings)}
                            </span>
                        </div>
                        <div className="flex items-start justify-between gap-4 text-sm">
                            <span className="text-gray-500">Shipping</span>
                            <span className="text-right font-medium text-gray-700">
                                Confirmed at checkout
                            </span>
                        </div>
                    </div>

                    <div className="mt-4 flex gap-2 rounded-xl bg-blue-50 p-3 text-xs leading-5 text-blue-800">
                        <Info
                            size={16}
                            className="mt-0.5 shrink-0"
                            aria-hidden="true"
                        />
                        <p>
                            This is an item-price preview. The server confirms
                            available stock, shipping, and your final total when
                            you place the order.
                        </p>
                    </div>

                    {settingsQuery.isPending && (
                        <p className="mt-4 text-xs text-gray-500" role="status">
                            Loading current delivery rates…
                        </p>
                    )}
                    {settingsQuery.isError && (
                        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-red-50 p-3 text-xs text-red-700">
                            <span>
                                {settingsQuery.error?.apiMessage ||
                                    'Delivery rates could not be loaded.'}
                            </span>
                            <button
                                type="button"
                                onClick={() => settingsQuery.refetch()}
                                className="min-h-11 shrink-0 font-semibold underline underline-offset-2"
                            >
                                Retry
                            </button>
                        </div>
                    )}
                    {settings && (
                        <div className="mt-4 space-y-2 rounded-xl bg-gray-50 p-3 text-xs text-gray-600">
                            <p className="flex items-center gap-2 font-semibold text-gray-700">
                                <Truck
                                    size={15}
                                    className="text-blue-600"
                                    aria-hidden="true"
                                />
                                Delivery rates
                            </p>
                            <div className="flex justify-between gap-3">
                                <span>Inside Dhaka</span>
                                <span className="font-medium">
                                    {formatCurrency(
                                        settings.shipping_inside_dhaka,
                                        settings,
                                    )}
                                </span>
                            </div>
                            <div className="flex justify-between gap-3">
                                <span>Outside Dhaka</span>
                                <span className="font-medium">
                                    {formatCurrency(
                                        settings.shipping_outside_dhaka,
                                        settings,
                                    )}
                                </span>
                            </div>
                            {settings.free_shipping_threshold !== null && (
                                <p className="border-t border-gray-200 pt-2 text-gray-500">
                                    Free delivery from{' '}
                                    {formatCurrency(
                                        settings.free_shipping_threshold,
                                        settings,
                                    )}
                                    . Eligibility is confirmed by the server.
                                </p>
                            )}
                        </div>
                    )}

                    {invalidItems.length > 0 && (
                        <p
                            className="mt-4 text-sm font-medium text-red-600"
                            role="alert"
                        >
                            Refresh or remove invalid items before checkout. To
                            refresh stock, remove older items and add them again
                            from the product page.
                        </p>
                    )}
                    <LoadingButton
                        type="button"
                        disabled={invalidItems.length > 0}
                        onClick={() => setShowCheckout(true)}
                        className="mt-5 w-full bg-blue-600 text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:bg-gray-300"
                    >
                        Continue to checkout
                        <ArrowRight size={17} className="shrink-0" aria-hidden="true" />
                    </LoadingButton>
                    <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-gray-500">
                        <ShieldCheck
                            size={15}
                            className="text-green-600"
                            aria-hidden="true"
                        />
                        Guest checkout · no account needed
                    </p>
                </section>

                <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
                    <div className="flex items-center gap-2">
                        <Truck
                            size={18}
                            className="text-blue-600"
                            aria-hidden="true"
                        />
                        <h2 className="text-sm font-bold text-gray-900">
                            Payment
                        </h2>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-gray-500">
                        Pay in cash when your order arrives.
                    </p>
                    <div className="mt-4 flex min-h-11 items-center gap-3 rounded-xl border border-blue-100 bg-blue-50 px-4 text-sm font-semibold text-blue-700">
                        <span className="flex h-4 w-4 items-center justify-center rounded-full border-[5px] border-blue-600 bg-white" />
                        Cash on Delivery
                    </div>
                </section>
            </aside>

            <OrderModal
                isOpenModal={showCheckout}
                handleCloseModal={() => setShowCheckout(false)}
                handlePlaceOrder={handlePlaceOrder}
                isPending={isPending}
            />
        </>
    )
}

export default CartItemsTotal
