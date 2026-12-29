import React from 'react'
import { Search } from 'lucide-react'

const STATUS_OPTIONS = [
    '',
    'pending',
    'paid',
    'shipped',
    'completed',
    'cancelled',
]

{
    /* ekhane props object er sobgulo property k destructure kora hoyeche. */
}
const OrderFilters = ({
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    setPage,
}) => {
    return (
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4 items-center justify-between mb-6">
            <div className="relative w-full md:w-80">
                <Search
                    className="absolute left-3.5 top-3 text-gray-400"
                    size={18}
                />
                <input
                    type="text"
                    placeholder="Search Customer name, email, phone..."
                    value={searchQuery}
                    onChange={(e) => {
                        setSearchQuery(e.target.value)
                    }}
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50/80 border border-gray-200 rounded-xl outline-none text-sm focus:border-blue-500 focus:bg-white transition-all"
                />
            </div>

            <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
                {STATUS_OPTIONS.map((st) => (
                    <button
                        key={st}
                        onClick={() => {
                            setStatusFilter(st)
                            setPage(1)
                        }}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold border capitalize transition-all whitespace-nowrap cursor-pointer ${
                            statusFilter === st
                                ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                                : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                        }`}
                    >
                        {st === '' ? 'All Orders' : st}
                    </button>
                ))}
            </div>
        </div>
    )
}

export default OrderFilters
