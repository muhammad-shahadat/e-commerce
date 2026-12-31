import React from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'

import Header from '../components/admin/Header'
import Sidebar from '../components/admin/Sidebar'
import useUIStore from '../stores/useUIStore'
import { useGetAdmin } from '../hooks/useAuthQueries'

const AdminLayout = () => {
  const { isMenuOpen, setIsMenuOpen } = useUIStore()
  const { data: admin, isPending, isError } = useGetAdmin()
  const location = useLocation()

  if (isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50" role="status">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-gray-200 border-t-blue-600" />
        <span className="ml-3 text-sm font-medium text-gray-600">Restoring your session...</span>
      </div>
    )
  }

  if (isError || !admin) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar
        isMobileMenuOpen={isMenuOpen}
        setIsMobileMenuOpen={setIsMenuOpen}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header
          isMobileMenuOpen={isMenuOpen}
          setIsMobileMenuOpen={setIsMenuOpen}
        />

        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default AdminLayout
