import { useEffect, useMemo, useState } from 'react'
import { Image as ImageIcon, Plus, Save, Trash2, Upload } from 'lucide-react'
import toast from 'react-hot-toast'

import ImageAttributeFields from './addProduct/ImageAttributeFields'
import { useUpdateProductImages } from '../../hooks/useProductMutations'

const fieldClassName =
  'min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10'

const getMetadata = (image = {}) => ({
  option_name: image.option_name || '',
  option_value: image.option_value || '',
  sort_order: image.sort_order ?? 0,
})

const isValidMetadata = (metadata) => {
  const hasName = Boolean(metadata.option_name)
  const hasValue = Boolean(metadata.option_value)
  return (
    hasName === hasValue &&
    metadata.sort_order !== '' &&
    Number.isInteger(Number(metadata.sort_order)) &&
    Number(metadata.sort_order) >= 0
  )
}

const ProductImagesForm = ({
  productSlug,
  initialImages = [],
  variants = [],
}) => {
  const { mutate: updateImages, isPending } = useUpdateProductImages()
  const [mainImage, setMainImage] = useState(null)
  const [mainFile, setMainFile] = useState(null)
  const [mainMetadata, setMainMetadata] = useState(getMetadata())
  const [subImages, setSubImages] = useState([])
  const [deletedSubPublicIds, setDeletedSubPublicIds] = useState([])

  useEffect(() => {
    const cover = initialImages.find((image) => image.is_main)
    setMainImage(cover || null)
    setMainFile(null)
    setMainMetadata(getMetadata(cover))
    setSubImages(
      initialImages
        .filter((image) => !image.is_main)
        .map((image) => ({ ...image, ...getMetadata(image) })),
    )
    setDeletedSubPublicIds([])
  }, [initialImages])

  const previews = useMemo(() => {
    const files = [
      ...(mainFile ? [mainFile] : []),
      ...subImages.filter((image) => image.file).map((image) => image.file),
    ]
    return new Map(files.map((file) => [file, URL.createObjectURL(file)]))
  }, [mainFile, subImages])

  useEffect(
    () => () => previews.forEach((url) => URL.revokeObjectURL(url)),
    [previews],
  )

  const setSubImageMetadata = (index, metadata) => {
    setSubImages((current) =>
      current.map((image, imageIndex) =>
        imageIndex === index ? { ...image, ...metadata } : image,
      ),
    )
  }

  const addSubImages = (event) => {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    if (subImages.length + files.length > 3) {
      toast.error('You can keep up to 3 gallery images.')
      return
    }
    setSubImages((current) => [
      ...current,
      ...files.map((file, index) => ({
        file,
        option_name: '',
        option_value: '',
        sort_order: current.length + index + 1,
      })),
    ])
  }

  const removeSubImage = (index) => {
    const image = subImages[index]
    if (!image.file && image.public_id) {
      setDeletedSubPublicIds((current) => [...current, image.public_id])
    }
    setSubImages((current) =>
      current.filter((_, imageIndex) => imageIndex !== index),
    )
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const metadataToValidate = [mainMetadata, ...subImages]
    if (metadataToValidate.some((metadata) => !isValidMetadata(metadata))) {
      toast.error(
        'Each image attribute must have both a name and value, and sort order must be a non-negative whole number.',
      )
      return
    }

    const imageUpdates = []
    if (mainImage && !mainFile) {
      const current = getMetadata(mainImage)
      if (
        current.option_name !== mainMetadata.option_name ||
        current.option_value !== mainMetadata.option_value ||
        Number(current.sort_order) !== Number(mainMetadata.sort_order)
      ) {
        imageUpdates.push({ id: mainImage.id, ...mainMetadata })
      }
    }
    subImages.forEach((image) => {
      if (image.file) return
      const original = initialImages.find((item) => item.id === image.id)
      if (
        original &&
        (String(original.option_name || '') !== image.option_name ||
          String(original.option_value || '') !== image.option_value ||
          Number(original.sort_order ?? 0) !== Number(image.sort_order))
      ) {
        imageUpdates.push({
          id: image.id,
          option_name: image.option_name,
          option_value: image.option_value,
          sort_order: Number(image.sort_order),
        })
      }
    })

    const newSubImages = subImages.filter((image) => image.file)
    const hasChanges =
      Boolean(mainFile) ||
      newSubImages.length > 0 ||
      deletedSubPublicIds.length > 0 ||
      imageUpdates.length > 0
    if (!hasChanges) {
      toast('No image changes to save.')
      return
    }

    const formData = new FormData()
    if (mainFile) {
      formData.append('mainImage', mainFile)
      formData.append('mainImageMetadata', JSON.stringify(mainMetadata))
    }
    newSubImages.forEach((image) => formData.append('subImages', image.file))
    formData.append(
      'subImagesMetadata',
      JSON.stringify(
        newSubImages.map((image) => ({
          option_name: image.option_name || null,
          option_value: image.option_value || null,
          sort_order: Number(image.sort_order),
        })),
      ),
    )
    formData.append(
      'deletedSubPublicIds',
      JSON.stringify(deletedSubPublicIds),
    )
    formData.append('imageUpdates', JSON.stringify(imageUpdates))

    updateImages({ slug: productSlug, formData })
  }

  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-start gap-3 border-b border-gray-100 pb-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <ImageIcon size={20} />
        </span>
        <div>
          <h2 className="text-lg font-bold text-gray-900">Product images</h2>
          <p className="mt-1 text-sm text-gray-500">
            Set image order and link images to a dynamic attribute value.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <article className="rounded-xl border border-gray-200 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-gray-900">Main image</h3>
              <p className="mt-1 text-xs text-gray-500">
                Exactly one cover image stays designated as main.
              </p>
            </div>
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-gray-200 px-3 text-sm font-semibold text-gray-700 transition hover:border-blue-600 hover:text-blue-600">
              <Upload size={16} />
              {mainImage || mainFile ? 'Replace cover' : 'Choose cover'}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) setMainFile(file)
                  event.target.value = ''
                }}
              />
            </label>
          </div>
          {(mainFile || mainImage) && (
            <div className="grid gap-4 sm:grid-cols-[112px_1fr]">
              <img
                src={mainFile ? previews.get(mainFile) : mainImage.image_url}
                alt="Main product"
                className="aspect-square w-full rounded-xl bg-gray-50 object-cover"
              />
              <div className="space-y-3">
                <ImageAttributeFields
                  idPrefix="edit-main-image"
                  variants={variants}
                  optionName={mainMetadata.option_name}
                  optionValue={mainMetadata.option_value}
                  onChange={(metadata) =>
                    setMainMetadata((current) => ({ ...current, ...metadata }))
                  }
                />
                <div className="max-w-[180px]">
                  <label
                    htmlFor="main-image-sort-order"
                    className="mb-1.5 block text-xs font-semibold text-gray-600"
                  >
                    Sort order
                  </label>
                  <input
                    id="main-image-sort-order"
                    type="number"
                    min="0"
                    step="1"
                    value={mainMetadata.sort_order}
                    onChange={(event) =>
                      setMainMetadata((current) => ({
                        ...current,
                        sort_order: event.target.value,
                      }))
                    }
                    className={fieldClassName}
                  />
                </div>
              </div>
            </div>
          )}
        </article>

        <article className="rounded-xl border border-gray-200 p-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-gray-900">Gallery images</h3>
              <p className="mt-1 text-xs text-gray-500">
                {subImages.length} of 3 images
              </p>
            </div>
            {subImages.length < 3 && (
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

          {subImages.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-8 text-center text-sm text-gray-500">
              No gallery images yet.
            </p>
          ) : (
            <div className="space-y-3">
              {subImages.map((image, index) => (
                <article
                  key={image.id || `${image.file.name}-${index}`}
                  className="grid gap-3 rounded-xl border border-gray-100 bg-gray-50/60 p-3 sm:grid-cols-[88px_1fr_44px]"
                >
                  <img
                    src={image.file ? previews.get(image.file) : image.image_url}
                    alt={`Product gallery ${index + 1}`}
                    className="aspect-square w-full rounded-lg bg-white object-cover"
                  />
                  <div className="space-y-3">
                    <p className="truncate text-sm font-semibold text-gray-800">
                      {image.file?.name || `Gallery image ${index + 1}`}
                    </p>
                    <ImageAttributeFields
                      idPrefix={`edit-gallery-image-${index}`}
                      variants={variants}
                      optionName={image.option_name}
                      optionValue={image.option_value}
                      onChange={(metadata) =>
                        setSubImageMetadata(index, metadata)
                      }
                    />
                    <div className="max-w-[180px]">
                      <label
                        htmlFor={`gallery-sort-order-${index}`}
                        className="mb-1.5 block text-xs font-semibold text-gray-600"
                      >
                        Sort order
                      </label>
                      <input
                        id={`gallery-sort-order-${index}`}
                        type="number"
                        min="0"
                        step="1"
                        value={image.sort_order}
                        onChange={(event) =>
                          setSubImageMetadata(index, {
                            sort_order: event.target.value,
                          })
                        }
                        className={fieldClassName}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeSubImage(index)}
                    aria-label={`Remove gallery image ${index + 1}`}
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-400 transition hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:justify-self-end"
                  >
                    <Trash2 size={18} />
                  </button>
                </article>
              ))}
            </div>
          )}
        </article>

        <div className="flex justify-end border-t border-gray-100 pt-4">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-70 sm:w-auto"
          >
            <Save size={17} />
            {isPending ? 'Saving images…' : 'Save image changes'}
          </button>
        </div>
      </form>
    </section>
  )
}

export default ProductImagesForm
