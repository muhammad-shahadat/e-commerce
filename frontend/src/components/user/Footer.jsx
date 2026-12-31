import { Mail, Phone, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useGetSettings } from '../../hooks/useSettingsQueries'

const Footer = () => {
  const currentYear = new Date().getFullYear()
  const { data: settings } = useGetSettings()
  const storeName = settings?.store_name || 'Shopper'
  const contactEmail = settings?.contact_email
  const contactPhone = settings?.contact_phone

  return (
    <footer className="border-t border-gray-100 bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-14 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.3fr_0.7fr_1fr]">
          <div>
            <Link
              to="/"
              className="inline-flex min-h-11 items-center gap-2 text-lg font-extrabold tracking-tight text-gray-900"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
                <ShoppingBag size={19} />
              </span>
              {storeName}
              <span className="text-blue-600">.</span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-6 text-gray-500">
              Thoughtful picks for everyday living, delivered right to your door.
            </p>
          </div>

          <nav aria-label="Footer navigation">
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-gray-900">
              Explore
            </h2>
            <ul className="mt-4 space-y-2">
              <li>
                <Link
                  to="/"
                  className="inline-flex min-h-11 items-center text-sm text-gray-500 transition hover:text-blue-600"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/shop"
                  className="inline-flex min-h-11 items-center text-sm text-gray-500 transition hover:text-blue-600"
                >
                  All products
                </Link>
              </li>
              <li>
                <Link
                  to="/cart"
                  className="inline-flex min-h-11 items-center text-sm text-gray-500 transition hover:text-blue-600"
                >
                  Shopping cart
                </Link>
              </li>
              <li>
                <Link
                  to="/track"
                  className="inline-flex min-h-11 items-center text-sm text-gray-500 transition hover:text-blue-600"
                >
                  Track an order
                </Link>
              </li>
              <li>
                <Link
                  to="/admin/login"
                  className="inline-flex min-h-11 items-center text-sm text-gray-500 transition hover:text-blue-600"
                >
                  Admin sign in
                </Link>
              </li>
            </ul>
          </nav>

          {(contactEmail || contactPhone) && (
            <div>
              <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-gray-900">
                Contact
              </h2>
              <ul className="mt-4 space-y-2">
                {contactEmail && (
                  <li>
                    <a
                      href={`mailto:${contactEmail}`}
                      className="inline-flex min-h-11 items-center gap-2 text-sm text-gray-500 transition hover:text-blue-600"
                    >
                      <Mail size={16} className="shrink-0" />
                      <span className="break-all">{contactEmail}</span>
                    </a>
                  </li>
                )}
                {contactPhone && (
                  <li>
                    <a
                      href={`tel:${contactPhone}`}
                      className="inline-flex min-h-11 items-center gap-2 text-sm text-gray-500 transition hover:text-blue-600"
                    >
                      <Phone size={16} className="shrink-0" />
                      {contactPhone}
                    </a>
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>

        <div className="mt-10 border-t border-gray-200 pt-5">
          <p className="text-center text-xs text-gray-500 sm:text-left">
            Copyright © {currentYear} {storeName}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
