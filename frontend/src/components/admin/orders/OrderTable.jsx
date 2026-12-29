import React from 'react'
import { Loader2 } from 'lucide-react'

import OrderTableRow from './OrderTableRow'

{
    /*
     *here onOpenDetails actually store the handleOpenDetails method & isLoading store the isListLoading from parent page or component*/
}
const OrderTable = ({ orders, isLoading, onOpenDetails }) => {
    return (
        <div className="overflow-x-auto">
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
    )
}

export default OrderTable
