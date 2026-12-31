import { useEffect, useState } from 'react'
import { RotateCcw, Save, Settings as SettingsIcon } from 'lucide-react'
import toast from 'react-hot-toast'

import { getApiErrorMessage } from '../../api/api'
import LoadingButton from '../../components/shared/LoadingButton'
import { QueryError } from '../../components/shared/QueryState'
import { useGetSettings, useUpdateSettings } from '../../hooks/useSettingsQueries'

const emptySettings = {
  store_name: '',
  currency_code: '',
  currency_symbol: '',
  shipping_inside_dhaka: '',
  shipping_outside_dhaka: '',
  free_shipping_threshold: '',
  low_stock_threshold: '',
  contact_email: '',
  contact_phone: '',
}

const toFormValues = (settings) => ({
  store_name: settings?.store_name ?? '',
  currency_code: settings?.currency_code ?? '',
  currency_symbol: settings?.currency_symbol ?? '',
  shipping_inside_dhaka: settings?.shipping_inside_dhaka ?? '',
  shipping_outside_dhaka: settings?.shipping_outside_dhaka ?? '',
  free_shipping_threshold: settings?.free_shipping_threshold ?? '',
  low_stock_threshold: settings?.low_stock_threshold ?? '',
  contact_email: settings?.contact_email ?? '',
  contact_phone: settings?.contact_phone ?? '',
})

const numericFields = [
  {
    name: 'shipping_inside_dhaka',
    label: 'Shipping fee inside Dhaka',
    step: '0.01',
    required: true,
  },
  {
    name: 'shipping_outside_dhaka',
    label: 'Shipping fee outside Dhaka',
    step: '0.01',
    required: true,
  },
  {
    name: 'free_shipping_threshold',
    label: 'Free shipping threshold',
    step: '0.01',
    required: false,
    description: 'Leave blank to disable free shipping.',
  },
  {
    name: 'low_stock_threshold',
    label: 'Low-stock threshold',
    step: '1',
    required: true,
    description: 'Must be a whole number.',
  },
]

const inputClassName =
  'min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50'

const Settings = () => {
  const settingsQuery = useGetSettings()
  const updateSettings = useUpdateSettings()
  const [form, setForm] = useState(emptySettings)
  const [formError, setFormError] = useState('')
  const settings = settingsQuery.data

  useEffect(() => {
    if (settings) setForm(toFormValues(settings))
  }, [settings])

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setFormError('')
  }

  const handleReset = () => {
    setForm(toFormValues(settings))
    setFormError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError('')

    for (const name of ['store_name', 'currency_code', 'currency_symbol']) {
      if (!form[name].trim()) {
        setFormError('Store name, currency code, and currency symbol are required.')
        return
      }
    }

    const requiredNumericFields = [
      'shipping_inside_dhaka',
      'shipping_outside_dhaka',
      'low_stock_threshold',
    ]
    const allNumericFields = [
      ...requiredNumericFields,
      ...(form.free_shipping_threshold === '' ? [] : ['free_shipping_threshold']),
    ]

    if (requiredNumericFields.some((name) => form[name] === '')) {
      setFormError('Enter a value for each required numeric setting.')
      return
    }

    if (
      allNumericFields.some(
        (name) => !Number.isFinite(Number(form[name])) || Number(form[name]) < 0,
      )
    ) {
      setFormError('Numeric settings must be zero or greater.')
      return
    }

    if (!Number.isInteger(Number(form.low_stock_threshold))) {
      setFormError('The low-stock threshold must be a whole number.')
      return
    }

    const payload = {
      store_name: form.store_name.trim(),
      currency_code: form.currency_code.trim().toUpperCase(),
      currency_symbol: form.currency_symbol.trim(),
      shipping_inside_dhaka: Number(form.shipping_inside_dhaka),
      shipping_outside_dhaka: Number(form.shipping_outside_dhaka),
      free_shipping_threshold:
        form.free_shipping_threshold === ''
          ? null
          : Number(form.free_shipping_threshold),
      low_stock_threshold: Number(form.low_stock_threshold),
      contact_email: form.contact_email.trim() || null,
      contact_phone: form.contact_phone.trim() || null,
    }

    try {
      const savedSettings = await updateSettings.mutateAsync(payload)
      setForm(toFormValues(savedSettings))
      toast.success('Store settings saved.')
    } catch (error) {
      const message = getApiErrorMessage(error)
      setFormError(message)
      toast.error(message)
    }
  }

  if (settingsQuery.isPending) {
    return (
      <section className="mx-auto max-w-5xl space-y-6" aria-busy="true">
        <header>
          <p className="text-sm font-semibold text-blue-600">Store management</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            Settings
          </h1>
        </header>
        <div className="space-y-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-14 animate-pulse rounded-xl bg-gray-50" />
          ))}
          <span className="sr-only">Loading store settings</span>
        </div>
      </section>
    )
  }

  if (settingsQuery.isError) {
    return (
      <section className="mx-auto max-w-5xl space-y-6">
        <header>
          <p className="text-sm font-semibold text-blue-600">Store management</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            Settings
          </h1>
        </header>
        <QueryError
          message={getApiErrorMessage(settingsQuery.error)}
          onRetry={() => settingsQuery.refetch()}
        />
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="text-sm font-semibold text-blue-600">Store management</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
          Settings
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage the store details and defaults used across your storefront.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6"
      >
        <section aria-labelledby="store-details-heading" className="space-y-4">
          <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <SettingsIcon size={19} aria-hidden="true" />
            </span>
            <div>
              <h2 id="store-details-heading" className="font-bold text-gray-900">
                Store details
              </h2>
              <p className="text-sm text-gray-500">Identity and customer contact information.</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="store_name" className="mb-1.5 block text-sm font-semibold text-gray-700">
                Store name
              </label>
              <input
                id="store_name"
                name="store_name"
                type="text"
                required
                maxLength={120}
                value={form.store_name}
                onChange={handleChange}
                disabled={updateSettings.isPending}
                className={inputClassName}
              />
            </div>
            <div>
              <label htmlFor="currency_code" className="mb-1.5 block text-sm font-semibold text-gray-700">
                Currency code
              </label>
              <input
                id="currency_code"
                name="currency_code"
                type="text"
                required
                maxLength={10}
                value={form.currency_code}
                onChange={handleChange}
                disabled={updateSettings.isPending}
                placeholder="e.g. BDT"
                className={inputClassName}
              />
            </div>
            <div>
              <label htmlFor="currency_symbol" className="mb-1.5 block text-sm font-semibold text-gray-700">
                Currency symbol
              </label>
              <input
                id="currency_symbol"
                name="currency_symbol"
                type="text"
                required
                maxLength={10}
                value={form.currency_symbol}
                onChange={handleChange}
                disabled={updateSettings.isPending}
                placeholder="e.g. ৳"
                className={inputClassName}
              />
            </div>
            <div>
              <label htmlFor="contact_email" className="mb-1.5 block text-sm font-semibold text-gray-700">
                Contact email <span className="font-normal text-gray-500">(optional)</span>
              </label>
              <input
                id="contact_email"
                name="contact_email"
                type="email"
                maxLength={254}
                value={form.contact_email}
                onChange={handleChange}
                disabled={updateSettings.isPending}
                className={inputClassName}
              />
            </div>
            <div>
              <label htmlFor="contact_phone" className="mb-1.5 block text-sm font-semibold text-gray-700">
                Contact phone <span className="font-normal text-gray-500">(optional)</span>
              </label>
              <input
                id="contact_phone"
                name="contact_phone"
                type="tel"
                maxLength={20}
                value={form.contact_phone}
                onChange={handleChange}
                disabled={updateSettings.isPending}
                className={inputClassName}
              />
            </div>
          </div>
        </section>

        <section aria-labelledby="store-defaults-heading" className="space-y-4">
          <div className="border-b border-gray-100 pb-4">
            <h2 id="store-defaults-heading" className="font-bold text-gray-900">
              Store defaults
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              These values are shared with checkout and inventory alerts.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {numericFields.map(({ name, label, step, required, description }) => (
              <div key={name}>
                <label htmlFor={name} className="mb-1.5 block text-sm font-semibold text-gray-700">
                  {label}
                </label>
                <input
                  id={name}
                  name={name}
                  type="number"
                  min="0"
                  step={step}
                  required={required}
                  value={form[name]}
                  onChange={handleChange}
                  disabled={updateSettings.isPending}
                  className={inputClassName}
                />
                {description && <p className="mt-1 text-xs text-gray-500">{description}</p>}
              </div>
            ))}
          </div>
        </section>

        {formError && (
          <p className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700" role="alert">
            {formError}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
          <LoadingButton
            type="button"
            onClick={handleReset}
            disabled={updateSettings.isPending}
            className="border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
          >
            <span className="flex items-center gap-2">
              <RotateCcw size={17} aria-hidden="true" />
              Reset changes
            </span>
          </LoadingButton>
          <LoadingButton
            type="submit"
            isLoading={updateSettings.isPending}
            loadingText="Saving settings"
            className="bg-blue-600 text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <span className="flex items-center gap-2">
              <Save size={17} aria-hidden="true" />
              Save settings
            </span>
          </LoadingButton>
        </div>
      </form>
    </section>
  )
}

export default Settings
