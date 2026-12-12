import axios from 'axios'

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '/api')
  .replace(/\/+$/, '')

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    'Content-Type': 'application/json'
  }
})

apiClient.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('rento.token')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const responseData = error.response?.data
  const validationMessages = responseData?.errors
    ?.map((item) => item.message)
    .filter(Boolean)

  if (validationMessages?.length) {
    return validationMessages.join(' ')
  }

  return responseData?.message || error.message || fallback
}
