import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useGetSettings } from '../../hooks/useSettingsQueries'
import { formatCurrency } from '../../utils/formatCurrency'
import SafeImage from '../shared/SafeImage'

const Item = ({
  title,
  category,
  image,
  newPrice,
  oldPrice,
  slug,
}) => {
  const { data: settings } = useGetSettings()
  const hasDiscount = Number(oldPrice) > Number(newPrice)
  const discountPercent = hasDiscount
    ? Math.round(((Number(oldPrice) - Number(newPrice)) / Number(oldPrice)) * 100)
    : 0

  return (
    <article className="group min-w-0">
      <Link
        to={`/product/${slug}`}
        className="relative block aspect-[3/4] w-full overflow-hidden rounded-2xl bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        aria-label={`View ${title}`}
      >
          <SafeImage
            src={image}
            alt={title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
          />
        {hasDiscount && (
          <span className="absolute left-3 top-3 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold tracking-wide text-[#FF4433] shadow-sm">
            {discountPercent}% OFF
          </span>
        )}
        <span className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-gray-700 shadow-sm transition group-hover:text-blue-600">
          <ArrowRight size={17} />
        </span>
      </Link>
      <div className="pt-3">
        {category && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400">
            {category}
          </p>
        )}
        <Link
          to={`/product/${slug}`}
          className="mt-1 line-clamp-2 min-h-10 text-left text-sm font-semibold leading-5 text-gray-900 transition hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:text-base"
        >
          {title}
        </Link>
        <div className="mt-2 flex min-h-6 items-center gap-2">
          <span className="text-sm font-bold text-gray-900">
            {formatCurrency(newPrice, settings)}
          </span>
          {hasDiscount && (
            <span className="text-xs font-normal text-gray-400 line-through">
              {formatCurrency(oldPrice, settings)}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}

export default Item
