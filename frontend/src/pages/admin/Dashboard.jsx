import { useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Boxes,
  ChartNoAxesCombined,
  Clock3,
  DollarSign,
  ExternalLink,
  Layers,
  Package,
  Search,
  ShoppingBag,
  Tags,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Link } from 'react-router-dom'

import { getApiErrorMessage } from '../../api/api'
import {
  useGetDashboardCharts,
  useGetDashboardStats,
  useGetLowStockWidget,
} from '../../hooks/useDashboardQueries'
import { useGetAdmin } from '../../hooks/useAuthQueries'
import { useGetSettings } from '../../hooks/useSettingsQueries'
import { formatCurrency } from '../../utils/formatCurrency'

const STATUS_COLORS = {
  completed: '#16A34A',
  paid: '#2563EB',
  pending: '#F59E0B',
  shipped: '#0EA5E9',
  cancelled: '#FF4433',
}
const DEFAULT_STATUS_COLOR = '#9CA3AF'

const StatCard = ({ label, value, detail, icon: Icon, tone }) => (
  <article className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-gray-500">
          {label}
        </p>
        <p className="mt-3 break-words text-2xl font-bold tracking-tight text-gray-900">
          {value}
        </p>
        <p className="mt-1 text-xs text-gray-500">{detail}</p>
      </div>
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        <Icon size={21} />
      </span>
    </div>
  </article>
)

const StatSkeleton = () => (
  <div className="animate-pulse rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
    <div className="h-3 w-24 rounded bg-gray-100" />
    <div className="mt-4 h-7 w-28 rounded bg-gray-100" />
    <div className="mt-3 h-3 w-20 rounded bg-gray-100" />
  </div>
)

const Panel = ({ children, className = '' }) => (
  <section
    className={`min-w-0 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6 ${className}`}
  >
    {children}
  </section>
)

const PanelTitle = ({ icon: Icon, children, tone = 'text-blue-600' }) => (
  <div className="mb-5 flex items-center gap-2.5">
    {Icon && <Icon size={19} className={tone} aria-hidden="true" />}
    <h2 className="text-base font-bold tracking-tight text-gray-900">{children}</h2>
  </div>
)

const ChartSkeleton = () => (
  <div className="h-64 animate-pulse rounded-xl bg-gray-50" aria-label="Loading chart" />
)

const ErrorNotice = ({ message, onRetry }) => (
  <div className="flex flex-col gap-3 rounded-xl border border-red-100 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
    <p className="text-sm text-red-700" role="alert">{message}</p>
    <button
      type="button"
      onClick={onRetry}
      className="min-h-11 shrink-0 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-700 transition hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
    >
      Try again
    </button>
  </div>
)

const getOrderCount = (row) =>
  Number(row.totalOrders ?? row.orderCount ?? row.orders ?? row.count ?? 0)

const DashboardOverview = () => {
  const [lowStockPage, setLowStockPage] = useState(1)
  const [lowStockSearch, setLowStockSearch] = useState('')
  const statsQuery = useGetDashboardStats()
  const chartsQuery = useGetDashboardCharts()
  const lowStockQuery = useGetLowStockWidget({
    page: lowStockPage,
    limit: 5,
    search: lowStockSearch,
  })
  const { data: admin } = useGetAdmin()
  const { data: settings } = useGetSettings()

  const stats = statsQuery.data
  const charts = chartsQuery.data
  const lowStockData = lowStockQuery.data
  const lowStockProducts = Array.isArray(lowStockData?.products)
    ? lowStockData.products
    : []
  const pagination = lowStockData?.pagination || {}

  const salesTrend = Array.isArray(charts?.salesTrend)
    ? charts.salesTrend.map((row) => ({
        ...row,
        totalSales: Number(row.totalSales ?? row.totalRevenue ?? row.sales ?? 0),
        totalOrders: Number(row.totalOrders ?? row.orderCount ?? row.orders ?? 0),
      }))
    : []
  const ordersByStatus = Array.isArray(charts?.ordersByStatus)
    ? charts.ordersByStatus
    : Array.isArray(charts?.orderStatusDistribution)
      ? charts.orderStatusDistribution
      : []
  const normalizedOrdersByStatus = ordersByStatus.map((row) => ({
    ...row,
    status: String(row.status || 'unknown'),
    totalOrders: getOrderCount(row),
  }))
  const topProducts = Array.isArray(charts?.topProducts)
    ? charts.topProducts
    : Array.isArray(charts?.topSellingProducts)
      ? charts.topSellingProducts
      : []
  const categoryDistribution = Array.isArray(charts?.categoryDistribution)
    ? charts.categoryDistribution
    : []

  const adminName = admin?.name || admin?.username || admin?.identifier || 'Admin'
  const formattedDate = new Intl.DateTimeFormat('en', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date())
  const customerSiteUrl =
    import.meta.env.VITE_CUSTOMER_SITE_URL || `${window.location.origin}/`

  const statCards = [
    {
      label: 'Total revenue',
      value: statsQuery.isError ? '—' : formatCurrency(stats?.totalRevenue, settings),
      detail: 'From completed and paid orders',
      icon: DollarSign,
      tone: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Total orders',
      value: statsQuery.isError ? '—' : Number(stats?.totalOrders || 0).toLocaleString(),
      detail: 'All-time order volume',
      icon: ShoppingBag,
      tone: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Products',
      value: statsQuery.isError ? '—' : Number(stats?.totalProducts || 0).toLocaleString(),
      detail: 'In your catalog',
      icon: Package,
      tone: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Categories',
      value: statsQuery.isError ? '—' : Number(stats?.totalCategories || 0).toLocaleString(),
      detail: 'Organizing your catalog',
      icon: Tags,
      tone: 'bg-violet-50 text-violet-600',
    },
    {
      label: 'Pending orders',
      value: statsQuery.isError ? '—' : Number(stats?.pendingOrders || 0).toLocaleString(),
      detail: 'Ready for your attention',
      icon: Clock3,
      tone: 'bg-amber-50 text-amber-600',
    },
  ]

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-6 sm:space-y-8">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-blue-600">{formattedDate}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            Welcome back, {adminName}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
            Here&apos;s a clear view of your store&apos;s performance and inventory.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link
            to="/admin/orders"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 transition hover:border-blue-600 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            View orders <ArrowRight size={16} />
          </Link>
          <a
            href={customerSiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Visit store <ExternalLink size={16} />
          </a>
        </div>
      </div>

      {statsQuery.isError && (
        <ErrorNotice
          message={getApiErrorMessage(statsQuery.error)}
          onRetry={() => statsQuery.refetch()}
        />
      )}
      {chartsQuery.isError && (
        <ErrorNotice
          message={getApiErrorMessage(chartsQuery.error)}
          onRetry={() => chartsQuery.refetch()}
        />
      )}
      {lowStockQuery.isError && (
        <ErrorNotice
          message={getApiErrorMessage(lowStockQuery.error)}
          onRetry={() => lowStockQuery.refetch()}
        />
      )}

      <section aria-label="Store statistics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {statsQuery.isPending
          ? Array.from({ length: 5 }, (_, index) => <StatSkeleton key={index} />)
          : statCards.map((stat) => <StatCard key={stat.label} {...stat} />)}
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <PanelTitle icon={ChartNoAxesCombined}>Sales over the last 7 days</PanelTitle>
          {chartsQuery.isPending ? (
            <ChartSkeleton />
          ) : salesTrend.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-xl bg-gray-50 px-4 text-center text-sm text-gray-500">
              No sales activity to display yet.
            </div>
          ) : (
            <div className="h-64 w-full text-xs sm:h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={salesTrend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="salesColor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                  <XAxis dataKey="date" tick={{ fill: '#6B7280' }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fill: '#6B7280' }} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #F3F4F6' }}
                    formatter={(value, name) => [
                      name === 'Sales' ? formatCurrency(value, settings) : value,
                      name,
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="totalSales"
                    name="Sales"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    fill="url(#salesColor)"
                  />
                  <Area
                    type="monotone"
                    dataKey="totalOrders"
                    name="Orders"
                    stroke="#93C5FD"
                    strokeWidth={2}
                    fill="transparent"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <Panel>
          <PanelTitle icon={Boxes}>Orders by status</PanelTitle>
          {chartsQuery.isPending ? (
            <ChartSkeleton />
          ) : normalizedOrdersByStatus.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-xl bg-gray-50 px-4 text-center text-sm text-gray-500">
              No order status data available.
            </div>
          ) : (
            <div className="h-64 w-full text-xs">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={normalizedOrdersByStatus}
                    cx="50%"
                    cy="45%"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={3}
                    dataKey="totalOrders"
                    nameKey="status"
                  >
                    {normalizedOrdersByStatus.map((entry, index) => (
                      <Cell
                        key={`${entry.status}-${index}`}
                        fill={STATUS_COLORS[entry.status.toLowerCase()] || DEFAULT_STATUS_COLOR}
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value} orders`, 'Volume']} />
                  <Legend verticalAlign="bottom" height={32} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>
      </div>

      <Panel>
        <PanelTitle icon={Layers}>Products by category</PanelTitle>
        {chartsQuery.isPending ? (
          <ChartSkeleton />
        ) : categoryDistribution.length === 0 ? (
          <div className="flex h-64 items-center justify-center rounded-xl bg-gray-50 px-4 text-center text-sm text-gray-500">
            No category data available.
          </div>
        ) : (
          <div className="h-64 w-full text-xs sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryDistribution} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
                <XAxis dataKey="categoryName" tick={{ fill: '#6B7280' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: '#6B7280' }} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #F3F4F6' }} />
                <Bar dataKey="totalProducts" name="Products" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Panel>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Panel>
          <PanelTitle icon={Award} tone="text-amber-500">Top products</PanelTitle>
          {chartsQuery.isPending ? (
            <div className="space-y-4" aria-label="Loading top products">
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="flex animate-pulse gap-3">
                  <div className="h-12 w-12 rounded-xl bg-gray-100" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-3 w-3/4 rounded bg-gray-100" />
                    <div className="h-3 w-1/3 rounded bg-gray-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : topProducts.length === 0 ? (
            <p className="rounded-xl bg-gray-50 px-4 py-10 text-center text-sm text-gray-500">
              No product sales to rank yet.
            </p>
          ) : (
            <div className="divide-y divide-gray-100">
              {topProducts.map((product) => (
                <div key={product.id || product.productId || product.slug} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={product.main_image || product.mainImage || ''}
                      alt={product.title || product.name || 'Product'}
                      className="h-12 w-12 shrink-0 rounded-xl border border-gray-100 bg-gray-50 object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-800">
                        {product.title || product.name || 'Untitled product'}
                      </p>
                      <p className="mt-1 truncate text-xs text-gray-500">
                        {product.slug ? `/${product.slug}` : 'Top-selling item'}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                    {Number(product.sold_count ?? product.soldCount ?? product.quantity ?? 0).toLocaleString()} sold
                  </span>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel className="xl:col-span-2">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <PanelTitle icon={AlertTriangle} tone="text-amber-500">Low-stock inventory</PanelTitle>
            <label className="relative block w-full sm:max-w-xs">
              <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
              <span className="sr-only">Search low-stock products</span>
              <input
                type="search"
                placeholder="Search products or SKU"
                value={lowStockSearch}
                onChange={(event) => {
                  setLowStockSearch(event.target.value)
                  setLowStockPage(1)
                }}
                className="min-h-11 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </label>
          </div>

          {lowStockQuery.isPending ? (
            <div className="space-y-3" aria-label="Loading low-stock inventory">
              {Array.from({ length: 3 }, (_, index) => (
                <div key={index} className="h-16 animate-pulse rounded-xl bg-gray-50" />
              ))}
            </div>
          ) : lowStockProducts.length === 0 ? (
            <div className="rounded-xl bg-gray-50 px-4 py-10 text-center">
              <p className="text-sm font-semibold text-gray-700">
                {lowStockSearch ? 'No matching low-stock products.' : 'Your inventory is looking healthy.'}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {lowStockSearch ? 'Try a different product name or SKU.' : 'Low-stock items will appear here.'}
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3 md:hidden">
                {lowStockProducts.map((product) => {
                  const price = Number(product.base_price) + Number(product.price_modifier || 0)
                  const quantity = Number(product.quantity || 0)
                  const discount = Number(product.discount_percent || 0)
                  return (
                    <article key={product.variant_id} className="rounded-xl border border-gray-100 p-4">
                      <div className="flex items-start gap-3">
                        <img
                          src={product.main_image_url || ''}
                          alt={product.product_title || 'Product'}
                          className="h-14 w-14 shrink-0 rounded-lg border border-gray-100 bg-gray-50 object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-gray-900">{product.product_title}</p>
                          <p className="mt-1 break-all text-xs text-gray-500">{product.variant_sku}</p>
                          {product.category_name && (
                            <p className="mt-1 text-xs text-gray-500">{product.category_name}</p>
                          )}
                        </div>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${quantity === 0 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
                          {quantity} left
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
                        <div className="flex flex-wrap gap-1.5">
                          {(Array.isArray(product.variant_options) ? product.variant_options : []).map((option, index) => (
                            <span key={`${option.option_name}-${index}`} className="rounded-md bg-gray-50 px-2 py-1 text-xs text-gray-600">
                              {option.option_name}: <span className="font-semibold text-gray-800">{option.option_value}</span>
                            </span>
                          ))}
                        </div>
                        <div className="flex items-center gap-2">
                          {discount > 0 && (
                            <span className="rounded-full bg-red-50 px-2 py-1 text-xs font-semibold text-[#FF4433]">
                              {discount}% off
                            </span>
                          )}
                          <span className="text-sm font-semibold text-gray-800">{formatCurrency(price, settings)}</span>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <caption className="sr-only">Products with low inventory</caption>
                  <thead>
                    <tr className="border-b border-gray-100 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      <th scope="col" className="py-3 pr-4">Product</th>
                      <th scope="col" className="px-3 py-3">Category &amp; options</th>
                      <th scope="col" className="px-3 py-3">Price</th>
                      <th scope="col" className="px-3 py-3">Discount</th>
                      <th scope="col" className="py-3 pl-3 text-right">Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {lowStockProducts.map((product) => {
                      const price = Number(product.base_price) + Number(product.price_modifier || 0)
                      const quantity = Number(product.quantity || 0)
                      const discount = Number(product.discount_percent || 0)
                      return (
                        <tr key={product.variant_id}>
                          <td className="py-3 pr-4">
                            <div className="flex min-w-0 items-center gap-3">
                              <img
                                src={product.main_image_url || ''}
                                alt=""
                                className="h-11 w-11 shrink-0 rounded-lg border border-gray-100 bg-gray-50 object-cover"
                              />
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-gray-800">{product.product_title}</p>
                                <p className="mt-1 truncate text-xs text-gray-500">{product.variant_sku}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <p className="text-gray-700">{product.category_name || 'Uncategorized'}</p>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {(Array.isArray(product.variant_options) ? product.variant_options : []).map((option, index) => (
                                <span key={`${option.option_name}-${index}`} className="text-xs text-gray-500">
                                  {index > 0 && ' · '}{option.option_name}: {option.option_value}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 font-medium text-gray-800">
                            {formatCurrency(price, settings)}
                          </td>
                          <td className="px-3 py-3">
                            {discount > 0 ? (
                              <span className="whitespace-nowrap rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-[#FF4433]">
                                {discount}% off
                              </span>
                            ) : (
                              <span className="text-gray-400">—</span>
                            )}
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <span className={`inline-flex min-h-8 items-center rounded-full px-2.5 text-xs font-semibold ${quantity === 0 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
                              {quantity} left
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {pagination.totalPages > 1 && (
            <div className="mt-4 flex flex-col gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-gray-500" aria-live="polite">
                Page {pagination.currentPage} of {pagination.totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!pagination.hasPrevious || lowStockQuery.isFetching}
                  onClick={() => setLowStockPage((page) => page - 1)}
                  className="min-h-11 flex-1 rounded-xl border border-gray-200 px-4 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!pagination.hasNext || lowStockQuery.isFetching}
                  onClick={() => setLowStockPage((page) => page + 1)}
                  className="min-h-11 flex-1 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </Panel>
      </div>
    </div>
  )
}

export default DashboardOverview
