import React from 'react'
import { Eye } from 'lucide-react'

import OrderStatusBadge from './OrderStatusBadge'

const OrderTableRow = ({ order, onOpenDetails }) => {
    return (
        <>
            <tr
                key={order.id}
                className="hover:bg-gray-50/50 transition-colors"
            >
                <td className="py-3 px-5">
                    <img
                        src={order.preview_image}
                        alt="Preview"
                        className="w-12 h-12 object-cover rounded-lg border border-gray-100 shadow-2xs"
                    />
                </td>
                <td className="py-3 px-4">
                    <span className="font-mono text-xs font-bold text-blue-600 block">
                        #{order.id.slice(0, 8)}
                    </span>
                    <span className="text-[11px] text-gray-400 block mt-0.5">
                        {new Date(order.created_at).toLocaleDateString(
                            undefined,
                            {
                                dateStyle: 'medium',
                            },
                        )}
                    </span>
                </td>
                <td className="py-3 px-4">
                    <span className="font-semibold text-gray-900 block">
                        {order.customer_name}
                    </span>
                    <span className="text-xs text-gray-400 block mt-0.5">
                        {order.customer_phone}
                    </span>
                </td>
                <td className="py-3 px-4 text-center font-medium text-gray-800">
                    {order.total_quantity}{' '}
                    <span className="text-xs text-gray-400 font-normal">
                        pcs
                    </span>
                </td>
                <td className="py-3 px-4">
                    <span className="font-bold text-gray-900 block">
                        ${parseFloat(order.total).toFixed(2)}
                    </span>
                    <span className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded font-medium mt-0.5 inline-block">
                        {order.payment_method}
                    </span>
                </td>
                <td className="py-3 px-4">
                    <OrderStatusBadge status={order.status} />
                </td>
                <td className="py-3 px-5">
                    <div className="flex justify-center gap-1.5">
                        <button
                            onClick={() => onOpenDetails(order.id)}
                            type="button"
                            aria-label={`View order ${order.order_number || order.id.slice(0, 8)}`}
                            className="flex h-11 w-11 items-center justify-center text-gray-500 hover:text-blue-600 hover:bg-blue-50 cursor-pointer rounded-lg transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                            title="View and Edit Order"
                        >
                            <Eye size={18} />
                        </button>
                    </div>
                </td>
            </tr>
        </>
    )
}

export default OrderTableRow
