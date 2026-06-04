import { ref } from 'vue'

export interface User {
  id: string
  username: string
  email: string
}

export const useAuth = () => {
  const user = useState<User | null>('auth_user', () => null)
  const token = useState<string | null>('auth_token', () => null)
  
  // Restore session from localStorage on client-side init
  if (import.meta.client && !user.value) {
    const savedUser = localStorage.getItem('aura_user')
    const savedToken = localStorage.getItem('aura_token')
    if (savedUser) user.value = JSON.parse(savedUser)
    if (savedToken) token.value = savedToken
  }

  const setSession = (newUser: User, newToken: string) => {
    user.value = newUser
    token.value = newToken
    if (import.meta.client) {
      localStorage.setItem('aura_user', JSON.stringify(newUser))
      localStorage.setItem('aura_token', newToken)
    }
  }

  const clearSession = () => {
    user.value = null
    token.value = null
    if (import.meta.client) {
      localStorage.removeItem('aura_user')
      localStorage.removeItem('aura_token')
    }
  }

  const isAuthenticated = computed(() => !!user.value)

  return {
    user,
    token,
    isAuthenticated,
    setSession,
    clearSession
  }
}

export const useApi = () => {
  const config = useRuntimeConfig()
  const auth = useAuth()
  
  const request = async <T = any>(path: string, options: any = {}): Promise<T> => {
    const apiBase = config.public.apiBase
    const url = `${apiBase}${path.startsWith('/') ? path : '/' + path}`
    
    // Add default headers
    options.headers = {
      ...options.headers,
    }

    if (auth.token.value) {
      options.headers['Authorization'] = `Bearer ${auth.token.value}`
    }

    // Set credentials option to include cookies for refresh tokens
    options.credentials = 'include'

    try {
      return await $fetch<T>(url, options)
    } catch (error: any) {
      // Handle token expiration / 401 unauthorized
      if (error.status === 401 && auth.token.value && path !== '/auth/refresh' && path !== '/auth/login') {
        try {
          // Attempt refresh
          const refreshRes = await $fetch<any>(`${apiBase}/auth/refresh`, {
            method: 'POST',
            credentials: 'include'
          })
          
          if (refreshRes && refreshRes.access_token) {
            // Update token
            auth.token.value = refreshRes.access_token
            if (import.meta.client) {
              localStorage.setItem('aura_token', refreshRes.access_token)
            }
            
            // Retry the original request
            options.headers['Authorization'] = `Bearer ${refreshRes.access_token}`
            return await $fetch<T>(url, options)
          }
        } catch (refreshErr) {
          // Refresh failed, clear session and redirect to login
          auth.clearSession()
          if (import.meta.client) {
            navigateTo('/login')
          }
          throw error
        }
      }
      throw error
    }
  }

  return {
    request,
    get: <T = any>(path: string, options: any = {}) => request<T>(path, { ...options, method: 'GET' }),
    post: <T = any>(path: string, body?: any, options: any = {}) => request<T>(path, { ...options, method: 'POST', body }),
    put: <T = any>(path: string, body?: any, options: any = {}) => request<T>(path, { ...options, method: 'PUT', body }),
    patch: <T = any>(path: string, body?: any, options: any = {}) => request<T>(path, { ...options, method: 'PATCH', body }),
    delete: <T = any>(path: string, options: any = {}) => request<T>(path, { ...options, method: 'DELETE' })
  }
}
