import React, { memo } from 'react'
import { ChevronDown } from 'lucide-react'

const CategorySelector = ({
    categories,
    isLoading,
    selectedChain,
    onCategoryChange,
}) => {
    console.log('🟢 Rendered: CategorySelector')

    const getSubCategories = (id) =>
        categories.filter((cat) => cat.parent_id === id)

    return (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4">
            <h3 className="text-lg font-bold flex items-center gap-2 text-blue-600">
                <ChevronDown size={20} /> Categories
            </h3>

            <div className="relative">
                <select
                    value={selectedChain[0] || ''}
                    onChange={(e) => onCategoryChange(0, e.target.value)}
                    disabled={isLoading}
                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none appearance-none focus:ring-2 focus:ring-blue-500 font-medium"
                >
                    {isLoading ? (
                        <option>Fetching categories...</option>
                    ) : (
                        <>
                            <option value="">Select Main Category</option>
                            {getSubCategories(null).map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                    {cat.name}
                                </option>
                            ))}
                        </>
                    )}
                </select>
            </div>
        </div>
    )
}

export default memo(CategorySelector)
