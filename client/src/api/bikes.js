import { apiClient } from './client.js'

export async function listApprovedBikes() {
  const response = await apiClient.get('/bikes')
  return response.data.bikes
}

export async function getApprovedBike(bikeId) {
  const response = await apiClient.get(`/bikes/${encodeURIComponent(bikeId)}`)
  return response.data.bike
}

export async function listMyBikes() {
  const response = await apiClient.get('/bikes/mine')
  return response.data.bikes
}

export async function createBike(details) {
  const response = await apiClient.post('/bikes', details)
  return response.data
}

export async function updateBike(bikeId, details) {
  const response = await apiClient.put(`/bikes/${encodeURIComponent(bikeId)}`, details)
  return response.data
}

export async function listPendingBikes() {
  const response = await apiClient.get('/bikes/pending')
  return response.data.bikes
}

export async function approveBike(bikeId) {
  const response = await apiClient.patch(`/bikes/${encodeURIComponent(bikeId)}/approve`)
  return response.data
}

export async function rejectBike(bikeId) {
  const response = await apiClient.patch(`/bikes/${encodeURIComponent(bikeId)}/reject`)
  return response.data
}
