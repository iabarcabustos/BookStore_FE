import axios from 'axios'
import type { AxiosError } from 'axios'
import type { ApiError } from '../types/api.types'

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'https://localhost:7001',
  headers: { 'Content-Type': 'application/json' },
})

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiError>) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('accessToken')
    }
    return Promise.reject(error)
  },
)

export function extractApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data

    // Plain string array: ["Invalid email or password."]
    if (Array.isArray(data)) {
      const messages = data.filter((item): item is string => typeof item === 'string')
      if (messages.length > 0) return messages.join(' ')
    }

    if (data && typeof data === 'object') {
      // ProblemDetails with field errors — prefer these over the generic title
      const errors = (data as ApiError).errors
      if (errors) {
        const messages = Object.values(errors).flat().filter(Boolean)
        if (messages.length > 0) return messages.join(' ')
      }
      if ((data as ApiError).detail) return (data as ApiError).detail
      if ((data as ApiError).title) return (data as ApiError).title
    }

    return error.message
  }
  return 'An unexpected error occurred'
}
