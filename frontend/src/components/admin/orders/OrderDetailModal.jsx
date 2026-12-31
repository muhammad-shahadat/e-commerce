import { useEffect, useState } from 'react'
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
import { useDialogFocus } from '../../shared/useDialogFocus'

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
    const order = activeOrderData?.order
    const [adminNote, setAdminNote] = useState('')
    const [courierName, setCourierName] = useState('')
    const [courierTrackingId, setCourierTrackingId] = useState('')
    const closeModal = () => {
        setIsModalOpen(false)
        setSelectedOrderId(null)
    }
    const dialogRef = useDialogFocus({
        isOpen: isModalOpen,
        onClose: closeModal,
        preventClose: isUpdating,
    })

    useEffect(() => {
        setAdminNote(order?.admin_note || '')
        setCourierName(order?.courier_name || '')
        setCourierTrackingId(order?.courier_tracking_id || '')
    }, [
        order?.id,
        order?.updated_at,
        order?.admin_note,
        order?.courier_name,
        order?.courier_tracking_id,
    ])

    if (!isModalOpen) return null

    return (
        <div
            className="fixed inset-0 z-[99999] flex items-center justify-end bg-black/50 print:hidden"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !isUpdating) closeModal()
            }}
        >
            <section
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-label="Order details"
                tabIndex="-1"
                className="relative flex h-full w-full max-w-2xl flex-col bg-white p-4 shadow-2xl sm:p-6"
            >
                {/* Modal Top Controls */}
                <div className="flex justify-between items-center border-b pb-4 mb-4">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">
                            Order Details{' '}
                            {activeOrderData && (
                                <span className="font-mono text-blue-600">
                                    #{order.order_number || order.id.slice(0, 8)}
                                </span>
                            )}
                        </h2>
                        <p className="text-xs text-gray-400 mt-0.5">
                            Change shipping cycles and print official buyer logs
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={closeModal}
                        aria-label="Close order details"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-700"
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

                                    <OrderStatusBadge status={order?.status} />
                                </div>

                                <div className="flex items-center gap-2">
                                    <select
                                        value={order.status}
                                        disabled={
                                            order.status === 'completed' || isUpdating
                                        }
                                        onChange={(e) => {
                                            updateStatus({
                                                id: order.id,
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
                                    {order.total_quantity ?? order.total_items})
                                </h4>
                                <div className="divide-y border rounded-xl overflow-hidden bg-white">
                                    {activeOrderData.items?.map((item) => (
                                        <div
                                            key={item.item_id}
                                            className="p-3 flex gap-3 items-center hover:bg-gray-50/50 transition-all"
                                        >
                                            {item.main_image || item.image_url ? (
                                                <img
                                                    src={item.main_image || item.image_url}
                                                    alt={item.product_title_snapshot || item.product_title || 'Product'}
                                                    className="w-14 h-14 object-cover border rounded-lg bg-gray-50"
                                                />
                                            ) : (
                                                <div className="w-14 h-14 shrink-0 border rounded-lg bg-gray-50 flex items-center justify-center text-[10px] text-gray-400">
                                                    No image
                                                </div>
                                            )}
                                            <div className="flex-1 min-w-0">
                                                <h5 className="text-sm font-semibold text-gray-900 truncate">
                                                    {item.product_title_snapshot || item.product_title || item.product_name || 'Product'}
                                                </h5>
                                                <p className="text-[11px] text-gray-400 font-mono mt-0.5">
                                                    SKU: {item.sku_snapshot || item.final_sku || '—'}
                                                </p>
                                                <div className="flex gap-1.5 mt-1">
                                                    {(item.variant_options || [])
                                                        .map((opt) => (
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
                                                        ))}
                                                    {!item.variant_options?.length &&
                                                        item.variant_label_snapshot && (
                                                            <span className="text-[10px] text-gray-500">
                                                                {item.variant_label_snapshot}
                                                            </span>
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

                            <form
                                className="space-y-3 rounded-xl border bg-white p-4"
                                onSubmit={(event) => {
                                    event.preventDefault()
                                    updateStatus({
                                        id: order.id,
                                        admin_note: adminNote,
                                        courier_name: courierName,
                                        courier_tracking_id: courierTrackingId,
                                    })
                                }}
                            >
                                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                                    Fulfillment &amp; Admin Notes
                                </h4>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <label className="text-xs font-medium text-gray-600">
                                        Courier name
                                        <input
                                            value={courierName}
                                            onChange={(event) => setCourierName(event.target.value)}
                                            maxLength={100}
                                            className="mt-1 min-h-11 w-full rounded-lg border border-gray-200 px-3 text-sm"
                                        />
                                    </label>
                                    <label className="text-xs font-medium text-gray-600">
                                        Tracking ID
                                        <input
                                            value={courierTrackingId}
                                            onChange={(event) => setCourierTrackingId(event.target.value)}
                                            maxLength={120}
                                            className="mt-1 min-h-10 w-full rounded-lg border border-gray-200 px-3 text-sm"
                                        />
                                    </label>
                                </div>
                                <label className="block text-xs font-medium text-gray-600">
                                    Internal admin note
                                    <textarea
                                        value={adminNote}
                                        onChange={(event) => setAdminNote(event.target.value)}
                                        maxLength={10000}
                                        rows={3}
                                        className="mt-1 min-h-11 w-full rounded-lg border border-gray-200 p-3 text-sm"
                                    />
                                </label>
                                <button
                                    type="submit"
                                    disabled={isUpdating}
                                    className="min-h-11 rounded-lg bg-slate-800 px-4 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
                                >
                                    Save fulfillment details
                                </button>
                                <p className="text-xs text-gray-500">
                                    Inventory restored:{' '}
                                    <span className="font-semibold text-gray-700">
                                        {order.stock_restored ? 'Yes' : 'No'}
                                    </span>
                                </p>
                            </form>

                            {/* Financial Sheet Breakdown Calculation */}
                            <div className="bg-gray-50 p-4 border rounded-xl flex justify-end">
                                <div className="w-64 space-y-2 text-xs">
                                    <div className="flex justify-between text-gray-500">
                                        <span>Items Subtotal:</span>
                                        <span>
                                            $
                                            {parseFloat(order.subtotal ?? (Number(order.total) - Number(order.shipping_charge))).toFixed(2)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-gray-500">
                                        <span>Shipping Cost:</span>
                                        <span>
                                            $
                                            {parseFloat(
                                                order.shipping_charge,
                                            ).toFixed(2)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-sm font-bold text-gray-900 border-t pt-2">
                                        <span>Charged Grand Total:</span>
                                        <span>
                                            $
                                            {parseFloat(
                                                order.total,
                                            ).toFixed(2)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </section>
        </div>
    )
}

export default OrderDetailModal
