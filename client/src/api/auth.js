import { apiClient } from './client.js'

export async function registerUser(details) {
  const response = await apiClient.post('/auth/register', details)
  return response.data
}

export async function loginUser(credentials) {
  const response = await apiClient.post('/auth/login', credentials)
  return response.data
}

export async function getCurrentUser() {
  const response = await apiClient.get('/auth/me')
  return response.data
}
