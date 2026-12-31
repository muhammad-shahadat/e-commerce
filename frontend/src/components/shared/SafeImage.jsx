const fallbackImage =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800"><rect width="600" height="800" fill="#F3F4F6"/><path d="M220 260h160v280H220z" fill="none" stroke="#9CA3AF" stroke-width="18"/><circle cx="300" cy="335" r="50" fill="#9CA3AF"/></svg>',
  )

const SafeImage = ({ src, alt = '', fallback = fallbackImage, ...props }) => (
  <img
    {...props}
    src={src || fallback}
    alt={alt}
    onError={(event) => {
      event.currentTarget.onerror = null
      event.currentTarget.src = fallback
    }}
  />
)

export { fallbackImage }
export default SafeImage
