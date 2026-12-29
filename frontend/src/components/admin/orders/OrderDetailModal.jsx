import React from 'react'
import {
    Calendar,
    Loader2,
    Mail,
    Phone,
    Printer,
    ShoppingBag,
    X,
} from 'lucide-react'

import OrderStatusBadge from './OrderStatusBadge'

const OrderDetailModal = ({
    activeOrderData,
    setIsModalOpen,
    setSelectedOrderId,
    isModalOpen,
    isActiveOrderLoading,
    isUpdating,
    updateStatus,
    onTriggerPrint,
}) => {
    if (!isModalOpen) return null

    return (
        <div className="fixed inset-0 bg-black/50 z-[99999] flex items-center justify-end animate-fade-in print:hidden">
            <div className="bg-white w-full max-w-2xl h-full flex flex-col shadow-2xl p-6 relative animate-in slide-in-from-right duration-200">
                {/* Modal Top Controls */}
                <div className="flex justify-between items-center border-b pb-4 mb-4">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">
                            Order Details{' '}
                            {activeOrderData && (
                                <span className="font-mono text-blue-600">
                                    #{activeOrderData.order.id.slice(0, 8)}
                                </span>
                            )}
                        </h2>
                        <p className="text-xs text-gray-400 mt-0.5">
                            Change shipping cycles and print official buyer logs
                        </p>
                    </div>
                    <button
                        onClick={() => {
                            setIsModalOpen(false)
                            setSelectedOrderId(null)
                        }}
                        className="text-gray-400 hover:text-gray-700 cursor-pointer p-1 rounded-lg hover:bg-gray-100"
                    >
                        <X size={22} />
                    </button>
                </div>

                {/* Modal Core Body Content */}
                <div className="flex-1 overflow-y-auto space-y-6 pr-1">
                    {isActiveOrderLoading ? (
                        <div className="py-20 text-center">
                            <Loader2
                                className="animate-spin text-blue-500 mx-auto"
                                size={28}
                            />
                        </div>
                    ) : !activeOrderData ? (
                        <p className="text-center text-xs text-red-500">
                            Failed to stream target order profile.
                        </p>
                    ) : (
                        <>
                            {/* Status Processing Control Block */}
                            <div className="p-4 bg-slate-50 border rounded-xl flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                                <div className="flex sm:flex-col">
                                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">
                                        Process Cycle Stage
                                    </label>

                                    <OrderStatusBadge
                                        status={activeOrderData.order?.status}
                                    />
                                </div>

                                <div className="flex items-center gap-2">
                                    <select
                                        value={activeOrderData.order.status}
                                        disabled={
                                            activeOrderData.order.status ===
                                                'completed' || isUpdating
                                        }
                                        onChange={(e) => {
                                            updateStatus({
                                                id: activeOrderData.order.id,
                                                status: e.target.value,
                                            })
                                        }}
                                        className="p-2 bg-white border border-gray-200 rounded-lg text-xs font-semibold outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="paid">Paid</option>
                                        <option value="shipped">Shipped</option>
                                        <option value="completed">
                                            Completed
                                        </option>
                                        <option value="cancelled">
                                            Cancelled
                                        </option>
                                    </select>

                                    <button
                                        onClick={onTriggerPrint}
                                        className="p-2 bg-blue-600 hover:bg-blue-700 text-white cursor-pointer rounded-lg font-medium flex items-center justify-center gap-1 text-xs transition-all shadow-xs"
                                    >
                                        <Printer size={15} />{' '}
                                        <span>Print Invoice</span>
                                    </button>
                                </div>
                            </div>

                            {/* Customer Core Grid Info */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="border p-3 rounded-xl bg-white space-y-2">
                                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider border-b pb-1">
                                        Buyer Details
                                    </h4>
                                    <p className="text-sm font-semibold flex items-center gap-2 text-gray-800">
                                        <ShoppingBag
                                            size={14}
                                            className="text-gray-400"
                                        />{' '}
                                        {activeOrderData.order.customer_name}
                                    </p>
                                    <p className="text-xs flex items-center gap-2 text-gray-500">
                                        <Mail
                                            size={14}
                                            className="text-gray-400"
                                        />{' '}
                                        {activeOrderData.order.customer_email}
                                    </p>
                                    <p className="text-xs flex items-center gap-2 text-gray-500">
                                        <Phone
                                            size={14}
                                            className="text-gray-400"
                                        />{' '}
                                        {activeOrderData.order.customer_phone}
                                    </p>
                                </div>

                                <div className="border p-3 rounded-xl bg-white space-y-2">
                                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider border-b pb-1">
                                        Logistics Info
                                    </h4>
                                    <p className="text-xs flex items-center gap-2 text-gray-500">
                                        <Calendar
                                            size={14}
                                            className="text-gray-400"
                                        />{' '}
                                        Created:{' '}
                                        {new Date(
                                            activeOrderData.order.created_at,
                                        ).toLocaleString()}
                                    </p>
                                    <p className="text-xs font-semibold text-gray-700 mt-1">
                                        Shipping Target Destination:
                                    </p>
                                    <p className="text-xs text-gray-500 leading-normal">
                                        {
                                            activeOrderData.order
                                                .shipping_address_line1
                                        }
                                        , {activeOrderData.order.shipping_city}{' '}
                                        -{' '}
                                        {
                                            activeOrderData.order
                                                .shipping_postal_code
                                        }
                                        ,{' '}
                                        {activeOrderData.order.shipping_country}
                                    </p>
                                </div>
                            </div>

                            {/* Order Line Items List Stack */}
                            <div className="space-y-3">
                                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                                    Line Items Ordered (
                                    {activeOrderData.order.total_items})
                                </h4>
                                <div className="divide-y border rounded-xl overflow-hidden bg-white">
                                    {activeOrderData.items?.map((item) => (
                                        <div
                                            key={item.item_id}
                                            className="p-3 flex gap-3 items-center hover:bg-gray-50/50 transition-all"
                                        >
                                            <img
                                                src={item.main_image}
                                                alt=""
                                                className="w-14 h-14 object-cover border rounded-lg bg-gray-50"
                                            />
                                            <div className="flex-1 min-w-0">
                                                <h5 className="text-sm font-semibold text-gray-900 truncate">
                                                    {item.product_title}
                                                </h5>
                                                <p className="text-[11px] text-gray-400 font-mono mt-0.5">
                                                    SKU: {item.final_sku}
                                                </p>
                                                <div className="flex gap-1.5 mt-1">
                                                    {item.variant_options?.map(
                                                        (opt) => (
                                                            <span
                                                                key={
                                                                    opt.option_name
                                                                }
                                                                className="bg-gray-100 text-gray-600 text-[10px] px-1.5 py-0.5 rounded font-medium"
                                                            >
                                                                {
                                                                    opt.option_name
                                                                }
                                                                :{' '}
                                                                {
                                                                    opt.option_value
                                                                }
                                                            </span>
                                                        ),
                                                    )}
                                                </div>
                                            </div>
                                            <div className="text-right whitespace-nowrap pl-2">
                                                <span className="text-xs font-bold text-gray-900 block">
                                                    $
                                                    {parseFloat(
                                                        item.subtotal,
                                                    ).toFixed(2)}
                                                </span>
                                                <span className="text-[11px] text-gray-400 block mt-0.5">
                                                    $
                                                    {parseFloat(
                                                        item.price,
                                                    ).toFixed(2)}{' '}
                                                    x {item.quantity}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Financial Sheet Breakdown Calculation */}
                            <div className="bg-gray-50 p-4 border rounded-xl flex justify-end">
                                <div className="w-64 space-y-2 text-xs">
                                    <div className="flex justify-between text-gray-500">
                                        <span>Items Subtotal:</span>
                                        <span>
                                            $
                                            {(
                                                parseFloat(
                                                    activeOrderData.order.total,
                                                ) -
                                                parseFloat(
                                                    activeOrderData.order
                                                        .shipping_charge,
                                                )
                                            ).toFixed(2)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-gray-500">
                                        <span>Shipping Cost:</span>
                                        <span>
                                            $
                                            {parseFloat(
                                                activeOrderData.order
                                                    .shipping_charge,
                                            ).toFixed(2)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-sm font-bold text-gray-900 border-t pt-2">
                                        <span>Charged Grand Total:</span>
                                        <span>
                                            $
                                            {parseFloat(
                                                activeOrderData.order.total,
                                            ).toFixed(2)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}

export default OrderDetailModal
