import LoadingButton from './LoadingButton'

export const QueryError = ({ message = 'Unable to load this content.', onRetry }) => (
  <div className="flex min-h-40 flex-col items-center justify-center rounded-2xl border border-red-100 bg-red-50 px-4 py-8 text-center" role="alert">
    <p className="text-sm font-medium text-red-700">{message}</p>
    {onRetry && (
      <LoadingButton
        type="button"
        onClick={onRetry}
        className="mt-4 border border-red-200 bg-white text-red-700 hover:border-red-300"
      >
        Try again
      </LoadingButton>
    )}
  </div>
)

export const QueryEmpty = ({ message = 'No results found.' }) => (
  <div className="flex min-h-40 items-center justify-center rounded-2xl border border-gray-100 bg-gray-50 px-4 py-8 text-center">
    <p className="text-sm text-gray-500">{message}</p>
  </div>
)
