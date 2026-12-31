import { LoaderCircle } from 'lucide-react'

const LoadingButton = ({
  isLoading = false,
  loadingText = 'Please wait',
  children,
  className = '',
  type = 'button',
  disabled = false,
  ...props
}) => (
  <button
    type={type}
    disabled={disabled || isLoading}
    className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition disabled:cursor-wait disabled:opacity-70 ${className}`}
    {...props}
  >
    {isLoading && <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />}
    <span className="inline-flex items-center justify-center gap-2">
      {isLoading ? loadingText : children}
    </span>
  </button>
)

export default LoadingButton
