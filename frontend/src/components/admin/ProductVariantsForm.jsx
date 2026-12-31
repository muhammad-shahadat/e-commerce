import { useEffect, useState } from 'react'
import { AlertCircle, Package, Plus, Save, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'

import VariantOptionsEditor from './addProduct/VariantOptionsEditor'
import { useSyncProductVariants } from '../../hooks/useProductMutations'

const fieldClassName =
  'min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10'

const isSimpleProduct = (variants = []) =>
  variants.length === 1 &&
  (!variants[0].options || variants[0].options.length === 0)

const formatVariants = (variants = []) =>
  variants.map((variant) => ({
    product_variant_id: variant.product_variant_id || null,
    price_modifier: Number(variant.price_modifier) || 0,
    quantity: Number(variant.stock_quantity ?? variant.quantity ?? 0),
    options: (variant.options || []).map((option) => ({
      option_name: String(option.option_name || '').trim(),
      option_value: String(option.option_value || '').trim(),
    })),
  }))

const ProductVariantsForm = ({ productSlug, initialVariants = [] }) => {
  const { mutate: syncVariants, isPending } = useSyncProductVariants()
  const [variants, setVariants] = useState([])
  const [totalQuantity, setTotalQuantity] = useState('')

  useEffect(() => {
    if (isSimpleProduct(initialVariants)) {
      setVariants([])
      setTotalQuantity(initialVariants[0].stock_quantity ?? 0)
      return
    }
    setVariants(formatVariants(initialVariants))
    setTotalQuantity('')
  }, [initialVariants])

  const addVariant = () =>
    setVariants((current) => [
      ...current,
      {
        product_variant_id: null,
        price_modifier: 0,
        quantity: 0,
        options: [],
      },
    ])

  const updateVariant = (index, field, value) =>
    setVariants((current) =>
      current.map((variant, variantIndex) =>
        variantIndex === index ? { ...variant, [field]: value } : variant,
      ),
    )

  const updateOptions = (index, options) =>
    setVariants((current) =>
      current.map((variant, variantIndex) =>
        variantIndex === index ? { ...variant, options } : variant,
      ),
    )

  const validateVariants = () => {
    if (variants.length === 0) {
      const quantity = Number(totalQuantity)
      return totalQuantity !== '' && Number.isInteger(quantity) && quantity >= 0
        ? ''
        : 'Inventory quantity must be a non-negative whole number.'
    }

    const signatures = new Set()
    for (const [index, variant] of variants.entries()) {
      if (!Number.isFinite(Number(variant.price_modifier))) {
        return `Enter a valid price modifier for variant ${index + 1}.`
      }
      if (
        variant.quantity === '' ||
        !Number.isInteger(Number(variant.quantity)) ||
        Number(variant.quantity) < 0
      ) {
        return `Stock for variant ${index + 1} must be a non-negative whole number.`
      }
      if (variant.options.length === 0) {
        return `Add at least one attribute to variant ${index + 1}.`
      }
      const names = new Set()
      for (const option of variant.options) {
        const name = option.option_name.trim()
        const value = option.option_value.trim()
        if (!name || !value) {
          return `Complete every attribute name and value in variant ${index + 1}.`
        }
        if (names.has(name.toLocaleLowerCase())) {
          return `Variant ${index + 1} has a duplicate attribute name: ${name}.`
        }
        names.add(name.toLocaleLowerCase())
      }
      const signature = variant.options
        .map(
          (option) =>
            `${option.option_name.trim().toLocaleLowerCase()}=${option.option_value.trim().toLocaleLowerCase()}`,
        )
        .sort()
        .join('|')
      if (signatures.has(signature)) {
        return `Variant ${index + 1} duplicates another variant's attribute values.`
      }
      signatures.add(signature)
    }
    return ''
  }

  const hasChanges = () => {
    const originalIsSimple = isSimpleProduct(initialVariants)
    if (originalIsSimple && variants.length === 0) {
      return Number(initialVariants[0].stock_quantity ?? 0) !== Number(totalQuantity)
    }
    if (originalIsSimple !== (variants.length === 0)) return true

    return (
      JSON.stringify(formatVariants(initialVariants)) !==
      JSON.stringify(formatVariants(variants))
    )
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const validationMessage = validateVariants()
    if (validationMessage) {
      toast.error(validationMessage)
      return
    }
    if (!hasChanges()) {
      toast('No changes to save.')
      return
    }

    syncVariants({
      slug: productSlug,
      variants: formatVariants(variants).map((variant) => ({
        ...variant,
        quantity: Number(variant.quantity),
      })),
      total_quantity: variants.length === 0 ? Number(totalQuantity) : null,
    })
  }

  const simpleProduct =
    variants.length === 0 &&
    (initialVariants.length === 0 || isSimpleProduct(initialVariants))

  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex flex-col gap-3 border-b border-gray-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Package size={20} />
          </span>
          <div>
            <h2 className="text-lg font-bold text-gray-900">Variants & inventory</h2>
            <p className="mt-1 text-sm text-gray-500">
              {variants.length === 0
                ? 'Manage stock for this product or add attribute-based variants.'
                : `${variants.length} variant${variants.length === 1 ? '' : 's'} configured`}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={addVariant}
          className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border border-blue-100 bg-blue-50 px-4 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:self-auto"
        >
          <Plus size={16} />
          Add variant
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {variants.length === 0 &&
          (simpleProduct ? (
            <div className="max-w-sm">
              <label
                htmlFor="edit-simple-stock"
                className="mb-1.5 block text-sm font-semibold text-gray-700"
              >
                Available stock
              </label>
              <input
                id="edit-simple-stock"
                type="number"
                min="0"
                step="1"
                value={totalQuantity}
                onChange={(event) => setTotalQuantity(event.target.value)}
                className={fieldClassName}
              />
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-xl border border-amber-100 bg-amber-50/60 p-4 text-sm text-amber-900">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">Switch to a single-stock product</p>
                <p className="mt-1 text-amber-800">
                  Enter the total stock before saving. Existing variants will be removed.
                </p>
                <label
                  htmlFor="edit-converted-stock"
                  className="mb-1.5 mt-3 block text-xs font-semibold text-amber-900"
                >
                  Total available stock
                </label>
                <input
                  id="edit-converted-stock"
                  type="number"
                  min="0"
                  step="1"
                  value={totalQuantity}
                  onChange={(event) => setTotalQuantity(event.target.value)}
                  className={fieldClassName}
                />
              </div>
            </div>
          ))}

        {variants.map((variant, index) => (
          <article
            key={variant.product_variant_id || `new-${index}`}
            className="rounded-xl border border-gray-200 p-4"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  Variant {index + 1}
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  Add one or more attribute and value pairs.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setVariants((current) =>
                    current.filter((_, variantIndex) => variantIndex !== index),
                  )
                }
                aria-label={`Remove variant ${index + 1}`}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-400 transition hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <Trash2 size={18} />
              </button>
            </div>
            <VariantOptionsEditor
              idPrefix={`edit-${variant.product_variant_id || index}`}
              options={variant.options}
              onChange={(options) => updateOptions(index, options)}
            />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`edit-price-${index}`}
                  className="mb-1.5 block text-sm font-semibold text-gray-700"
                >
                  Price modifier
                </label>
                <input
                  id={`edit-price-${index}`}
                  type="number"
                  step="0.01"
                  value={variant.price_modifier}
                  onChange={(event) =>
                    updateVariant(index, 'price_modifier', event.target.value)
                  }
                  className={fieldClassName}
                />
              </div>
              <div>
                <label
                  htmlFor={`edit-stock-${index}`}
                  className="mb-1.5 block text-sm font-semibold text-gray-700"
                >
                  Available stock
                </label>
                <input
                  id={`edit-stock-${index}`}
                  type="number"
                  min="0"
                  step="1"
                  value={variant.quantity}
                  onChange={(event) =>
                    updateVariant(index, 'quantity', event.target.value)
                  }
                  className={fieldClassName}
                />
              </div>
            </div>
          </article>
        ))}

        <div className="flex justify-end border-t border-gray-100 pt-4">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-70 sm:w-auto"
          >
            <Save size={17} />
            {isPending ? 'Saving variants…' : 'Save variants & stock'}
          </button>
        </div>
      </form>
    </section>
  )
}

export default ProductVariantsForm
