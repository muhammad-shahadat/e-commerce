import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useState } from 'react'

import Header from '../components/admin/Header'
import Sidebar from '../components/admin/Sidebar'
import useUIStore from '../stores/useUIStore'
import { useGetAdmin } from '../hooks/useAuthQueries'

const AdminLayout = () => {
  const { isMenuOpen, setIsMenuOpen } = useUIStore()
  const { data: admin, isPending, isError } = useGetAdmin()
  const location = useLocation()
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)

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
    <div className="fixed inset-0 flex overflow-hidden bg-gray-50">
      <Sidebar
        isMobileMenuOpen={isMenuOpen}
        setIsMobileMenuOpen={setIsMenuOpen}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
      />

      <div
        className={`flex h-full min-w-0 flex-1 flex-col overflow-hidden transition-[margin] duration-200 ${
          isSidebarCollapsed ? 'md:ml-[76px]' : 'md:ml-64'
        }`}
      >
        <Header
          isMobileMenuOpen={isMenuOpen}
          setIsMobileMenuOpen={setIsMenuOpen}
        />

        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default AdminLayout
