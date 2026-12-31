import { useState } from 'react'
import {
    ArrowLeft,
    ArrowRight,
    Check,
    Heart,
    LoaderCircle,
    Search,
    ShoppingBag,
    ShoppingCart,
    Star,
    Truck,
} from 'lucide-react'

import teeImage from '../../assets/all_collection/t-shirt (4).jpg'
import teeNavyImage from '../../assets/all_collection/t-shirt (2).jpg'
import teeRoseImage from '../../assets/all_collection/t-shirt (3).jpg'
import watchImage from '../../assets/all_collection/watch.jpg'
import scarfImage from '../../assets/all_collection/scarf (2).jpg'
import shoeImage from '../../assets/all_collection/shoes.jpg'

const products = [
    {
        id: 'tee',
        name: 'The everyday cotton tee',
        category: 'Essentials',
        price: 28,
        previousPrice: 36,
        rating: '4.9',
        badge: 'BEST SELLER',
        image: teeImage,
    },
    {
        id: 'watch',
        name: 'Form & function watch',
        category: 'Accessories',
        price: 84,
        previousPrice: 110,
        rating: '4.8',
        badge: '−24%',
        image: watchImage,
    },
    {
        id: 'scarf',
        name: 'Soft-touch woven scarf',
        category: 'Accessories',
        price: 32,
        previousPrice: 40,
        rating: '4.7',
        badge: '',
        image: scarfImage,
    },
    {
        id: 'shoes',
        name: 'City days leather sneaker',
        category: 'Footwear',
        price: 96,
        previousPrice: 120,
        rating: '4.9',
        badge: 'NEW',
        image: shoeImage,
    },
]

const colorOptions = [
    { name: 'Ivory', value: '#eee9df', image: teeImage },
    { name: 'Midnight', value: '#26344a', image: teeNavyImage },
    { name: 'Rose', value: '#bd7778', image: teeRoseImage },
]

const formatPrice = (price) => `$${price.toFixed(2)}`

function UiDemo() {
    const [activeView, setActiveView] = useState('shop')
    const [selectedProduct, setSelectedProduct] = useState(products[0])
    const [selectedColor, setSelectedColor] = useState(colorOptions[0])
    const [isAddingToBag, setIsAddingToBag] = useState(false)
    const [addedToBag, setAddedToBag] = useState(false)
    const [showSkeletons, setShowSkeletons] = useState(true)
    const [progress, setProgress] = useState(false)

    const navigateTo = (view, product = selectedProduct) => {
        if (view === activeView && product.id === selectedProduct.id) return

        setProgress(true)
        setActiveView(view)
        setSelectedProduct(product)
        setSelectedColor(colorOptions[0])
        window.setTimeout(() => setProgress(false), 650)
    }

    const addToBag = () => {
        setIsAddingToBag(true)
        setAddedToBag(false)
        window.setTimeout(() => {
            setIsAddingToBag(false)
            setAddedToBag(true)
        }, 1000)
    }

    return (
        <div className="min-h-screen bg-white text-gray-900">
            <div
                className={`fixed left-0 top-0 z-[1200] h-[3px] bg-blue-600 transition-all duration-500 ${
                    progress ? 'w-3/4 opacity-100' : 'w-0 opacity-0'
                }`}
                role="progressbar"
                aria-label="Page navigation progress"
            />

            <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 backdrop-blur">
                <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
                    <button
                        type="button"
                        onClick={() => navigateTo('shop')}
                        className="flex min-h-11 items-center gap-2 text-lg font-extrabold tracking-tight"
                        aria-label="Go to the collection"
                    >
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
                            <ShoppingBag size={19} />
                        </span>
                        northline<span className="text-blue-600">.</span>
                    </button>

                    <nav className="hidden items-center gap-8 text-sm font-medium text-gray-600 md:flex">
                        <button
                            type="button"
                            onClick={() => navigateTo('shop')}
                            className={activeView === 'shop' ? 'text-blue-600' : 'hover:text-gray-900'}
                        >
                            New arrivals
                        </button>
                        <button
                            type="button"
                            onClick={() => navigateTo('shop')}
                            className="hover:text-gray-900"
                        >
                            Clothing
                        </button>
                        <button
                            type="button"
                            onClick={() => navigateTo('shop')}
                            className="hover:text-gray-900"
                        >
                            Accessories
                        </button>
                    </nav>

                    <div className="flex items-center gap-2 sm:gap-4">
                        <button
                            type="button"
                            aria-label="Search products"
                            className="flex h-11 w-11 items-center justify-center rounded-full text-gray-700 hover:bg-gray-50"
                        >
                            <Search size={20} />
                        </button>
                        <button
                            type="button"
                            aria-label="Shopping bag"
                            className="relative flex h-11 w-11 items-center justify-center rounded-full bg-gray-50 text-gray-800"
                        >
                            <ShoppingCart size={19} />
                            <span className="absolute right-0 top-0 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
                                {addedToBag ? 1 : 0}
                            </span>
                        </button>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between border-b border-gray-100 py-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">
                        Storefront UI demo
                    </p>
                    <div className="flex rounded-full bg-gray-100 p-1 text-xs font-semibold">
                        <button
                            type="button"
                            onClick={() => navigateTo('shop')}
                            className={`rounded-full px-3 py-2 ${activeView === 'shop' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}
                        >
                            Collection
                        </button>
                        <button
                            type="button"
                            onClick={() => navigateTo('product')}
                            className={`rounded-full px-3 py-2 ${activeView === 'product' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}
                        >
                            Product page
                        </button>
                    </div>
                </div>

                {activeView === 'shop' ? (
                    <section className="pt-9 sm:pt-12">
                        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                            <div>
                                <p className="mb-2 text-sm font-semibold text-blue-600">Thoughtful things, made to last</p>
                                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">The everyday edit</h1>
                                <p className="mt-3 max-w-xl text-sm leading-6 text-gray-500 sm:text-base">
                                    Easy layers and considered details for wherever the day takes you.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => navigateTo('product', products[0])}
                                className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:self-auto"
                            >
                                Explore the edit <ArrowRight size={17} />
                            </button>
                        </div>

                        <div className="mb-5 flex items-center justify-between">
                            <p className="text-sm text-gray-500">Curated for you <span className="text-gray-300">·</span> 4 pieces</p>
                            <button type="button" className="min-h-11 text-sm font-medium text-gray-600 hover:text-blue-600">
                                Sort: Featured
                            </button>
                        </div>

                        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                            {products.map((product) => (
                                <article key={product.id} className="group min-w-0">
                                    <button
                                        type="button"
                                        onClick={() => navigateTo('product', product)}
                                        className="relative block aspect-[3/4] w-full overflow-hidden rounded-2xl bg-gray-50 text-left"
                                    >
                                        <img
                                            src={product.image}
                                            alt={product.name}
                                            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                                        />
                                        {product.badge && (
                                            <span className="absolute left-3 top-3 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold tracking-wide text-gray-800 shadow-sm">
                                                {product.badge}
                                            </span>
                                        )}
                                        <span className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-gray-700 shadow-sm transition group-hover:text-blue-600">
                                            <ArrowRight size={17} />
                                        </span>
                                    </button>
                                    <div className="pt-3">
                                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400">{product.category}</p>
                                        <button
                                            type="button"
                                            onClick={() => navigateTo('product', product)}
                                            className="mt-1 text-left text-sm font-semibold leading-5 text-gray-900 hover:text-blue-600 sm:text-base"
                                        >
                                            {product.name}
                                        </button>
                                        <div className="mt-2 flex items-center justify-between gap-2">
                                            <p className="text-sm font-bold">
                                                {formatPrice(product.price)} <span className="ml-1 font-normal text-gray-400 line-through">{formatPrice(product.previousPrice)}</span>
                                            </p>
                                            <p className="flex items-center gap-1 text-xs text-gray-500">
                                                <Star size={13} className="fill-amber-400 text-amber-400" /> {product.rating}
                                            </p>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </section>
                ) : (
                    <section className="pt-7 sm:pt-10">
                        <button
                            type="button"
                            onClick={() => navigateTo('shop')}
                            className="mb-7 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-gray-500 hover:text-blue-600"
                        >
                            <ArrowLeft size={17} /> Back to collection
                        </button>
                        <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
                            <div className={selectedProduct.id === 'tee' ? 'grid grid-cols-[68px_1fr] gap-3 sm:grid-cols-[88px_1fr] sm:gap-4' : ''}>
                                {selectedProduct.id === 'tee' && (
                                    <div className="flex flex-col gap-3">
                                        {colorOptions.map((color) => (
                                            <button
                                                key={color.name}
                                                type="button"
                                                onClick={() => setSelectedColor(color)}
                                                aria-label={`${color.name} product image`}
                                                aria-pressed={selectedColor.name === color.name}
                                                className={`aspect-[3/4] overflow-hidden rounded-xl border-2 bg-gray-50 ${
                                                    selectedColor.name === color.name ? 'border-blue-600' : 'border-transparent'
                                                }`}
                                            >
                                                <img src={color.image} alt="" className="h-full w-full object-cover" />
                                            </button>
                                        ))}
                                    </div>
                                )}
                                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-gray-50 sm:rounded-3xl">
                                    <img
                                        src={selectedProduct.id === 'tee' ? selectedColor.image : selectedProduct.image}
                                        alt={selectedProduct.id === 'tee' ? `${selectedProduct.name} in ${selectedColor.name}` : selectedProduct.name}
                                        className="h-full w-full object-cover"
                                    />
                                    <button
                                        type="button"
                                        aria-label="Add to wishlist"
                                        className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white text-gray-700 shadow-sm hover:text-[#ff4433]"
                                    >
                                        <Heart size={19} />
                                    </button>
                                </div>
                            </div>

                            <div className="flex flex-col pt-1 lg:pt-4">
                                <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">{selectedProduct.category} / New season</p>
                                <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{selectedProduct.name}</h1>
                                <div className="mt-4 flex items-center gap-2">
                                    <span className="flex items-center gap-1 text-sm font-semibold"><Star size={15} className="fill-amber-400 text-amber-400" /> {selectedProduct.rating}</span>
                                    <span className="text-sm text-gray-400">· 128 reviews</span>
                                </div>
                                <div className="mt-5 flex items-baseline gap-3">
                                    <span className="text-2xl font-bold">{formatPrice(selectedProduct.price)}</span>
                                    <span className="text-base text-gray-400 line-through">{formatPrice(selectedProduct.previousPrice)}</span>
                                    <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-[#ff4433]">Limited offer</span>
                                </div>
                                <p className="mt-5 max-w-lg text-sm leading-7 text-gray-600">
                                    An easy-to-wear favorite with a soft hand feel and a clean, considered fit. Made for repeat wears, season after season.
                                </p>

                                {selectedProduct.id === 'tee' && <div className="mt-7">
                                    <div className="flex items-center justify-between">
                                        <p className="text-sm font-semibold">Color <span className="font-normal text-gray-500">— {selectedColor.name}</span></p>
                                        <button type="button" className="text-xs font-semibold text-blue-600 underline underline-offset-4">Color guide</button>
                                    </div>
                                    <div className="mt-3 flex gap-3">
                                        {colorOptions.map((color) => (
                                            <button
                                                key={color.name}
                                                type="button"
                                                onClick={() => setSelectedColor(color)}
                                                aria-label={`Select ${color.name}`}
                                                aria-pressed={selectedColor.name === color.name}
                                                className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${
                                                    selectedColor.name === color.name ? 'border-blue-600' : 'border-transparent'
                                                }`}
                                            >
                                                <span className="h-7 w-7 rounded-full border border-black/10" style={{ backgroundColor: color.value }} />
                                            </button>
                                        ))}
                                    </div>
                                </div>}

                                <div className="mt-6">
                                    <div className="flex items-center justify-between">
                                        <p className="text-sm font-semibold">Size</p>
                                        <button type="button" className="text-xs font-semibold text-blue-600 underline underline-offset-4">Size guide</button>
                                    </div>
                                    <div className="mt-3 grid grid-cols-4 gap-2">
                                        {['XS', 'S', 'M', 'L'].map((size, index) => (
                                            <button
                                                key={size}
                                                type="button"
                                                className={`min-h-11 rounded-xl border text-sm font-semibold transition ${
                                                    index === 2 ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-200 text-gray-700 hover:border-gray-900'
                                                }`}
                                            >
                                                {size}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={addToBag}
                                    disabled={isAddingToBag}
                                    className="mt-7 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                >
                                    {isAddingToBag ? (
                                        <>
                                            <LoaderCircle size={18} className="animate-spin" /> Adding to bag
                                        </>
                                    ) : addedToBag ? (
                                        <>
                                            <Check size={18} /> Added to bag
                                        </>
                                    ) : (
                                        <>
                                            <ShoppingBag size={18} /> Add to bag
                                        </>
                                    )}
                                </button>
                                <div className="mt-5 flex items-center gap-2 border-t border-gray-100 pt-5 text-sm text-gray-500">
                                    <Truck size={18} className="text-blue-600" />
                                    Complimentary delivery on orders over $75
                                </div>
                            </div>
                        </div>
                    </section>
                )}

                <section className="mt-16 border-t border-gray-100 pt-9 sm:mt-20">
                    <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Interface states</p>
                            <h2 className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">Loading, made a little lighter.</h2>
                        </div>
                        <button
                            type="button"
                            onClick={() => setShowSkeletons((visible) => !visible)}
                            className="min-h-11 self-start rounded-xl border border-gray-200 px-4 text-sm font-semibold text-gray-700 hover:border-blue-600 hover:text-blue-600"
                        >
                            {showSkeletons ? 'Hide skeleton preview' : 'Show skeleton preview'}
                        </button>
                    </div>
                    {showSkeletons && (
                        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6" aria-label="Product loading skeleton preview">
                            {products.map((product) => (
                                <div key={product.id} className="animate-pulse">
                                    <div className="aspect-[3/4] rounded-2xl bg-gray-100" />
                                    <div className="mt-3 h-3 w-1/3 rounded bg-gray-100" />
                                    <div className="mt-2 h-4 w-4/5 rounded bg-gray-100" />
                                    <div className="mt-3 h-4 w-1/2 rounded bg-gray-100" />
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </main>
        </div>
    )
}

export default UiDemo
