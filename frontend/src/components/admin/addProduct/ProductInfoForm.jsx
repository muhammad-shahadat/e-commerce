import React, { memo } from 'react'
import { Tag } from 'lucide-react'

const ProductInfoForm = ({
    title,
    base_price,
    discount_percent,
    description,
    onChange,
}) => {
    console.log('🟢 Rendered: ProductInfoForm') // Testing memoization

    return (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex items-center gap-2 mb-6 border-b pb-3 text-blue-600">
                <Tag size={20} />
                <h3 className="text-lg font-bold">Product Information</h3>
            </div>
            <div className="space-y-4">
                <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                        Product Title
                    </label>
                    <input
                        name="title"
                        value={title}
                        onChange={onChange}
                        className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g. Slim Fit Denim"
                    />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                            Base Price ($)
                        </label>
                        <input
                            type="number"
                            name="base_price"
                            value={base_price}
                            onChange={onChange}
                            className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none"
                            placeholder="0.00"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                            Discount (%)
                        </label>
                        <input
                            type="number"
                            name="discount_percent"
                            value={discount_percent}
                            onChange={onChange}
                            className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none"
                            placeholder="10"
                        />
                    </div>
                </div>
                <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                        Description
                    </label>
                    <textarea
                        name="description"
                        value={description}
                        onChange={onChange}
                        rows="4"
                        className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none"
                    />
                </div>
            </div>
        </div>
    )
}

export default memo(ProductInfoForm)
