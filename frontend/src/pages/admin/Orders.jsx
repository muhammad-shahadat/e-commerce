import React, { useEffect, useState } from 'react'
import { ShoppingBag } from 'lucide-react'

import { useGetOrders, useGetOrder } from '../../hooks/useOrderQueries'
import { useUpdateOrderStatus } from '../../hooks/useOrderMutations'
import InvoicePrint from '../../components/admin/InvoicePrint'
import OrderFilters from '../../components/admin/orders/OrderFilters'
import OrderTable from '../../components/admin/orders/OrderTable'
import OrderDetailModal from '../../components/admin/orders/OrderDetailModal'

const Orders = () => {
    // এপিআই স্টেট ফিল্টারসমূহ
    const [page, setPage] = useState(1)
    const [statusFilter, setStatusFilter] = useState('')
    const [searchQuery, setSearchQuery] = useState('')
    const [debouncedSearch, setDebouncedSearch] = useState('')

    // মডাল এবং ডিটেইল ফেচিং স্টেট
    const [selectedOrderId, setSelectedOrderId] = useState(null)
    const [isModalOpen, setIsModalOpen] = useState(false)

    // TanStack Query Hooks Execution
    const {
        data: listData,
        isLoading: isListLoading,
        isFetching,
    } = useGetOrders({
        page,
        status: statusFilter || null,
        search: debouncedSearch || null,
        limit: 10,
    })

    const { data: activeOrderData, isLoading: isActiveOrderLoading } =
        useGetOrder(selectedOrderId)
    const { mutate: updateStatus, isPending: isUpdating } =
        useUpdateOrderStatus()

    const orders = listData?.orders || []
    const pagination = listData?.pagination || {}

    // সিঙ্গেল অর্ডার ভিউ ও মডাল ট্রিগার
    const handleOpenDetails = (id) => {
        setSelectedOrderId(id)
        setIsModalOpen(true)
    }

    // ডেবউন্স লজিক: searchQuery চেঞ্জ হলে 700 ms অপেক্ষা করবে
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearch(searchQuery)
            setPage(1) // সার্চ চেঞ্জ হলে পেজ ১ এ নিয়ে যাবে
        }, 700) // 700 মিলিমেকেন্ড

        // ইউজার আবার টাইপ করা শুরু করলে আগের টাইমারটা ক্লিয়ার হয়ে যাবে
        return () => {
            clearTimeout(handler)
        }
    }, [searchQuery])

    return (
        <div className="p-4 sm:p-6 max-w-7xl mx-auto bg-gray-50 min-h-screen print:bg-white print:p-0">
            {/* Printable Area Wrapper */}
            {activeOrderData && (
                <div className="print-invoice-area">
                    <InvoicePrint
                        order={activeOrderData.order}
                        items={activeOrderData.items}
                    />
                </div>
            )}

            {/* Non-Printable Main Dashboard View */}
            <div className="print:hidden">
                {/* Page Top Bar */}
                <div className="flex flex-col items-center sm:items-start gap-1 mb-8">
                    <h1 className="text-2xl font-bold text-gray-900 tracking-tight flex items-center gap-2">
                        <ShoppingBag className="text-blue-600" size={26} />{' '}
                        Order Management
                    </h1>
                    <p className="text-xs text-gray-500 mt-1">
                        Track customer entries, billing, invoices, and process
                        shipping cycles
                    </p>
                </div>

                {/* Filters Panel */}
                {/* ei rokom parent page ba component theke state gulare children component ey props akare pathano k state lifting bole. ei sobgula state ekti props object er property name r valu hisebe pass hobe. */}
                <OrderFilters
                    setPage={setPage}
                    statusFilter={statusFilter}
                    setStatusFilter={setStatusFilter}
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                />

                {/* Orders Table Platform */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    <OrderTable
                        orders={orders}
                        onOpenDetails={handleOpenDetails}
                        isLoading={isListLoading}
                    />

                    {/* Pagination Deck */}
                    {pagination.totalPages > 1 && (
                        <div className="p-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between text-xs font-medium text-gray-500">
                            <span>
                                Showing Page {pagination.currentPage} of{' '}
                                {pagination.totalPages}
                            </span>
                            <div className="flex gap-2">
                                <button
                                    onClick={() =>
                                        setPage((p) => Math.max(p - 1, 1))
                                    }
                                    disabled={page === 1 || isFetching}
                                    className="px-3 py-1.5 bg-white border rounded-lg cursor-pointer hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    Previous
                                </button>
                                <button
                                    onClick={() => setPage((p) => p + 1)}
                                    disabled={
                                        page === pagination.totalPages ||
                                        isFetching
                                    }
                                    className="px-3 py-1.5 bg-white border rounded-lg cursor-pointer hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* ======================================================== */}
            {/* Non-Printable INTERACTIVE COMPREHENSIVE MODAL FOR ORDER DETAILS & ACTIONS */}
            {/* ======================================================== */}
            <OrderDetailModal
                activeOrderData={activeOrderData}
                isModalOpen={isModalOpen}
                setIsModalOpen={setIsModalOpen}
                isUpdating={isUpdating}
                isActiveOrderLoading={isActiveOrderLoading}
                updateStatus={updateStatus}
                setSelectedOrderId={setSelectedOrderId}
                onTriggerPrint={() => window.print()}
            />
        </div>
    )
}

export default Orders
