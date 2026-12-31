import { CheckCircle2, Copy, PackageCheck, Truck } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'

import { useGetTrackedOrder } from '../../hooks/useOrderQueries'
import { useGetSettings } from '../../hooks/useSettingsQueries'
import { formatCurrency } from '../../utils/formatCurrency'

const OrderSuccess = () => {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const orderData = location.state?.orderData
  const trackingToken = searchParams.get('token') || ''
  const trackedOrderQuery = useGetTrackedOrder(trackingToken, !orderData?.order)
  const { data: settings } = useGetSettings()
  const [copiedField, setCopiedField] = useState('')

  const order = orderData?.order || trackedOrderQuery.data?.order
  const items = orderData?.items || trackedOrderQuery.data?.items || []
  const token = order?.tracking_token || trackingToken
  const orderNumber = order?.order_number || order?.id || ''

  const copyField = async (field, value) => {
    if (!value || !navigator.clipboard) return

    try {
      await navigator.clipboard.writeText(value)
      setCopiedField(field)
      window.setTimeout(() => setCopiedField(''), 2000)
    } catch {
      setCopiedField('')
    }
  }

  if (!order && trackedOrderQuery.isPending && trackingToken) {
    return (
      <div className="min-h-[60vh] bg-gray-50/70 px-4 py-16">
        <p className="mx-auto max-w-2xl text-center text-sm text-gray-500" role="status">
          Loading your order details…
        </p>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-[60vh] bg-gray-50/70 px-4 py-12 sm:py-16">
        <section className="mx-auto max-w-xl rounded-2xl border border-gray-100 bg-white p-6 text-center shadow-sm sm:p-9">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <PackageCheck size={25} aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-gray-900">
            Order details unavailable
          </h1>
          <p className="mt-2 text-sm leading-6 text-gray-500" role={trackedOrderQuery.isError ? 'alert' : undefined}>
            {trackedOrderQuery.isError
              ? trackedOrderQuery.error?.apiMessage ||
                'We could not load this order. Check the tracking details and try again.'
              : 'This page needs an order confirmation or tracking token to show your order.'}
          </p>
          <Link
            to="/track"
            className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Track an order
          </Link>
        </section>
      </div>
    )
  }

  return (
    <div className="bg-gray-50/70 px-4 py-9 sm:py-14">
      <main className="mx-auto max-w-3xl">
        <section className="mb-6 rounded-2xl border border-green-100 bg-white px-5 py-8 text-center shadow-sm sm:px-9 sm:py-10">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-50 text-green-600">
            <CheckCircle2 size={34} strokeWidth={2.5} aria-hidden="true" />
          </span>
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-green-700">
            Order confirmed
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            Thank you for your order
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-gray-500">
            We’ve received your order. Pay the confirmed amount in cash when it
            arrives.
          </p>
        </section>

        <section className="mb-6 grid gap-3 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:grid-cols-2 sm:p-6">
          {[
            { field: 'order-number', label: 'Order number', value: orderNumber },
            { field: 'tracking-token', label: 'Tracking token', value: token },
          ].map(({ field, label, value }) => (
            <div
              key={field}
              className="min-w-0 rounded-xl border border-gray-100 bg-gray-50 p-4"
            >
              <p className="text-xs font-bold uppercase tracking-wide text-gray-500">
                {label}
              </p>
              <div className="mt-2 flex items-center justify-between gap-3">
                <p className="min-w-0 break-all font-mono text-sm font-semibold text-gray-900">
                  {value || 'Unavailable'}
                </p>
                <button
                  type="button"
                  onClick={() => copyField(field, value)}
                  disabled={!value}
                  className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold text-gray-700 transition hover:border-blue-600 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <Copy size={16} aria-hidden="true" />
                  {copiedField === field ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          ))}
        </section>

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-col gap-3 border-b border-gray-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">
                Order summary
              </p>
              <h2 className="mt-1 text-lg font-bold tracking-tight text-gray-900">
                Your items
              </h2>
            </div>
            <span className="inline-flex min-h-9 w-fit items-center gap-2 rounded-full bg-blue-50 px-3 text-xs font-semibold capitalize text-blue-700">
              <Truck size={15} aria-hidden="true" />
              {String(order.status || 'pending').replaceAll('_', ' ')}
            </span>
          </div>

          <ul className="divide-y divide-gray-100">
            {items.map((item, index) => (
              <li
                key={item.item_id || item.id || `${item.product_id || 'item'}-${index}`}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900">
                    {item.product_title_snapshot || item.product_name || 'Product'}
                  </p>
                  {item.variant_label_snapshot && (
                    <p className="mt-1 text-sm text-gray-500">
                      {item.variant_label_snapshot}
                    </p>
                  )}
                  {Array.isArray(item.variant_options) &&
                    item.variant_options.length > 0 && (
                      <p className="mt-1 text-sm text-gray-500">
                        {item.variant_options
                          .map(
                            (option) =>
                              `${option.option_name}: ${option.option_value}`,
                          )
                          .join(' · ')}
                      </p>
                    )}
                  <p className="mt-1 text-sm text-gray-500">
                    Qty: {item.quantity}
                  </p>
                </div>
                <div className="text-sm font-semibold text-gray-800 sm:text-right">
                  <p>{formatCurrency(item.price, settings)} each</p>
                  {item.subtotal !== undefined && (
                    <p className="mt-1 text-gray-500">
                      Item total: {formatCurrency(item.subtotal, settings)}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-2 space-y-3 border-t border-gray-100 pt-5 text-sm">
            {order.subtotal !== undefined && (
              <div className="flex justify-between gap-4 text-gray-600">
                <span>Items subtotal</span>
                <span>{formatCurrency(order.subtotal, settings)}</span>
              </div>
            )}
            {order.shipping_charge !== undefined && (
              <div className="flex justify-between gap-4 text-gray-600">
                <span>Delivery</span>
                <span>{formatCurrency(order.shipping_charge, settings)}</span>
              </div>
            )}
            <div className="flex justify-between gap-4 border-t border-gray-100 pt-4 text-base font-bold text-gray-900">
              <span>Due on delivery</span>
              <span>{formatCurrency(order.total, settings)}</span>
            </div>
            <p className="text-xs text-gray-500">
              Payment method: Cash on Delivery
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            {token && (
              <Link
                to={`/track?token=${encodeURIComponent(token)}`}
                className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                Track this order
              </Link>
            )}
            <Link
              to="/shop"
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-gray-200 bg-white px-5 text-sm font-semibold text-gray-700 transition hover:border-blue-600 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Continue shopping
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}

export default OrderSuccess
