import React, { memo } from 'react'
import { Package, Trash2 } from 'lucide-react'

const InventoryVariantsSection = ({
    hasVariants,
    setHasVariants,
    singleQuantity,
    variants,
    onChange,
    onAddVariant,
    onRemoveVariant,
    onUpdateVariantOption,
    onHandleVariantFieldChange,
}) => {
    console.log('🟢 Rendered: InventoryVariantsSection')

    return (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold flex items-center gap-2 text-blue-600">
                    <Package size={20} /> Inventory Management
                </h3>
                <label className="flex items-center cursor-pointer gap-2 bg-gray-50 px-3 py-2 rounded-lg border">
                    <span className="text-xs font-bold text-gray-600">
                        Enable Variants?
                    </span>
                    <input
                        type="checkbox"
                        checked={hasVariants}
                        onChange={(e) => setHasVariants(e.target.checked)}
                        className="w-4 h-4 accent-blue-600"
                    />
                </label>
            </div>

            {!hasVariants ? (
                <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                        Stock Quantity
                    </label>
                    <input
                        type="number"
                        name="single_quantity"
                        value={singleQuantity}
                        onChange={onChange}
                        className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-blue-300"
                        placeholder="How many items in stock?"
                    />
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="flex justify-end">
                        <button
                            onClick={onAddVariant}
                            className="text-xs font-bold bg-blue-50 text-blue-600 px-4 py-2 rounded-lg hover:bg-blue-100 transition-colors"
                        >
                            + Add New Variant
                        </button>
                    </div>
                    {variants.map((v, vIndex) => (
                        <div
                            key={vIndex}
                            className="p-4 border border-gray-200 bg-white rounded-xl relative shadow-sm"
                        >
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pr-10">
                                <input
                                    value={v.options[0]?.option_value || ''}
                                    onChange={(e) =>
                                        onUpdateVariantOption(
                                            vIndex,
                                            'Color',
                                            e.target.value,
                                        )
                                    }
                                    className="p-2 bg-gray-50 border border-gray-200 rounded-lg outline-none text-sm"
                                    placeholder="Color (Red)"
                                />
                                <input
                                    value={v.options[1]?.option_value || ''}
                                    onChange={(e) =>
                                        onUpdateVariantOption(
                                            vIndex,
                                            'Size',
                                            e.target.value,
                                        )
                                    }
                                    className="p-2 bg-gray-50 border border-gray-200 rounded-lg outline-none text-sm"
                                    placeholder="Size (e.g. XL)"
                                />
                                <input
                                    type="number"
                                    value={v.price_modifier}
                                    onChange={(e) =>
                                        onHandleVariantFieldChange(
                                            vIndex,
                                            'price_modifier',
                                            e.target.value,
                                        )
                                    }
                                    className="p-2 bg-gray-50 border border-gray-200 rounded-lg outline-none text-sm"
                                    placeholder="+ Price"
                                />
                                <input
                                    type="number"
                                    value={v.quantity}
                                    onChange={(e) =>
                                        onHandleVariantFieldChange(
                                            vIndex,
                                            'quantity',
                                            e.target.value,
                                        )
                                    }
                                    className="p-2 bg-gray-50 border border-gray-200 rounded-lg outline-none text-sm"
                                    placeholder="Stock"
                                />
                            </div>
                            <button
                                onClick={() => onRemoveVariant(vIndex)}
                                className="absolute top-1/2 -translate-y-1/2 right-3 text-red-400 hover:text-red-600 transition-colors"
                            >
                                <Trash2 size={20} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

export default memo(InventoryVariantsSection)
