import { apiClient } from './client.js'

export async function createBooking(details) {
  const response = await apiClient.post('/bookings', details)
  return response.data
}

export async function listMyBookings() {
  const response = await apiClient.get('/bookings/mine')
  return response.data.bookings
}

export async function listAllBookings() {
  const response = await apiClient.get('/bookings')
  return response.data.bookings
}

export async function cancelBooking(bookingId) {
  const response = await apiClient.patch(`/bookings/${encodeURIComponent(bookingId)}/cancel`)
  return response.data
}

export async function approveBooking(bookingId) {
  const response = await apiClient.patch(`/bookings/${encodeURIComponent(bookingId)}/approve`)
  return response.data
}

export async function rejectBooking(bookingId) {
  const response = await apiClient.patch(`/bookings/${encodeURIComponent(bookingId)}/reject`)
  return response.data
}

export async function completeBooking(bookingId) {
  const response = await apiClient.patch(`/bookings/${encodeURIComponent(bookingId)}/complete`)
  return response.data
}
