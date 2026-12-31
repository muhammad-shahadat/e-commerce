import React, { useState } from 'react'
import { ArrowRight, Truck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { usePlaceOrder } from '../../../hooks/useOrderMutations'
import useCartStore from '../../../stores/useCartStore'
import OrderModal from '../OrderModal'
import { useGetSettings } from '../../../hooks/useSettingsQueries'
import { formatCurrency } from '../../../utils/formatCurrency'

const CartItemsTotal = () => {
  const navigate = useNavigate()
  const { getTotalCartAmount, cartItems, clearCart } = useCartStore()
  const totalAmount = getTotalCartAmount()
  const { data: settings } = useGetSettings()

  // UI States
  const [showCheckout, setShowCheckout] = useState(false)

  // --- React Query Mutation Hook ---
  const { mutate, isPending } = usePlaceOrder()

  // --- অর্ডার প্লেস করার হ্যান্ডেলার ---
  const handlePlaceOrder = async (formData) => {
    const orderPayload = {
      ...formData,
      items: cartItems.map((item) => ({
        product_id: item.id,
        product_variant_id: item.variantId || null,
        quantity: item.quantity,
      })),
    }

    // Mutation কল করা
    mutate(orderPayload, {
      onSuccess: (data) => {
        navigate('/order-success', { state: { orderData: data } })
        setShowCheckout(false) // সফল হলে মোডাল বন্ধ হবে
        clearCart()
      },
    })
  }

  return (
    <section className="w-full py-6">
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* --- Left: Cart Totals Card --- */}
        <div className="flex-1 w-full bg-white p-8 rounded-3xl border border-gray-100 shadow-sm flex flex-col gap-6">
          <h2 className="text-2xl font-extrabold text-gray-900 border-b border-gray-50 pb-4">
            Order Summary
          </h2>

          <div className="space-y-4">
            <div className="flex justify-between items-center text-gray-600">
              <p className="text-base font-medium">Subtotal</p>
              <p className="font-bold text-gray-900">
                {formatCurrency(totalAmount, settings)}
              </p>
            </div>
            <hr className="border-gray-50" />

            <div className="flex justify-between items-center text-gray-600">
              <p className="text-base font-medium">Shipping</p>
              <p className="text-right text-sm font-semibold text-gray-700">
                {settings ? 'Calculated at checkout' : 'Loading rates...'}
              </p>
            </div>
            <hr className="border-gray-100" />

            <div className="flex justify-between items-center pt-2">
              <h3 className="text-xl font-black text-gray-900">Subtotal</h3>
              <p className="text-2xl font-black text-blue-600">
                {formatCurrency(totalAmount, settings)}
              </p>
            </div>
          </div>

          <button
            disabled={totalAmount === 0}
            onClick={() => setShowCheckout(true)}
            className="w-full mt-4 py-5 bg-gray-900 text-white font-black text-lg rounded-2xl hover:bg-indigo-600 disabled:bg-gray-200 disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center gap-3 group cursor-pointer shadow-xl active:scale-95"
          >
            Proceed To Checkout
            <ArrowRight
              size={22}
              className="group-hover:translate-x-1 transition-transform"
            />
          </button>

          {settings && (
            <div className="bg-green-50 py-3 px-4 rounded-xl space-y-1">
              <p className="flex items-center gap-2 text-xs text-green-700 font-bold">
                <Truck size={14} />
                Inside Dhaka: {formatCurrency(settings.shipping_inside_dhaka, settings)}
              </p>
              <p className="text-xs text-green-700 font-bold">
                Outside Dhaka: {formatCurrency(settings.shipping_outside_dhaka, settings)}
              </p>
              {settings.free_shipping_threshold !== null && (
                <p className="text-xs text-green-700">
                  Free shipping from {formatCurrency(settings.free_shipping_threshold, settings)}
                </p>
              )}
            </div>
          )}
        </div>

        {/* --- Right: Payment Card --- */}
        <div className="w-full lg:max-w-md bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
          <div className="flex items-center gap-2 mb-4 text-gray-900">
            <Truck size={20} className="text-blue-600" />
            <p className="font-bold text-lg">Payment</p>
          </div>
          <p className="text-gray-500 text-sm mb-6 leading-relaxed">
            This store accepts Cash on Delivery only. The final shipping charge
            and total are confirmed by the server when the order is placed.
          </p>
          <div className="h-14 px-5 bg-blue-50 border border-blue-100 rounded-xl flex items-center gap-3 text-blue-700 font-bold">
            <Truck size={20} />
            Cash on Delivery
          </div>
        </div>
      </div>

      {/* --- GUEST CHECKOUT MODAL --- */}
      <OrderModal
        isOpenModal={showCheckout}
        handleCloseModal={() => setShowCheckout(false)}
        handlePlaceOrder={handlePlaceOrder}
        isPending={isPending}
      />
    </section>
  )
}

export default CartItemsTotal
