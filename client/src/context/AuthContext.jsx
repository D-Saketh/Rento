import { useCallback, useEffect, useMemo, useState } from 'react'
import { getCurrentUser, loginUser, registerUser } from '../api/auth.js'
import { getApiErrorMessage } from '../api/client.js'
import { AuthContext } from './authContext.js'

const tokenStorageKey = 'rento.token'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(() => Boolean(sessionStorage.getItem(tokenStorageKey)))
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    let active = true
    const token = sessionStorage.getItem(tokenStorageKey)

    if (!token) {
      return () => {
        active = false
      }
    }

    getCurrentUser()
      .then((currentUser) => {
        if (active) {
          setUser(currentUser)
          setAuthError('')
        }
      })
      .catch((error) => {
        if (!active) return

        if (error.response?.status === 401) {
          sessionStorage.removeItem(tokenStorageKey)
        } else {
          setAuthError(getApiErrorMessage(error, 'Could not restore your session.'))
        }
        setUser(null)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (credentials) => {
    setAuthError('')
    const result = await loginUser(credentials)
    sessionStorage.setItem(tokenStorageKey, result.token)
    setUser(result.user)
    return result
  }, [])

  const register = useCallback(async (details) => {
    setAuthError('')
    return registerUser(details)
  }, [])

  const logout = useCallback(() => {
    sessionStorage.removeItem(tokenStorageKey)
    setUser(null)
    setAuthError('')
  }, [])

  const value = useMemo(() => ({
    user,
    isLoading,
    authError,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout
  }), [user, isLoading, authError, login, register, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
