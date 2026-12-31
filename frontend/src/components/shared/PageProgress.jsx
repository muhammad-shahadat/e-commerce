import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

const PageProgress = () => {
  const { pathname, search } = useLocation()
  const [active, setActive] = useState(false)

  useEffect(() => {
    setActive(true)
    const timer = window.setTimeout(() => setActive(false), 650)
    return () => window.clearTimeout(timer)
  }, [pathname, search])

  return (
    <div
      className={`fixed left-0 top-0 z-[1200] h-[3px] bg-blue-600 transition-all duration-500 ${
        active ? 'w-3/4 opacity-100' : 'w-0 opacity-0'
      }`}
      role="progressbar"
      aria-label="Page navigation progress"
    />
  )
}

export default PageProgress
