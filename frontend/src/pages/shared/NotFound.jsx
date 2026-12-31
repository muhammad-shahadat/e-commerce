import { Link } from 'react-router-dom'

const NotFound = () => {
    return (
        <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10">
            <section className="w-full max-w-md text-center">
                <p className="text-sm font-semibold uppercase tracking-widest text-blue-600">
                    Error 404
                </p>
                <h1 className="mt-3 text-3xl font-bold text-gray-900">
                    Page not found
                </h1>
                <p className="mt-3 text-sm leading-6 text-gray-500">
                    The page you are looking for does not exist or may have been moved.
                </p>
                <Link
                    to="/"
                    className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2"
                >
                    Go to homepage
                </Link>
            </section>
        </main>
    )
}

export default NotFound
