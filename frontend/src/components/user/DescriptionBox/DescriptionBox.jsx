import { useState } from 'react'

const DescriptionBox = ({ description }) => {
  const [activeTab, setActiveTab] = useState('description')

  return (
    <section
      id="full-description"
      className="w-full scroll-mt-24 bg-white px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
    >
      <div className="max-w-7xl mx-auto">
        <div role="tablist" aria-label="Product information" className="flex items-center">
          <button
            type="button"
            role="tab"
            id="product-description-tab"
            aria-selected={activeTab === 'description'}
            aria-controls="product-information-panel"
            onClick={() => setActiveTab('description')}
            className={`min-h-11 rounded-t-xl border px-5 text-sm font-semibold transition sm:px-7 ${
              activeTab === 'description'
                ? 'z-10 -mb-px border-gray-200 border-b-white bg-white text-gray-900'
                : 'border-transparent bg-gray-50 text-gray-500 hover:text-gray-900'
            }`}
          >
            Description
          </button>
          <button
            type="button"
            role="tab"
            id="product-reviews-tab"
            aria-selected={activeTab === 'reviews'}
            aria-controls="product-information-panel"
            onClick={() => setActiveTab('reviews')}
            className={`min-h-11 rounded-t-xl border px-5 text-sm font-semibold transition sm:px-7 ${
              activeTab === 'reviews'
                ? 'z-10 -mb-px border-gray-200 border-b-white bg-white text-gray-900'
                : 'border-transparent bg-gray-50 text-gray-500 hover:text-gray-900'
            }`}
          >
            Reviews (0)
          </button>
        </div>

        <div
          id="product-information-panel"
          role="tabpanel"
          aria-labelledby={
            activeTab === 'description'
              ? 'product-description-tab'
              : 'product-reviews-tab'
          }
          className="min-h-48 rounded-b-2xl rounded-tr-2xl border border-gray-200 p-5 shadow-sm sm:p-8 lg:p-10"
        >
          {activeTab === 'description' ? (
            <div className="animate-in fade-in">
              <p className="whitespace-pre-line text-sm leading-7 text-gray-600 sm:text-base">
                {description ||
                  'No detailed description available for this product.'}
              </p>
            </div>
          ) : (
            <div className="animate-in fade-in">
              <p className="text-sm text-gray-500">
                Reviews coming soon! Our customers have not rated this product
                yet.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default DescriptionBox
