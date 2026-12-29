import React from 'react'
import { AlertCircle, CheckCircle2, Truck, XCircle } from 'lucide-react'

// স্ট্যাটাস কালার স্কিম ম্যাপিং (UI/UX এনহ্যান্সমেন্ট)
const STATUS_STYLES = {
    pending: {
        bg: 'bg-amber-50 text-amber-700 border-amber-200',
        icon: AlertCircle,
    },
    paid: {
        bg: 'bg-blue-50 text-blue-700 border-blue-200',
        icon: CheckCircle2,
    },
    shipped: {
        bg: 'bg-purple-50 text-purple-700 border-purple-200',
        icon: Truck,
    },
    completed: {
        bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        icon: CheckCircle2,
    },
    cancelled: {
        bg: 'bg-rose-50 text-rose-700 border-rose-200',
        icon: XCircle,
    },
}

{
    /**here status stores the order.status value. */
}
const OrderStatusBadge = ({ status }) => {
    const style = STATUS_STYLES[status] || STATUS_STYLES.pending
    const StatusIcon = style.icon
    return (
        <>
            <span
                className={`mx-auto flex items-center justify-center gap-1.5 px-2.5 py-1 text-xs font-bold border rounded-full w-28 capitalize ${style.bg}`}
            >
                <StatusIcon size={14} />
                {status}
            </span>
        </>
    )
}

export default OrderStatusBadge
