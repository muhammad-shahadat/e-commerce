import { Loader2 } from 'lucide-react'

import OrderTableRow from './OrderTableRow'
import OrderStatusBadge from './OrderStatusBadge'

{
    /*
     *here onOpenDetails actually store the handleOpenDetails method & isLoading store the isListLoading from parent page or component*/
}
const OrderTable = ({ orders, isLoading, onOpenDetails }) => {
    return (
        <>
        <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left border-collapse">
                <thead>
                    <tr className="bg-gray-50/70 border-b border-gray-100 text-gray-400 text-[11px] font-bold uppercase tracking-wider">
                        <th className="py-4 px-5">Preview</th>
                        <th className="py-4 px-4">Order ID / Date</th>
                        <th className="py-4 px-4">Customer Details</th>
                        <th className="py-4 px-4 text-center">Items</th>
                        <th className="py-4 px-4">Total Amount</th>
                        <th className="py-4 px-4 text-center">Status</th>
                        <th className="py-4 px-5 text-center">Actions</th>
                    </tr>
                </thead>
                <tbody className="text-sm divide-y divide-gray-100 text-gray-700">
                    {isLoading ? (
                        <tr>
                            <td colSpan="7" className="py-20 text-center">
                                <Loader2
                                    className="animate-spin text-blue-500 mx-auto"
                                    size={32}
                                />
                            </td>
                        </tr>
                    ) : orders.length === 0 ? (
                        <tr>
                            <td
                                colSpan="7"
                                className="py-20 text-center text-gray-400 text-xs"
                            >
                                No matching orders data available right now.
                            </td>
                        </tr>
                    ) : (
                        orders.map((order) => (
                            <OrderTableRow
                                key={order.id}
                                order={order}
                                onOpenDetails={onOpenDetails}
                            />
                        ))
                    )}
                </tbody>
            </table>
        </div>
        <div className="divide-y divide-gray-100 md:hidden">
            {isLoading ? (
                <div className="py-16 text-center">
                    <Loader2
                        className="animate-spin text-blue-500 mx-auto"
                        size={32}
                    />
                </div>
            ) : orders.length === 0 ? (
                <p className="py-16 text-center text-xs text-gray-400">
                    No matching orders data available right now.
                </p>
            ) : (
                orders.map((order) => (
                    <article key={order.id} className="flex gap-3 p-4">
                        {order.preview_image ? (
                            <img
                                src={order.preview_image}
                                alt=""
                                className="h-16 w-16 shrink-0 rounded-lg border border-gray-100 object-cover"
                            />
                        ) : (
                            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-gray-100 bg-gray-50 text-[10px] text-gray-400">
                                No image
                            </div>
                        )}
                        <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <p className="truncate font-mono text-xs font-bold text-blue-600">
                                        #{order.order_number || order.id.slice(0, 8)}
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-gray-400">
                                        {new Date(order.created_at).toLocaleDateString()}
                                    </p>
                                </div>
                                <OrderStatusBadge status={order.status} />
                            </div>
                            <p className="mt-2 truncate text-sm font-semibold text-gray-900">
                                {order.customer_name}
                            </p>
                            <p className="text-xs text-gray-500">
                                {order.customer_phone}
                            </p>
                            <div className="mt-2 flex items-center justify-between gap-2">
                                <div>
                                    <span className="font-bold text-gray-900">
                                        ${parseFloat(order.total).toFixed(2)}
                                    </span>
                                    <span className="ml-2 text-xs text-gray-500">
                                        {order.total_quantity} pcs
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => onOpenDetails(order.id)}
                                    className="min-h-11 rounded-lg border border-gray-200 px-3 text-xs font-semibold text-blue-600 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                >
                                    View order
                                </button>
                            </div>
                        </div>
                    </article>
                ))
            )}
        </div>
        </>
    )
}

export default OrderTable
