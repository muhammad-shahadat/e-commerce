import { LogOut, Menu } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'

import { useAdminLogout, useGetAdmin } from '../../hooks/useAuthQueries'
import { getApiErrorMessage } from '../../api/api'

const DashboardHeader = ({ isMobileMenuOpen, setIsMobileMenuOpen }) => {
  const navigate = useNavigate()
  const location = useLocation()
  const { data: admin } = useGetAdmin()
  const logoutMutation = useAdminLogout()

  const pageTitle = location.pathname === '/admin'
    ? 'Dashboard'
    : location.pathname.startsWith('/admin/orders')
      ? 'Orders'
      : location.pathname.startsWith('/admin/products')
        ? 'Products'
        : location.pathname.startsWith('/admin/create-category')
          ? 'Categories'
          : location.pathname.startsWith('/admin/settings')
            ? 'Settings'
            : 'Store management'

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync()
      navigate('/admin/login', { replace: true })
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    }
  }

  const initials = String(admin?.name || admin?.username || 'A')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full shrink-0 items-center justify-between border-b border-gray-100 bg-white/95 px-4 backdrop-blur sm:px-6">
      <button
        type="button"
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-700 transition hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 md:hidden"
        aria-label="Open admin menu"
        aria-expanded={isMobileMenuOpen}
        aria-controls="admin-sidebar"
      >
        <Menu size={24} />
      </button>

      <div className="ml-2 min-w-0 flex-1 md:ml-0">
        <p className="truncate text-sm font-semibold text-gray-900">{pageTitle}</p>
        <p className="hidden text-xs text-gray-500 sm:block">
          Signed in as {admin?.name || admin?.username || 'Administrator'}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <div
          className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-700"
          title={admin?.name || admin?.username || 'Administrator'}
          aria-label={`Signed in as ${admin?.name || admin?.username || 'Administrator'}`}
        >
          {initials}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          disabled={logoutMutation.isPending}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-60"
        >
          <LogOut size={18} />
          <span className="hidden sm:inline">{logoutMutation.isPending ? 'Signing out...' : 'Sign out'}</span>
        </button>
      </div>
    </header>
  )
}

export default DashboardHeader