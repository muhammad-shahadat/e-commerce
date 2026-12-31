import { useEffect, useState } from 'react'
import { ArrowRight, LoaderCircle, Truck, X } from 'lucide-react'

const initialFormData = {
  customer_name: '',
  customer_email: '',
  customer_phone: '',
  shipping_address_line1: '',
  shipping_address_line2: '',
  shipping_city: '',
  shipping_state: '',
  shipping_postal_code: '',
  shipping_country: 'Bangladesh',
  payment_method: 'COD',
}

const fieldClassName =
  'min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100'

const OrderModal = ({
  isOpenModal,
  handleCloseModal,
  handlePlaceOrder,
  isPending,
}) => {
  const [formData, setFormData] = useState(initialFormData)

  useEffect(() => {
    if (!isOpenModal) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isPending) handleCloseModal()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleCloseModal, isOpenModal, isPending])

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    handlePlaceOrder({ ...formData, payment_method: 'COD' })
  }

  if (!isOpenModal) return null

  return (
    <div
      className="fixed inset-0 z-[999] flex items-end justify-center bg-gray-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isPending) {
          handleCloseModal()
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-2xl"
      >
        <header className="flex items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">
              Guest checkout
            </p>
            <h2
              id="checkout-title"
              className="mt-1 text-xl font-bold tracking-tight text-gray-900 sm:text-2xl"
            >
              Delivery details
            </h2>
          </div>
          <button
            type="button"
            onClick={handleCloseModal}
            disabled={isPending}
            aria-label="Close checkout"
            className="flex h-11 w-11 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <form
          id="order-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6"
        >
          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold text-gray-900">
              Contact information
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5 text-xs font-medium text-gray-600">
                Full name
                <input
                  required
                  autoComplete="name"
                  name="customer_name"
                  value={formData.customer_name}
                  onChange={handleChange}
                  className={fieldClassName}
                  placeholder="Your name"
                />
              </label>
              <label className="space-y-1.5 text-xs font-medium text-gray-600">
                Email address
                <input
                  required
                  autoComplete="email"
                  name="customer_email"
                  type="email"
                  value={formData.customer_email}
                  onChange={handleChange}
                  className={fieldClassName}
                  placeholder="you@example.com"
                />
              </label>
              <label className="space-y-1.5 text-xs font-medium text-gray-600 sm:col-span-2">
                Phone number
                <input
                  required
                  autoComplete="tel"
                  name="customer_phone"
                  type="tel"
                  value={formData.customer_phone}
                  onChange={handleChange}
                  className={fieldClassName}
                  placeholder="01XXXXXXXXX"
                />
              </label>
            </div>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold text-gray-900">
              Shipping address
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5 text-xs font-medium text-gray-600 sm:col-span-2">
                Address line 1
                <input
                  required
                  autoComplete="address-line1"
                  name="shipping_address_line1"
                  value={formData.shipping_address_line1}
                  onChange={handleChange}
                  className={fieldClassName}
                  placeholder="House, road, area"
                />
              </label>
              <label className="space-y-1.5 text-xs font-medium text-gray-600 sm:col-span-2">
                Address line 2 <span className="font-normal">(optional)</span>
                <input
                  autoComplete="address-line2"
                  name="shipping_address_line2"
                  value={formData.shipping_address_line2}
                  onChange={handleChange}
                  className={fieldClassName}
                  placeholder="Apartment, suite, landmark"
                />
              </label>
              <label className="space-y-1.5 text-xs font-medium text-gray-600">
                City
                <input
                  required
                  autoComplete="address-level2"
                  name="shipping_city"
                  value={formData.shipping_city}
                  onChange={handleChange}
                  className={fieldClassName}
                  placeholder="City"
                />
              </label>
              <label className="space-y-1.5 text-xs font-medium text-gray-600">
                State / district <span className="font-normal">(optional)</span>
                <input
                  autoComplete="address-level1"
                  name="shipping_state"
                  value={formData.shipping_state}
                  onChange={handleChange}
                  className={fieldClassName}
                  placeholder="District"
                />
              </label>
              <label className="space-y-1.5 text-xs font-medium text-gray-600">
                Postal code <span className="font-normal">(optional)</span>
                <input
                  autoComplete="postal-code"
                  name="shipping_postal_code"
                  value={formData.shipping_postal_code}
                  onChange={handleChange}
                  className={fieldClassName}
                  placeholder="Postal code"
                />
              </label>
              <label className="space-y-1.5 text-xs font-medium text-gray-600">
                Country
                <input
                  required
                  autoComplete="country-name"
                  name="shipping_country"
                  value={formData.shipping_country}
                  onChange={handleChange}
                  className={fieldClassName}
                />
              </label>
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-gray-900">
              Payment method
            </legend>
            <div className="mt-3 flex min-h-12 items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 text-sm font-semibold text-blue-700">
              <Truck size={19} aria-hidden="true" />
              Cash on Delivery
              <span className="ml-auto text-xs font-medium text-blue-600">
                Only option
              </span>
            </div>
          </fieldset>
        </form>

        <footer className="border-t border-gray-100 bg-white px-5 py-4 sm:px-7">
          <p className="mb-3 text-xs leading-5 text-gray-500">
            Your order total and delivery charge are calculated and confirmed by
            the server after submission.
          </p>
          <button
            type="submit"
            form="order-form"
            disabled={isPending}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            {isPending ? (
              <>
                <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
                Placing order…
              </>
            ) : (
              <>
                Place order · Cash on Delivery
                <ArrowRight size={17} aria-hidden="true" />
              </>
            )}
          </button>
        </footer>
      </section>
    </div>
  )
}

export default OrderModal
