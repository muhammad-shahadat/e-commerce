import React, { useState, useCallback } from 'react'
import { Loader2 } from 'lucide-react'

import useGetCategories from '../../hooks/useCategoryQueries'
import { useCreateProducts } from '../../hooks/useProductMutations'

import ProductInfoForm from './ProductInfoForm'
import InventoryVariantsSection from './InventoryVariantsSection'
import MediaGallery from './MediaGallery'
import CategorySelector from './CategorySelector'
import { useNavigate } from 'react-router-dom'

const AddProduct = () => {
    const { data: categories = [], isLoading } = useGetCategories()
    const [hasVariants, setHasVariants] = useState(false)
    const { mutate, isPending } = useCreateProducts()
    const [selectedChain, setSelectedChain] = useState([]) //ei selectedChain ta category_id gulare array er modde store kore.
    const navigate = useNavigate()

    // Product Main State
    const [product, setProduct] = useState({
        title: '',
        description: '',
        base_price: '',
        discount_percent: 0,
        category_id: '',
        single_quantity: 0, //when doesn't variants
        mainImage: null,
        subImages: [],
        variants: [],
    })

    // 1. Text Inputs Handler
    {
        /** ekhane name r value ta muloto input field theke product object er jonne property name or  (key) value pair hisebe kaj kortase. jekhane name variable ta key store kore r value variable ta input theke oi key er value ta store kore.*/
    }
    const handleChange = useCallback((e) => {
        const { name, value } = e.target
        setProduct((prev) => ({ ...prev, [name]: value }))
    }, [])

    // 2. Main Image Upload Handler
    const handleMainImage = useCallback((e) => {
        const file = e.target.files[0]
        if (file) {
            setProduct((prev) => ({ ...prev, mainImage: file }))
        }
    }, [])

    // 3. Sub Images Upload Handler
    // Array.from(), Convert e.target.files (which is a FileList, not a real array) into a true array
    // so we can easily use array operations like spread, map, etc.
    const handleSubImages = useCallback((e) => {
        const files = Array.from(e.target.files)
        if (files.length > 0) {
            setProduct((prev) => ({
                ...prev,
                subImages: [...prev.subImages, ...files],
            }))
        }
    }, [])

    // 4. Remove Sub Image
    const handleRemoveSubImage = useCallback((index) => {
        setProduct((prev) => ({
            ...prev,
            subImages: prev.subImages.filter((_, idx) => idx !== index),
        }))
    }, [])

    // 5. Category Chain Handler
    const handleChangeCategory = useCallback((levelIndex, selectedId) => {
        setSelectedChain((prevChain) => {
            const nextChain = prevChain.slice(0, levelIndex)
            if (selectedId) {
                nextChain[levelIndex] = selectedId
            }

            const lastSelectedId = selectedId
                ? selectedId
                : nextChain.length > 0
                  ? nextChain[nextChain.length - 1]
                  : ''

            setProduct((prevProduct) => ({
                ...prevProduct,
                category_id: lastSelectedId,
            }))

            return nextChain
        })
    }, [])

    // 6. Variant Handlers
    const addVariant = useCallback(() => {
        setProduct((prev) => ({
            ...prev,
            variants: [
                ...prev.variants,
                {
                    price_modifier: 0,
                    quantity: 0,
                    options: [{ option_name: 'Color', option_value: '' }],
                },
            ],
        }))
    }, [])

    const removeVariant = useCallback((vIndex) => {
        setProduct((prev) => ({
            ...prev,
            variants: prev.variants.filter((_, idx) => idx !== vIndex),
        }))
    }, [])

    const updateVariantOption = useCallback((vIndex, optionName, value) => {
        setProduct((prev) => {
            const updatedVariants = [...prev.variants]
            const targetVariant = { ...updatedVariants[vIndex] }
            const options = [...targetVariant.options]

            const optIdx = options.findIndex(
                (o) => o.option_name === optionName,
            )
            if (optIdx > -1) {
                options[optIdx] = { ...options[optIdx], option_value: value }
            } else {
                options.push({ option_name: optionName, option_value: value })
            }

            targetVariant.options = options
            updatedVariants[vIndex] = targetVariant
            return { ...prev, variants: updatedVariants }
        })
    }, [])

    const handleVariantFieldChange = useCallback((vIndex, field, value) => {
        setProduct((prev) => {
            const updatedVariants = [...prev.variants]
            updatedVariants[vIndex] = {
                ...updatedVariants[vIndex],
                [field]: value,
            }
            return { ...prev, variants: updatedVariants }
        })
    }, [])

    // Final upload handler
    const handleSubmit = async () => {
        const formData = new FormData()

        // General data append
        formData.append('title', product.title)
        formData.append('description', product.description)
        formData.append('base_price', product.base_price)
        formData.append('discount_percent', product.discount_percent)
        formData.append('category_id', product.category_id)

        // sending data according to variants logic
        if (hasVariants) {
            formData.append('variants', JSON.stringify(product.variants))
            formData.append('total_quantity', 0) // if variants exist
        } else {
            formData.append('variants', JSON.stringify([]))
            formData.append('total_quantity', product.single_quantity)
        }

        // image append
        if (product.mainImage) {
            formData.append('mainImage', product.mainImage)
        }

        if (product.subImages.length > 0) {
            product.subImages.forEach((file) =>
                formData.append('subImages', file),
            )
        }

        mutate(formData, {
            onSuccess: () => {
                setProduct({
                    title: '',
                    description: '',
                    base_price: '',
                    discount_percent: 0,
                    category_id: '',
                    single_quantity: 0,
                    mainImage: null,
                    subImages: [],
                    variants: [],
                })

                setSelectedChain([])
                setHasVariants(false)
                //navigate("/dashboard/product") -> later add it
            },
        })
    }

    return (
        <div className="p-4 md:p-8 max-w-7xl mx-auto bg-gray-50 min-h-screen font-sans">
            <header className="mb-8 flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">
                        Publish Product
                    </h1>
                    <p className="text-gray-500 text-sm">
                        Optimized with React.memo & useCallback
                    </p>
                </div>
                <button
                    onClick={handleSubmit}
                    disabled={isPending}
                    className="bg-blue-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-700 shadow-lg active:scale-95 transition-all disabled:bg-gray-400"
                >
                    {isPending ? (
                        <Loader2 size={18} className="animate-spin" />
                    ) : (
                        'Upload to Store'
                    )}
                </button>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                    <ProductInfoForm
                        title={product.title}
                        base_price={product.base_price}
                        discount_percent={product.discount_percent}
                        description={product.description}
                        onChange={handleChange}
                    />
                    <InventoryVariantsSection
                        hasVariants={hasVariants}
                        setHasVariants={setHasVariants}
                        singleQuantity={product.single_quantity}
                        variants={product.variants}
                        onChange={handleChange}
                        onAddVariant={addVariant}
                        onRemoveVariant={removeVariant}
                        onUpdateVariantOption={updateVariantOption}
                        onHandleVariantFieldChange={handleVariantFieldChange}
                    />
                </div>

                <div className="space-y-6">
                    <MediaGallery
                        mainImage={product.mainImage}
                        subImages={product.subImages}
                        onMainImageChange={handleMainImage}
                        onSubImageChange={handleSubImages}
                        onRemoveSubImage={handleRemoveSubImage}
                    />
                    <CategorySelector
                        categories={categories}
                        isLoading={isLoading}
                        selectedChain={selectedChain}
                        onCategoryChange={handleChangeCategory}
                    />
                </div>
            </div>
        </div>
    )
}

export default AddProduct
