import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Image as ImageIcon,
  Package,
  Plus,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'

import ImageAttributeFields from '../../components/admin/addProduct/ImageAttributeFields'
import VariantOptionsEditor from '../../components/admin/addProduct/VariantOptionsEditor'
import useGetCategories from '../../hooks/useCategoryQueries'
import { useCreateProducts } from '../../hooks/useProductMutations'
import {
  getNextProductStep,
  getProductFormAction,
  hasMainProductImage,
} from '../../utils/productFormFlow'

const steps = [
  { title: 'Basic info', description: 'Product details and category' },
  { title: 'Variants & inventory', description: 'Attributes and stock' },
  { title: 'Images', description: 'Cover and gallery' },
]

const fieldClassName =
  'min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10'
const labelClassName = 'mb-1.5 block text-sm font-semibold text-gray-700'
const newVariant = () => ({ price_modifier: '0', quantity: '0', options: [] })
const isValidImageMetadata = (image) =>
  Boolean(image.option_name) === Boolean(image.option_value) &&
  image.sort_order !== '' &&
  Number.isInteger(Number(image.sort_order)) &&
  Number(image.sort_order) >= 0

const AddProduct = () => {
  const { data: categories = [], isLoading } = useGetCategories()
  const { mutate, isPending } = useCreateProducts()
  const navigate = useNavigate()
  const [activeStep, setActiveStep] = useState(0)
  const [hasVariants, setHasVariants] = useState(false)
  const [selectedChain, setSelectedChain] = useState([])
  const [product, setProduct] = useState({
    title: '',
    description: '',
    base_price: '',
    discount_percent: '0',
    category_id: '',
    single_quantity: '0',
    mainImage: null,
    subImages: [],
    variants: [],
  })

  const imagePreviews = useMemo(() => {
    const files = [
      ...(product.mainImage ? [product.mainImage.file] : []),
      ...product.subImages.map((image) => image.file),
    ]
    return new Map(files.map((file) => [file, URL.createObjectURL(file)]))
  }, [product.mainImage, product.subImages])

  useEffect(
    () => () => {
      imagePreviews.forEach((url) => URL.revokeObjectURL(url))
    },
    [imagePreviews],
  )

  const getSubCategories = (parentId) =>
    categories.filter((category) => category.parent_id === parentId)

  const handleChangeCategory = (index, value) => {
    const nextChain = value
      ? [...selectedChain.slice(0, index), value]
      : selectedChain.slice(0, index)
    setSelectedChain(nextChain)
    setProduct((current) => ({
      ...current,
      category_id: value || nextChain[nextChain.length - 1] || '',
    }))
  }

  const updateProduct = (field, value) => {
    setProduct((current) => ({ ...current, [field]: value }))
  }

  const updateVariant = (index, field, value) => {
    setProduct((current) => ({
      ...current,
      variants: current.variants.map((variant, variantIndex) =>
        variantIndex === index ? { ...variant, [field]: value } : variant,
      ),
    }))
  }

  const updateVariantOptions = (index, options) => {
    setProduct((current) => ({
      ...current,
      variants: current.variants.map((variant, variantIndex) =>
        variantIndex === index ? { ...variant, options } : variant,
      ),
    }))
  }

  const addSubImages = (event) => {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    if (product.subImages.length + files.length > 3) {
      toast.error('You can add up to 3 gallery images.')
      return
    }
    setProduct((current) => ({
      ...current,
      subImages: [
        ...current.subImages,
        ...files.map((file, index) => ({
          file,
          option_name: '',
          option_value: '',
          sort_order: current.subImages.length + index + 1,
        })),
      ],
    }))
  }

  const setImageMetadata = (imageKey, metadata) => {
    if (imageKey === 'main') {
      setProduct((current) => ({
        ...current,
        mainImage: current.mainImage
          ? { ...current.mainImage, ...metadata }
          : current.mainImage,
      }))
      return
    }
    setProduct((current) => ({
      ...current,
      subImages: current.subImages.map((image, index) =>
        index === imageKey ? { ...image, ...metadata } : image,
      ),
    }))
  }

  const metadataForUpload = (image) => ({
    option_name: image?.option_name || null,
    option_value: image?.option_value || null,
    sort_order: Number(image?.sort_order ?? 0),
  })

  const validateProduct = () => {
    if (!product.title.trim()) return 'Enter a product title.'
    if (!product.category_id) return 'Choose a category.'
    if (!hasMainProductImage(product.mainImage)) {
      return 'Upload a main product image.'
    }
    if (product.base_price === '' || !Number.isFinite(Number(product.base_price)) || Number(product.base_price) < 0) {
      return 'Enter a valid non-negative base price.'
    }
    const discount = Number(product.discount_percent)
    if (!Number.isFinite(discount) || discount < 0 || discount > 100) {
      return 'Discount must be between 0 and 100.'
    }
    const imageMetadata = [
      ...(product.mainImage ? [product.mainImage] : []),
      ...product.subImages,
    ]
    if (imageMetadata.some((image) => !isValidImageMetadata(image))) {
      return 'Image attributes must have both a name and value, and sort order must be a non-negative whole number.'
    }
    if (!hasVariants && imageMetadata.some((image) => image.option_name)) {
      return 'Enable variants before linking images to an attribute value.'
    }

    if (!hasVariants) {
      const quantity = Number(product.single_quantity)
      if (!Number.isInteger(quantity) || quantity < 0) {
        return 'Stock quantity must be a non-negative whole number.'
      }
      return ''
    }

    if (product.variants.length === 0) return 'Add at least one product variant.'
    const signatures = new Set()
    for (const [index, variant] of product.variants.entries()) {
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

  const handleSubmit = (event) => {
    event.preventDefault()
    if (getProductFormAction(activeStep, steps.length) === 'continue') {
      setActiveStep(getNextProductStep(activeStep, steps.length))
      return
    }

    const validationMessage = validateProduct()
    if (validationMessage) {
      toast.error(validationMessage)
      return
    }

    const formData = new FormData()
    formData.append('title', product.title.trim())
    formData.append('description', product.description)
    formData.append('base_price', product.base_price)
    formData.append('discount_percent', product.discount_percent)
    formData.append('category_id', product.category_id)
    formData.append(
      'variants',
      JSON.stringify(
        hasVariants
          ? product.variants.map((variant) => ({
              ...variant,
              price_modifier: Number(variant.price_modifier),
              quantity: Number(variant.quantity),
              options: variant.options.map((option) => ({
                option_name: option.option_name.trim(),
                option_value: option.option_value.trim(),
              })),
            }))
          : [],
      ),
    )
    formData.append(
      'total_quantity',
      hasVariants ? '0' : String(Number(product.single_quantity)),
    )

    if (product.mainImage) {
      formData.append('mainImage', product.mainImage.file)
      formData.append(
        'mainImageMetadata',
        JSON.stringify(metadataForUpload(product.mainImage)),
      )
    }
    product.subImages.forEach((image) => formData.append('subImages', image.file))
    formData.append(
      'subImagesMetadata',
      JSON.stringify(product.subImages.map(metadataForUpload)),
    )

    mutate(formData, {
      onSuccess: () => navigate('/admin/products'),
    })
  }

  const changeStep = (nextStep) =>
    setActiveStep(Math.min(steps.length - 1, Math.max(0, nextStep)))

  return (
    <main className="min-h-full bg-gray-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-blue-600">Product management</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              Add a product
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Add product details, configure inventory, and organize its images.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/admin/products')}
            className="inline-flex min-h-11 items-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 transition hover:border-blue-600 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:self-auto"
          >
            <ArrowLeft size={17} />
            Back to products
          </button>
        </header>

        <div className="mb-5 grid grid-cols-3 gap-2 sm:gap-3" aria-label="Product setup steps">
          {steps.map((step, index) => (
            <button
              key={step.title}
              type="button"
              onClick={() => changeStep(index)}
              aria-current={activeStep === index ? 'step' : undefined}
              className={`flex min-h-[72px] items-center gap-2 rounded-xl border p-3 text-left transition sm:gap-3 sm:p-4 ${
                activeStep === index
                  ? 'border-blue-600 bg-white shadow-sm'
                  : 'border-gray-100 bg-white text-gray-500 hover:border-gray-200'
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                  activeStep === index
                    ? 'bg-blue-600 text-white'
                    : index < activeStep
                      ? 'bg-blue-50 text-blue-700'
                      : 'bg-gray-100 text-gray-500'
                }`}
              >
                {index < activeStep ? <Check size={16} /> : index + 1}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-semibold text-gray-900 sm:text-sm">
                  {step.title}
                </span>
                <span className="hidden text-xs text-gray-500 sm:block">
                  {step.description}
                </span>
              </span>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit}>
          <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
            {activeStep === 0 && (
              <div className="space-y-6">
                <div className="flex items-start gap-3 border-b border-gray-100 pb-5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Tag size={20} />
                  </span>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">Basic information</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Start with the product name, pricing, and store category.
                    </p>
                  </div>
                </div>

                <div>
                  <label className={labelClassName} htmlFor="product-title">
                    Product title
                  </label>
                  <input
                    id="product-title"
                    name="title"
                    value={product.title}
                    onChange={(event) => updateProduct('title', event.target.value)}
                    maxLength={200}
                    required
                    className={fieldClassName}
                    placeholder="e.g. Everyday cotton tee"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClassName} htmlFor="base-price">
                      Base price
                    </label>
                    <input
                      id="base-price"
                      type="number"
                      name="base_price"
                      value={product.base_price}
                      onChange={(event) => updateProduct('base_price', event.target.value)}
                      min="0"
                      step="0.01"
                      required
                      className={fieldClassName}
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <label className={labelClassName} htmlFor="discount-percent">
                      Discount percentage
                    </label>
                    <input
                      id="discount-percent"
                      type="number"
                      name="discount_percent"
                      value={product.discount_percent}
                      onChange={(event) =>
                        updateProduct('discount_percent', event.target.value)
                      }
                      min="0"
                      max="100"
                      step="0.01"
                      className={fieldClassName}
                      placeholder="0"
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClassName} htmlFor="product-description">
                    Description
                  </label>
                  <textarea
                    id="product-description"
                    name="description"
                    value={product.description}
                    onChange={(event) =>
                      updateProduct('description', event.target.value)
                    }
                    rows={5}
                    className={`${fieldClassName} resize-y py-3`}
                    placeholder="Describe the product and its details."
                  />
                </div>

                <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-4">
                  <label className="mb-3 block text-sm font-semibold text-gray-800">
                    Product category
                  </label>
                  <div className="space-y-3">
                    <select
                      value={selectedChain[0] || ''}
                      onChange={(event) =>
                        handleChangeCategory(0, event.target.value)
                      }
                      disabled={isLoading}
                      className={fieldClassName}
                      aria-label="Main category"
                    >
                      <option value="">
                        {isLoading ? 'Loading categories…' : 'Choose a category'}
                      </option>
                      {getSubCategories(null).map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                    {selectedChain.map((id, index) => {
                      const children = getSubCategories(id)
                      if (children.length === 0) return null
                      return (
                        <select
                          key={index}
                          value={selectedChain[index + 1] || ''}
                          onChange={(event) =>
                            handleChangeCategory(index + 1, event.target.value)
                          }
                          className={fieldClassName}
                          aria-label={`Subcategory level ${index + 1}`}
                        >
                          <option value="">Choose a subcategory (optional)</option>
                          {children.map((category) => (
                            <option key={category.id} value={category.id}>
                              {category.name}
                            </option>
                          ))}
                        </select>
                      )
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeStep === 1 && (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <Package size={20} />
                    </span>
                    <div>
                      <h2 className="text-lg font-bold text-gray-900">
                        Variants & inventory
                      </h2>
                      <p className="mt-1 text-sm text-gray-500">
                        Use any attribute names your product needs.
                      </p>
                    </div>
                  </div>
                  <label className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-gray-200 px-3 text-sm font-semibold text-gray-700">
                    <input
                      type="checkbox"
                      checked={hasVariants}
                      onChange={(event) => {
                        const enabled = event.target.checked
                        setHasVariants(enabled)
                        if (enabled && product.variants.length === 0) {
                          updateProduct('variants', [newVariant()])
                        }
                      }}
                      className="h-4 w-4 accent-blue-600"
                    />
                    Use variants
                  </label>
                </div>

                {!hasVariants ? (
                  <div className="max-w-sm">
                    <label className={labelClassName} htmlFor="single-stock">
                      Available stock
                    </label>
                    <input
                      id="single-stock"
                      type="number"
                      min="0"
                      step="1"
                      value={product.single_quantity}
                      onChange={(event) =>
                        updateProduct('single_quantity', event.target.value)
                      }
                      className={fieldClassName}
                      placeholder="0"
                    />
                    <p className="mt-2 text-xs text-gray-500">
                      Enter a whole number. Inventory can be updated later.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {product.variants.map((variant, index) => (
                      <article
                        key={index}
                        className="rounded-xl border border-gray-200 bg-white p-4"
                      >
                        <div className="mb-4 flex items-center justify-between">
                          <div>
                            <h3 className="text-sm font-bold text-gray-900">
                              Variant {index + 1}
                            </h3>
                            <p className="mt-1 text-xs text-gray-500">
                              Add attribute/value pairs such as Color: Navy.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setProduct((current) => ({
                                ...current,
                                variants: current.variants.filter(
                                  (_, variantIndex) => variantIndex !== index,
                                ),
                              }))
                            }
                            aria-label={`Remove variant ${index + 1}`}
                            className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-400 transition hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>

                        <VariantOptionsEditor
                          idPrefix={`new-variant-${index}`}
                          options={variant.options}
                          onChange={(options) =>
                            updateVariantOptions(index, options)
                          }
                        />

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <div>
                            <label
                              className={labelClassName}
                              htmlFor={`variant-price-${index}`}
                            >
                              Price modifier
                            </label>
                            <input
                              id={`variant-price-${index}`}
                              type="number"
                              step="0.01"
                              value={variant.price_modifier}
                              onChange={(event) =>
                                updateVariant(
                                  index,
                                  'price_modifier',
                                  event.target.value,
                                )
                              }
                              className={fieldClassName}
                            />
                          </div>
                          <div>
                            <label
                              className={labelClassName}
                              htmlFor={`variant-stock-${index}`}
                            >
                              Available stock
                            </label>
                            <input
                              id={`variant-stock-${index}`}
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
                    <button
                      type="button"
                      onClick={() =>
                        setProduct((current) => ({
                          ...current,
                          variants: [...current.variants, newVariant()],
                        }))
                      }
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-4 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                    >
                      <Plus size={16} />
                      Add variant
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeStep === 2 && (
              <div className="space-y-6">
                <div className="flex items-start gap-3 border-b border-gray-100 pb-5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <ImageIcon size={20} />
                  </span>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">Product images</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Add a cover and up to three gallery images. Link images to an attribute value to switch them with variants.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-gray-200 p-4">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-gray-900">Main image</h3>
                      <p className="mt-1 text-xs text-gray-500">
                        The main image is always kept as the product cover.
                      </p>
                    </div>
                    <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-gray-200 px-3 text-sm font-semibold text-gray-700 transition hover:border-blue-600 hover:text-blue-600">
                      <Upload size={16} />
                      {product.mainImage ? 'Replace cover' : 'Choose cover'}
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(event) => {
                          const file = event.target.files?.[0]
                          if (file) {
                            setProduct((current) => ({
                              ...current,
                              mainImage: {
                                file,
                                option_name: '',
                                option_value: '',
                                sort_order: 0,
                              },
                            }))
                          }
                          event.target.value = ''
                        }}
                      />
                    </label>
                  </div>
                  {product.mainImage && (
                    <div className="grid gap-4 sm:grid-cols-[120px_1fr]">
                      <img
                        src={imagePreviews.get(product.mainImage.file)}
                        alt="Main product preview"
                        className="aspect-square w-full rounded-xl bg-gray-50 object-cover"
                      />
                      <div className="space-y-3">
                        <ImageAttributeFields
                          idPrefix="new-main-image"
                          variants={hasVariants ? product.variants : []}
                          optionName={product.mainImage.option_name}
                          optionValue={product.mainImage.option_value}
                          onChange={(metadata) =>
                            setImageMetadata('main', metadata)
                          }
                        />
                        <div className="max-w-[180px]">
                          <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                            Sort order
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={product.mainImage.sort_order}
                            onChange={(event) =>
                              setImageMetadata('main', {
                                sort_order: event.target.value,
                              })
                            }
                            className={fieldClassName}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-gray-200 p-4">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-gray-900">
                        Gallery images
                      </h3>
                      <p className="mt-1 text-xs text-gray-500">
                        {product.subImages.length} of 3 images selected
                      </p>
                    </div>
                    {product.subImages.length < 3 && (
                      <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700">
                        <Plus size={16} />
                        Add images
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="sr-only"
                          onChange={addSubImages}
                        />
                      </label>
                    )}
                  </div>
                  {product.subImages.length === 0 ? (
                    <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 text-center transition hover:border-blue-300 hover:bg-blue-50/30">
                      <Upload size={22} className="text-blue-600" />
                      <span className="mt-2 text-sm font-semibold text-gray-700">
                        Choose gallery images
                      </span>
                      <span className="mt-1 text-xs text-gray-500">
                        Up to 3 image files
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="sr-only"
                        onChange={addSubImages}
                      />
                    </label>
                  ) : (
                    <div className="space-y-4">
                      {product.subImages.map((image, index) => (
                        <article
                          key={`${image.file.name}-${index}`}
                          className="grid gap-4 rounded-xl border border-gray-100 bg-gray-50/60 p-3 sm:grid-cols-[96px_1fr_44px]"
                        >
                          <img
                            src={imagePreviews.get(image.file)}
                            alt={`Gallery image ${index + 1}`}
                            className="aspect-square w-full rounded-lg bg-white object-cover"
                          />
                          <div className="space-y-3">
                            <p className="truncate text-sm font-semibold text-gray-800">
                              {image.file.name}
                            </p>
                            <ImageAttributeFields
                              idPrefix={`new-gallery-image-${index}`}
                              variants={hasVariants ? product.variants : []}
                              optionName={image.option_name}
                              optionValue={image.option_value}
                              onChange={(metadata) =>
                                setImageMetadata(index, metadata)
                              }
                            />
                            <div className="max-w-[180px]">
                              <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                                Sort order
                              </label>
                              <input
                                type="number"
                                min="0"
                                step="1"
                                value={image.sort_order}
                                onChange={(event) =>
                                  setImageMetadata(index, {
                                    sort_order: event.target.value,
                                  })
                                }
                                className={fieldClassName}
                              />
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setProduct((current) => ({
                                ...current,
                                subImages: current.subImages.filter(
                                  (_, imageIndex) => imageIndex !== index,
                                ),
                              }))
                            }
                            aria-label={`Remove gallery image ${index + 1}`}
                            className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-400 transition hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:justify-self-end"
                          >
                            <Trash2 size={18} />
                          </button>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => changeStep(activeStep - 1)}
              disabled={activeStep === 0}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 text-sm font-semibold text-gray-700 transition hover:border-blue-600 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft size={17} />
              Previous
            </button>
            {getProductFormAction(activeStep, steps.length) === 'continue' ? (
              <button
                type="button"
                onClick={() =>
                  changeStep(getNextProductStep(activeStep, steps.length))
                }
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                Continue
                <ArrowRight size={17} />
              </button>
            ) : (
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-70"
              >
                {isPending ? 'Saving product…' : 'Save product'}
              </button>
            )}
          </div>
        </form>
      </div>
    </main>
  )
}

export default AddProduct
