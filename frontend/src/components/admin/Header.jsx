import React from 'react'
import { LogOut, Menu } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { useAdminLogout, useGetAdmin } from '../../hooks/useAuthQueries'
import { getApiErrorMessage } from '../../api/api'

const DashboardHeader = ({ isMobileMenuOpen, setIsMobileMenuOpen }) => {
  const navigate = useNavigate()
  const { data: admin } = useGetAdmin()
  const logoutMutation = useAdminLogout()

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync()
      navigate('/admin/login', { replace: true })
    } catch (error) {
      console.error(getApiErrorMessage(error))
    }
  }

  const initials = String(admin?.name || admin?.username || 'A')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <header className="z-[999] flex h-16 w-full items-center justify-between border-b border-gray-100 bg-white px-4 shadow-sm md:px-6">
      <button
        type="button"
        onClick={() => setIsMobileMenuOpen(true)}
        className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-700 hover:bg-gray-50 md:hidden"
        aria-label="Open admin menu"
        aria-expanded={isMobileMenuOpen}
      >
        <Menu size={24} />
      </button>

      <div className="ml-auto flex items-center gap-2">
        <div
          className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white"
          title={admin?.name || admin?.username}
        >
          {initials}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          disabled={logoutMutation.isPending}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 hover:text-gray-900 disabled:cursor-wait disabled:opacity-60"
        >
          <LogOut size={18} />
          <span className="hidden sm:inline">{logoutMutation.isPending ? 'Signing out...' : 'Logout'}</span>
        </button>
      </div>
    </header>
  )
}

export default DashboardHeader