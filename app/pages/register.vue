<template>
  <div class="register-container">
    <div class="register-card">
      <div class="card-header">
        <span class="logo-icon">✦</span>
        <h1>Sign up</h1>
      </div>

      <form @submit.prevent="handleRegister" class="register-form">
        <div v-if="errorMsg" class="error-banner">
          {{ errorMsg }}
        </div>

        <div v-if="successMsg" class="success-banner">
          {{ successMsg }}
        </div>

        <div class="form-group">
          <label for="username">Username</label>
          <input 
            type="text" 
            id="username" 
            v-model="username" 
            required 
            class="notion-input" 
            placeholder="Choose a username..."
          />
        </div>

        <div class="form-group">
          <label for="email">Email</label>
          <input 
            type="email" 
            id="email" 
            v-model="email" 
            required 
            class="notion-input" 
            placeholder="name@example.com"
          />
        </div>

        <div class="form-group">
          <label for="password">Password</label>
          <input 
            type="password" 
            id="password" 
            v-model="password" 
            required 
            class="notion-input" 
            placeholder="••••••••"
          />
        </div>

        <div class="form-group">
          <label for="confirmPassword">Confirm Password</label>
          <input 
            type="password" 
            id="confirmPassword" 
            v-model="confirmPassword" 
            required 
            class="notion-input" 
            placeholder="••••••••"
          />
        </div>

        <button type="submit" class="notion-btn-submit" :disabled="loading">
          {{ loading ? 'Creating account...' : 'Create Account' }}
        </button>
      </form>

      <div class="card-footer">
        <span>Already have an account? </span>
        <NuxtLink to="/login" class="link">Log in</NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

definePageMeta({
  layout: 'default'
})

const api = useApi()

const username = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const loading = ref(false)
const errorMsg = ref('')
const successMsg = ref('')

const handleRegister = async () => {
  if (password.value !== confirmPassword.value) {
    errorMsg.value = 'Passwords do not match.'
    return
  }

  loading.value = true
  errorMsg.value = ''
  successMsg.value = ''
  
  try {
    await api.post('/auth/register', {
      username: username.value,
      email: email.value,
      password: password.value
    })
    
    successMsg.value = 'Success! Redirecting to login...'
    setTimeout(() => {
      navigateTo('/login')
    }, 1500)
  } catch (err) {
    console.error(err)
    errorMsg.value = err.data?.detail || 'Registration failed.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.register-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background: var(--bg-primary);
}

.register-card {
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

.register-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-group label {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-secondary);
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

.success-banner {
  background: rgba(15, 123, 78, 0.1);
  border: 1px solid rgba(15, 123, 78, 0.2);
  border-radius: 4px;
  padding: 10px;
  color: #0f7b4e;
  font-size: 13px;
  text-align: center;
}
</style>
