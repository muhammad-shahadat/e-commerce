import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

const NewsLetter = () => (
  <section className="px-4 py-12 sm:px-6 md:py-16 lg:px-8">
    <div className="mx-auto max-w-5xl rounded-2xl border border-gray-100 bg-gray-50 px-6 py-10 text-center sm:rounded-3xl sm:px-10 sm:py-14">
      <p className="text-sm font-semibold text-blue-600">Stay in the know</p>
      <h2 className="mx-auto mt-2 max-w-2xl text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
        Your next favorite is just around the corner.
      </h2>
      <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-gray-500 sm:text-base">
        Browse the latest arrivals and find something made for your everyday.
      </p>
      <Link
        to="/shop?sort=new"
        className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        Browse new arrivals <ArrowRight size={17} />
      </Link>
    </div>
  </section>
)

export default NewsLetter
