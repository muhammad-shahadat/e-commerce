import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, ShoppingBag } from 'lucide-react'

import { getApiErrorMessage } from '../../api/api'
import LoadingButton from '../../components/shared/LoadingButton'
import { useAdminLogin, useGetAdmin, useGuestAdminLogin } from '../../hooks/useAuthQueries'

const Login = () => {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const location = useLocation()
  const loginMutation = useAdminLogin()
  const guestLoginMutation = useGuestAdminLogin()
  const { data: admin, isPending: isCheckingSession } = useGetAdmin()

  if (admin) {
    return <Navigate to="/admin" replace />
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    try {
      await loginMutation.mutateAsync({ identifier, password })
      navigateToAdmin()
    } catch (loginError) {
      setError(getApiErrorMessage(loginError))
    }
  }

  const navigateToAdmin = () => {
    const requestedPath = location.state?.from
    navigate(requestedPath && requestedPath.startsWith('/admin') ? requestedPath : '/admin', { replace: true })
  }

  const handleGuestLogin = async () => {
    setError('')

    try {
      await guestLoginMutation.mutateAsync()
      navigateToAdmin()
    } catch (loginError) {
      setError(getApiErrorMessage(loginError))
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-8 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
            <ShoppingBag size={20} />
          </span>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-gray-900">Admin sign in</h1>
          <p className="mt-2 text-sm text-gray-500">Sign in to manage the store.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="identifier" className="mb-2 block text-sm font-semibold text-gray-700">
              Email or username
            </label>
            <input
              id="identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              required
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              disabled={isCheckingSession || loginMutation.isPending || guestLoginMutation.isPending}
              className="h-11 w-full rounded-xl border border-gray-200 px-4 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-semibold text-gray-700">
              Password
            </label>
            <div className="relative">
              <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={isCheckingSession || loginMutation.isPending || guestLoginMutation.isPending}
                className="h-11 w-full rounded-xl border border-gray-200 pl-11 pr-12 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-50"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}

          <LoadingButton
            type="submit"
            isLoading={loginMutation.isPending}
            disabled={isCheckingSession || guestLoginMutation.isPending}
            loadingText="Signing in"
            className="w-full bg-blue-600 text-white hover:bg-blue-700"
          >
            Sign in
          </LoadingButton>
        </form>

        <LoadingButton
          type="button"
          onClick={handleGuestLogin}
          isLoading={guestLoginMutation.isPending}
          disabled={isCheckingSession || loginMutation.isPending}
          loadingText="Opening demo admin"
          className="mt-3 w-full border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
        >
          Login as guest admin
        </LoadingButton>
      </section>
    </main>
  )
}

export default Login
