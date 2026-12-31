import { ArrowRight, PackageSearch, Search, Truck } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { useGetTrackedOrder, useTrackOrder } from '../../hooks/useOrderQueries'
import { useGetSettings } from '../../hooks/useSettingsQueries'
import { formatCurrency } from '../../utils/formatCurrency'
import { isOrderTrackingLoading } from '../../utils/isOrderTrackingLoading'

const fieldClassName =
  'min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100'

const OrderTracking = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const [initialToken] = useState(() => searchParams.get('token') || '')
  const [trackingToken, setTrackingToken] = useState(initialToken)
  const [orderNumber, setOrderNumber] = useState('')
  const [phone, setPhone] = useState('')
  const [formError, setFormError] = useState('')
  const tokenQuery = useGetTrackedOrder(initialToken)
  const trackMutation = useTrackOrder()
  const { data: settings } = useGetSettings()
  const trackedData = trackMutation.data || tokenQuery.data
  const order = trackedData?.order
  const items = trackedData?.items || []
  const queryError = initialToken ? tokenQuery.error : null
  const error =
    trackMutation.error || (trackMutation.data ? null : queryError)
  const errorMessage =
    error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT'
      ? 'This lookup timed out. Please check your connection and try again.'
      : error?.apiMessage ||
        'We could not find that order. Check the details and try again.'

  const handleSubmit = (event) => {
    event.preventDefault()
    setFormError('')

    const token = trackingToken.trim()
    const number = orderNumber.trim()
    const customerPhone = phone.trim()

    if (!token && (!number || !customerPhone)) {
      setFormError('Enter a tracking token, or enter both your order number and phone number.')
      return
    }

    if (token) {
      setSearchParams({ token })
    } else {
      setSearchParams({})
    }

    trackMutation.mutate(
      token
        ? { trackingToken: token }
        : { orderNumber: number, phone: customerPhone },
    )
  }

  const isLoading = isOrderTrackingLoading(trackMutation, tokenQuery)

  return (
    <div className="min-h-[65vh] bg-gray-50/70 px-4 py-9 sm:py-14">
      <main className="mx-auto max-w-3xl">
        <header className="mb-7 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <PackageSearch size={26} aria-hidden="true" />
          </span>
          <p className="mt-4 text-xs font-bold uppercase tracking-[0.16em] text-blue-600">
            Order updates
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            Track your order
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-gray-500">
            Use your tracking token, or look up your order with its number and
            checkout phone number.
          </p>
        </header>

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
          <form onSubmit={handleSubmit} noValidate>
            <label
              htmlFor="tracking-token"
              className="block text-sm font-semibold text-gray-800"
            >
              Tracking token
            </label>
            <input
              id="tracking-token"
              name="trackingToken"
              value={trackingToken}
              onChange={(event) => setTrackingToken(event.target.value)}
              className={`${fieldClassName} mt-2`}
              placeholder="Paste your tracking token"
              autoComplete="off"
            />

            <div className="my-5 flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-gray-400">
              <span className="h-px flex-1 bg-gray-100" />
              Or use order details
              <span className="h-px flex-1 bg-gray-100" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-2 text-sm font-semibold text-gray-800">
                Order number
                <input
                  name="orderNumber"
                  value={orderNumber}
                  onChange={(event) => setOrderNumber(event.target.value)}
                  className={fieldClassName}
                  placeholder="ORD-..."
                  autoComplete="off"
                />
              </label>
              <label className="block space-y-2 text-sm font-semibold text-gray-800">
                Phone number used at checkout
                <input
                  name="phone"
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  className={fieldClassName}
                  placeholder="Your checkout phone"
                  autoComplete="tel"
                />
              </label>
            </div>

            {(formError || error) && (
              <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                {formError || errorMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {isLoading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Finding your order…
                </>
              ) : (
                <>
                  <Search size={17} aria-hidden="true" />
                  Find order
                  <ArrowRight size={17} aria-hidden="true" />
                </>
              )}
            </button>
          </form>
        </section>

        {order && (
          <section
            aria-live="polite"
            className="mt-6 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7"
          >
            <div className="flex flex-col gap-3 border-b border-gray-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">
                  Order #{order.order_number}
                </p>
                <h2 className="mt-1 text-xl font-bold capitalize tracking-tight text-gray-900">
                  {String(order.status || 'pending').replaceAll('_', ' ')}
                </h2>
              </div>
              <span className="inline-flex min-h-9 w-fit items-center gap-2 rounded-full bg-blue-50 px-3 text-xs font-semibold text-blue-700">
                <Truck size={15} aria-hidden="true" />
                Cash on Delivery
              </span>
            </div>

            <dl className="grid gap-4 border-b border-gray-100 py-5 text-sm sm:grid-cols-2">
              {order.shipping_city && (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-gray-400">
                    Delivery city
                  </dt>
                  <dd className="mt-1 font-medium text-gray-800">
                    {order.shipping_city}
                  </dd>
                </div>
              )}
              {order.courier_name && (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-gray-400">
                    Courier
                  </dt>
                  <dd className="mt-1 font-medium text-gray-800">
                    {order.courier_name}
                  </dd>
                </div>
              )}
              {order.courier_tracking_id && (
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium uppercase tracking-wide text-gray-400">
                    Courier tracking ID
                  </dt>
                  <dd className="mt-1 break-all font-medium text-gray-800">
                    {order.courier_tracking_id}
                  </dd>
                </div>
              )}
            </dl>

            <div className="py-4">
              <h3 className="text-sm font-bold text-gray-900">Items in this order</h3>
              <ul className="mt-2 divide-y divide-gray-100">
                {items.map((item, index) => (
                  <li
                    key={`${item.sku_snapshot || item.product_title_snapshot || 'item'}-${index}`}
                    className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold text-gray-800">
                        {item.product_title_snapshot || 'Product'}
                      </p>
                      {item.variant_label_snapshot && (
                        <p className="mt-1 text-xs text-gray-500">
                          {item.variant_label_snapshot}
                        </p>
                      )}
                      {item.sku_snapshot && (
                        <p className="mt-1 text-xs text-gray-400">
                          SKU: {item.sku_snapshot}
                        </p>
                      )}
                    </div>
                    <p className="text-sm text-gray-600">
                      {item.quantity} × {formatCurrency(item.price, settings)}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex justify-between gap-4 border-t border-gray-100 pt-4 text-base font-bold text-gray-900">
              <span>Due on delivery</span>
              <span>{formatCurrency(order.total, settings)}</span>
            </div>
            <p className="mt-2 text-xs leading-5 text-gray-500">
              Your order total is confirmed by the store. Payment is due in cash
              when delivered.
            </p>
          </section>
        )}

        <p className="mt-6 text-center text-sm text-gray-500">
          Need to browse?{' '}
          <Link to="/shop" className="font-semibold text-blue-600 hover:text-blue-700">
            Continue shopping
          </Link>
        </p>
      </main>
    </div>
  )
}

export default OrderTracking
