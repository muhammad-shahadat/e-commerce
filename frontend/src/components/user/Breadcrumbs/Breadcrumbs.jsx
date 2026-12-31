import { ChevronRight, Home } from 'lucide-react'
import { Link } from 'react-router-dom'

const Breadcrumbs = ({ categoryTree, title }) => {
  if (!categoryTree || !title) return null

  return (
    // প্যারেন্ট nav থেকে অতিরিক্ত প্যাডিং সরানো হয়েছে এবং max-w-full লক করা হয়েছে
    <nav aria-label="Breadcrumb" className="w-full max-w-full border-b border-gray-100 bg-white">
      <div className="mx-auto flex max-w-7xl select-none items-center gap-2 overflow-x-auto whitespace-nowrap px-4 py-4 text-sm font-medium text-gray-500 sm:px-6 lg:px-8">
        {/* Home Link */}
        <Link
          to="/"
          className="flex min-h-11 shrink-0 items-center gap-1 transition-colors hover:text-blue-600"
        >
          <Home size={16} className="mb-0.5" />
          <span>Home</span>
        </Link>

        <ChevronRight size={16} className="text-gray-400 shrink-0" />

        {/* Shop Link */}
        <Link
          to="/shop"
          className="flex min-h-11 shrink-0 items-center transition-colors hover:text-blue-600"
        >
          Shop
        </Link>

        {categoryTree.map((cat, index) => (
          <div key={index} className="flex items-center gap-2 shrink-0">
            <ChevronRight size={16} className="text-gray-400 shrink-0" />
            <Link
              to={`/${cat.slug}`}
              className="flex min-h-11 shrink-0 items-center capitalize transition-colors hover:text-blue-600"
            >
              {cat.name}
            </Link>
          </div>
        ))}

        <ChevronRight size={16} className="text-gray-400 shrink-0" />

        {/* Current Product Title */}
        {/* max-w-[150px] বা sm:max-w-[300px] দিয়ে দেওয়া হয়েছে যেন মোবাইল স্ক্রিনে অনেক বড় টাইটেল থাকলে ওটা ডট ডট (...) হয়ে যায় */}
        <span className="max-w-[150px] shrink-0 truncate font-semibold capitalize text-gray-900 sm:max-w-[300px] md:max-w-md">
          {title}
        </span>
      </div>
    </nav>
  )
}

export default Breadcrumbs
