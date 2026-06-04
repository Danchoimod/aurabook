<template>
  <div class="login-container">
    <div class="login-card">
      <div class="card-header">
        <span class="logo-icon">📝</span>
        <h1>Log in</h1>
      </div>

      <form @submit.prevent="handleLogin" class="login-form">
        <div v-if="errorMsg" class="error-banner">
          {{ errorMsg }}
        </div>

        <div class="form-group">
          <label for="username">Username</label>
          <input 
            type="text" 
            id="username" 
            v-model="username" 
            required 
            class="notion-input" 
            placeholder="Enter your username..."
          />
        </div>

        <div class="form-group">
          <div class="label-row">
            <label for="password">Password</label>
            <NuxtLink to="/forgot-password" class="forgot-link">Forgot password?</NuxtLink>
          </div>
          <input 
            type="password" 
            id="password" 
            v-model="password" 
            required 
            class="notion-input" 
            placeholder="••••••••"
          />
        </div>

        <button type="submit" class="notion-btn-submit" :disabled="loading">
          {{ loading ? 'Logging in...' : 'Continue' }}
        </button>
      </form>

      <div class="card-footer">
        <span>Don't have an account? </span>
        <NuxtLink to="/register" class="link">Sign up</NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

definePageMeta({
  layout: false
})

const auth = useAuth()
const api = useApi()

const username = ref('')
const password = ref('')
const loading = ref(false)
const errorMsg = ref('')

const handleLogin = async () => {
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await api.post('/auth/login', {
      username: username.value,
      password: password.value
    })
    
    if (res && res.user && res.access_token) {
      auth.setSession(res.user, res.access_token)
      navigateTo('/')
    }
  } catch (err) {
    console.error(err)
    errorMsg.value = err.data?.detail || 'Username or password incorrect.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background: var(--bg-primary);
}

.login-card {
  width: 100%;
  max-width: 360px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.card-header {
  text-align: center;
}

.logo-icon {
  font-size: 48px;
  display: inline-block;
  margin-bottom: 12px;
}

h1 {
  font-size: 32px;
  font-weight: 700;
  color: var(--text-primary);
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.label-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.form-group label {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-secondary);
}

.forgot-link {
  font-size: 12px;
  color: var(--primary);
  text-decoration: none;
}

.forgot-link:hover {
  text-decoration: underline;
}

.notion-input {
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: 4px;
  padding: 8px 12px;
  color: var(--text-primary);
  outline: none;
  font-size: 14px;
}

.notion-input:focus {
  border-color: var(--primary);
}

.notion-btn-submit {
  background: var(--primary);
  color: white;
  border: none;
  border-radius: 4px;
  padding: 8px;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
}

.notion-btn-submit:hover {
  background: var(--primary-hover);
}

.card-footer {
  text-align: center;
  font-size: 14px;
  color: var(--text-secondary);
}

.link {
  color: var(--primary);
  text-decoration: none;
  font-weight: 600;
}

.link:hover {
  text-decoration: underline;
}

.error-banner {
  background: rgba(235, 87, 87, 0.1);
  border: 1px solid rgba(235, 87, 87, 0.2);
  border-radius: 4px;
  padding: 10px;
  color: #eb5757;
  font-size: 13px;
  text-align: center;
}
</style>
