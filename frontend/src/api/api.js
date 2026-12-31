import axios from 'axios'

const api = axios.create({
    baseURL: import.meta.env.VITE_BACKEND_BASE_URL || 'http://localhost:4000',
    withCredentials: true, // browser sends cookie
})

export const getApiPayload = (response) => response?.data?.payload

export const getApiErrorMessage = (error) => {
    const status = error?.response?.status
    const message = error?.response?.data?.message

    if (message) return message
    if (status === 401) return 'Please sign in again.'
    if (status === 403)
        return 'You do not have permission to perform this action.'
    if (status === 409) return 'This update conflicts with existing data.'
    if (status === 422 || status === 400)
        return 'Please check the submitted information.'
    if (status === 429) return 'Too many requests. Please try again shortly.'
    if (status >= 500)
        return 'The server is temporarily unavailable. Please try again.'
    return 'Unable to complete the request.'
}

api.interceptors.response.use(
    (response) => response,
    (error) => {
        error.apiMessage = getApiErrorMessage(error)
        return Promise.reject(error)
    },
)

export default api
