export const ProductGridSkeleton = ({ count = 8 }) => (
  <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4" aria-label="Loading products">
    {Array.from({ length: count }, (_, index) => (
      <div key={index} className="animate-pulse">
        <div className="aspect-[3/4] rounded-2xl bg-gray-100" />
        <div className="mt-3 h-3 w-1/3 rounded bg-gray-100" />
        <div className="mt-2 h-4 w-4/5 rounded bg-gray-100" />
        <div className="mt-3 h-4 w-1/2 rounded bg-gray-100" />
      </div>
    ))}
  </div>
)

export const ProductDetailSkeleton = () => (
  <div className="grid gap-8 lg:grid-cols-2 lg:gap-14" aria-label="Loading product">
    <div className="aspect-[4/5] animate-pulse rounded-2xl bg-gray-100" />
    <div className="animate-pulse space-y-5 pt-2">
      <div className="h-3 w-1/4 rounded bg-gray-100" />
      <div className="h-9 w-3/4 rounded bg-gray-100" />
      <div className="h-5 w-1/3 rounded bg-gray-100" />
      <div className="h-24 w-full rounded-xl bg-gray-100" />
      <div className="h-12 w-full rounded-xl bg-gray-100" />
    </div>
  </div>
)

export const TableSkeleton = ({ rows = 6 }) => (
  <div className="space-y-3" aria-label="Loading table">
    {Array.from({ length: rows }, (_, index) => (
      <div key={index} className="h-14 animate-pulse rounded-xl bg-gray-100" />
    ))}
  </div>
)
