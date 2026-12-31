import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Loader2,
  Menu,
  Search,
  ShoppingBag,
  ShoppingCart,
  X,
} from 'lucide-react'
import useCartStore from '../../stores/useCartStore'
import useUIStore from '../../stores/useUIStore'
import useGetCategories from '../../hooks/useCategoryQueries'
import { useGetSettings } from '../../hooks/useSettingsQueries'

const Header = () => {
  const [searchTerm, setSearchTerm] = useState('')
  const navigate = useNavigate()
  const { getTotalCartItems } = useCartStore()
  const { isMenuOpen, setIsMenuOpen } = useUIStore()
  const {
    data: categories,
    isLoading: isCategoriesLoading,
    isError: isCategoriesError,
    refetch: refetchCategories,
  } = useGetCategories()
  const { data: settings } = useGetSettings()
  const storeName = settings?.store_name || 'Shopper'
  const topCategories = categories?.filter((category) => !category.parent_id) || []

  useEffect(() => {
    if (!isMenuOpen) return undefined

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setIsMenuOpen(false)
    }

    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [isMenuOpen, setIsMenuOpen])

  const handleSearch = (event) => {
    event.preventDefault()
    const search = searchTerm.trim()
    if (!search) return

    const params = new URLSearchParams({ search })
    navigate(`/shop?${params.toString()}`)
    setIsMenuOpen(false)
  }

  const closeMenu = () => setIsMenuOpen(false)

  const categoryLinks = topCategories.map((category) => (
    <Link
      key={category.id}
      to={`/shop?category=${encodeURIComponent(category.slug)}`}
      onClick={closeMenu}
      className="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 hover:text-blue-600"
    >
      {category.name}
    </Link>
  ))

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-[999] border-b border-gray-100 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 md:h-[72px] lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setIsMenuOpen(true)}
              aria-label="Open store menu"
              aria-expanded={isMenuOpen}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-700 transition hover:bg-gray-50 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 lg:hidden"
            >
              <Menu size={21} />
            </button>
            <Link
              to="/"
              className="flex min-h-11 items-center gap-2 text-base font-extrabold tracking-tight text-gray-900 sm:text-lg"
              aria-label={`${storeName} home`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                <ShoppingBag size={19} />
              </span>
              <span className="max-w-[35vw] truncate">{storeName}</span>
              <span className="text-blue-600">.</span>
            </Link>
          </div>

          <nav
            aria-label="Product categories"
            className="hidden items-center gap-1 lg:flex"
          >
            <Link
              to="/shop?sort=new"
              className="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 hover:text-blue-600"
            >
              New arrivals
            </Link>
            {topCategories.slice(0, 2).map((category) => (
              <Link
                key={category.id}
                to={`/shop?category=${encodeURIComponent(category.slug)}`}
                className="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 hover:text-blue-600"
              >
                {category.name}
              </Link>
            ))}
          </nav>

          <form
            onSubmit={handleSearch}
            role="search"
            className="relative hidden min-w-0 max-w-sm flex-1 md:block"
          >
            <label htmlFor="store-search-desktop" className="sr-only">
              Search products
            </label>
            <input
              id="store-search-desktop"
              type="search"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 py-2 pl-4 pr-11 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-600/10"
            />
            <button
              type="submit"
              aria-label="Search"
              className="absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <Search size={18} />
            </button>
          </form>

          <Link
            to="/cart"
            aria-label={`Shopping cart, ${getTotalCartItems()} items`}
            className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-700 transition hover:bg-gray-50 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <ShoppingCart size={20} />
            <span className="absolute right-0 top-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
              {getTotalCartItems()}
            </span>
          </Link>
        </div>

        <div className="border-t border-gray-100 px-4 py-1 md:hidden">
          <form onSubmit={handleSearch} role="search" className="relative">
            <label htmlFor="store-search-mobile" className="sr-only">
              Search products
            </label>
            <input
              id="store-search-mobile"
              type="search"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 py-2 pl-4 pr-11 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-600/10"
            />
            <button
              type="submit"
              aria-label="Search"
              className="absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <Search size={18} />
            </button>
          </form>
        </div>
      </header>

      <div className="h-[117px] md:h-[72px]" aria-hidden="true" />

      <div
        className={`fixed inset-0 z-[1000] bg-gray-900/40 backdrop-blur-[2px] transition-opacity duration-200 lg:hidden ${
          isMenuOpen ? 'visible opacity-100' : 'invisible opacity-0'
        }`}
        aria-hidden="true"
        onClick={closeMenu}
      />
      <aside
        id="store-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Store navigation"
        className={`fixed inset-y-0 left-0 z-[1001] w-[min(88vw,360px)] overflow-y-auto bg-white p-5 shadow-xl transition-transform duration-300 lg:hidden ${
          isMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-hidden={!isMenuOpen}
      >
        <div className="mb-6 flex items-center justify-between border-b border-gray-100 pb-4">
          <Link
            to="/"
            onClick={closeMenu}
            className="flex min-h-11 items-center gap-2 text-base font-extrabold tracking-tight text-gray-900"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <ShoppingBag size={19} />
            </span>
            {storeName}
          </Link>
          <button
            type="button"
            onClick={closeMenu}
            aria-label="Close store menu"
            className="flex h-11 w-11 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-50 hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <X size={21} />
          </button>
        </div>

        <nav aria-label="Store menu" className="flex flex-col gap-1">
          <Link
            to="/"
            onClick={closeMenu}
            className="min-h-11 rounded-xl px-3 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 hover:text-blue-600"
          >
            Home
          </Link>
          <Link
            to="/shop"
            onClick={closeMenu}
            className="flex min-h-11 items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 hover:text-blue-600"
          >
            All products <ArrowRight size={16} />
          </Link>

          <p className="px-3 pb-1 pt-6 text-xs font-bold uppercase tracking-[0.14em] text-gray-400">
            Categories
          </p>
          {isCategoriesLoading && (
            <div className="flex min-h-16 items-center gap-2 px-3 text-sm text-gray-500">
              <Loader2 size={17} className="animate-spin" />
              Loading categories
            </div>
          )}
          {isCategoriesError && (
            <div className="rounded-xl bg-red-50 px-3 py-3 text-sm text-red-700">
              <p>Could not load categories.</p>
              <button
                type="button"
                onClick={() => refetchCategories()}
                className="mt-2 min-h-11 font-semibold underline underline-offset-2"
              >
                Try again
              </button>
            </div>
          )}
          {!isCategoriesLoading && !isCategoriesError && categoryLinks}
        </nav>
      </aside>
    </>
  )
}

export default Header
