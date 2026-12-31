import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import bannerImage from '../../assets/banner-image-1.jpg'

const Offer = () => (
  <section className="px-4 py-8 sm:px-6 lg:px-8">
    <div className="mx-auto flex max-w-7xl flex-col-reverse items-center justify-between overflow-hidden rounded-2xl border border-gray-100 bg-gradient-to-br from-blue-50 to-gray-50 sm:rounded-3xl md:flex-row">
      <div className="flex flex-1 flex-col items-center px-6 py-9 text-center md:items-start md:px-10 md:text-left lg:px-14">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">
          A little something special
        </p>
        <h2 className="mt-3 max-w-lg text-3xl font-bold leading-tight tracking-tight text-gray-900 sm:text-4xl">
          Good finds. Better everyday.
        </h2>
        <p className="mt-3 max-w-md text-sm leading-6 text-gray-600 sm:text-base">
          Take a look through the collection and find a new favorite.
        </p>
        <Link
          to="/shop?sort=popular"
          className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          Explore popular picks <ArrowRight size={17} />
        </Link>
      </div>
      <div className="flex min-h-56 flex-1 items-center justify-center px-5 pt-6 md:min-h-[320px] md:justify-end md:pt-0">
        <img
          src={bannerImage}
          alt="Featured items from the collection"
          className="max-h-[270px] w-auto max-w-full object-contain md:max-h-[340px]"
        />
      </div>
    </div>
  </section>
)

export default Offer
