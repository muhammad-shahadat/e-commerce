import { useState } from 'react'
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Tag,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  X,
  ShoppingBag,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'

const Sidebar = ({ isMobileMenuOpen, setIsMobileMenuOpen }) => {
  const [isCollapsed, setIsCollapsed] = useState(false)

  const items = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/admin', end: true },
    { icon: ShoppingCart, label: 'Orders', path: '/admin/orders' },
    { icon: Package, label: 'Products', path: '/admin/products' },
    { icon: Tag, label: 'Categories', path: '/admin/create-category' },
  ]

  return (
    <>
      {isMobileMenuOpen && (
        <button
          type="button"
          aria-label="Close admin menu"
          className="fixed inset-0 z-40 bg-gray-900/30 backdrop-blur-[1px] md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      <aside
        id="admin-sidebar"
        aria-label="Admin navigation"
        className={`fixed inset-y-0 left-0 z-50 flex h-screen flex-col border-r border-gray-100 bg-white shadow-sm transition-all duration-200 md:sticky md:top-0 md:z-20 md:translate-x-0 md:shadow-none ${
          isMobileMenuOpen ? 'w-64 translate-x-0' : '-translate-x-full md:w-64'
        } ${isCollapsed ? 'md:w-[76px]' : 'md:w-64'}`}
      >
        <div className={`flex h-16 shrink-0 items-center border-b border-gray-100 px-4 ${isCollapsed ? 'md:justify-center' : 'justify-between'}`}>
          <NavLink
            to="/admin"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex min-h-11 items-center gap-2.5 rounded-xl text-lg font-bold tracking-tight text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${isCollapsed ? 'md:hidden' : ''}`}
            aria-label="Shopper admin dashboard"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
              <ShoppingBag size={19} />
            </span>
            <span>Shopper<span className="text-blue-600">.</span></span>
          </NavLink>

          {isCollapsed && (
            <NavLink
              to="/admin"
              onClick={() => setIsMobileMenuOpen(false)}
              className="hidden h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white md:flex"
              aria-label="Shopper admin dashboard"
            >
              <ShoppingBag size={19} />
            </NavLink>
          )}

          <div className={`flex items-center gap-1 ${isCollapsed ? 'md:hidden' : ''}`}>
            <button
              type="button"
              onClick={() => setIsCollapsed((collapsed) => !collapsed)}
              className="hidden h-11 w-11 items-center justify-center rounded-xl text-gray-500 transition hover:bg-gray-50 hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 md:flex"
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!isCollapsed}
            >
              {isCollapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
            </button>
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-500 transition hover:bg-gray-50 hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 md:hidden"
              aria-label="Close admin menu"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden p-3">
          {items.map(({ icon: Icon, label, path, end }) => (
            <NavLink
              key={path}
              to={path}
              end={end}
              onClick={() => setIsMobileMenuOpen(false)}
              title={isCollapsed ? label : undefined}
              className={({ isActive }) =>
                `group flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                } ${isCollapsed ? 'md:justify-center md:px-0' : ''}`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={19} className={isActive ? 'shrink-0 text-blue-600' : 'shrink-0 text-gray-400 group-hover:text-gray-700'} />
                  <span className={isCollapsed ? 'md:hidden' : ''}>{label}</span>
                </>
              )}
            </NavLink>
          ))}

          <div className="my-3 border-t border-gray-100" />
          <div
            title={isCollapsed ? 'Settings · Coming soon' : undefined}
            className={`flex min-h-11 cursor-not-allowed items-center gap-3 rounded-xl px-3 text-sm font-semibold text-gray-400 ${isCollapsed ? 'md:justify-center md:px-0' : ''}`}
            aria-disabled="true"
          >
            <Settings size={19} className="shrink-0" />
            <span className={isCollapsed ? 'md:hidden' : ''}>Settings</span>
            {!isCollapsed && (
              <span className="ml-auto rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                Soon
              </span>
            )}
          </div>
        </nav>
      </aside>
    </>
  )
}

export default Sidebar
