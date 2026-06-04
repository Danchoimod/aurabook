<template>
  <div class="forgot-container">
    <div class="forgot-card">
      <div class="card-header">
        <span class="logo-icon">🔑</span>
        <h1>Forgot Password</h1>
        <p class="subtitle">Enter your email to receive a 6-digit OTP verification code.</p>
      </div>

      <form @submit.prevent="handleForgotPassword" class="forgot-form">
        <div v-if="errorMsg" class="error-banner">
          {{ errorMsg }}
        </div>

        <div v-if="successMsg" class="success-banner">
          {{ successMsg }}
        </div>

        <div class="form-group">
          <label for="email">Email address</label>
          <input 
            type="email" 
            id="email" 
            v-model="email" 
            required 
            class="notion-input" 
            placeholder="name@example.com"
          />
        </div>

        <button type="submit" class="notion-btn-submit" :disabled="loading">
          {{ loading ? 'Sending OTP...' : 'Send Reset Code' }}
        </button>
      </form>

      <div class="card-footer">
        <NuxtLink to="/login" class="link">Back to Log in</NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

definePageMeta({
  layout: false
})

const api = useApi()

const email = ref('')
const loading = ref(false)
const errorMsg = ref('')
const successMsg = ref('')

const handleForgotPassword = async () => {
  loading.value = true
  errorMsg.value = ''
  successMsg.value = ''
  try {
    const res = await api.post('/auth/forgot-password', {
      email: email.value
    })
    successMsg.value = res?.message || 'Mã OTP đã được gửi thành công.'
    
    // Redirect to reset password after 1.5 seconds, prefilling email
    setTimeout(() => {
      navigateTo({
        path: '/reset-password',
        query: { email: email.value }
      })
    }, 1500)
  } catch (err) {
    console.error(err)
    errorMsg.value = err.data?.detail || 'Không thể gửi yêu cầu. Vui lòng kiểm tra lại email.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.forgot-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background: var(--bg-primary);
}

.forgot-card {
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
  font-size: 28px;
  font-weight: 700;
  color: var(--text-primary);
}

.subtitle {
  font-size: 14px;
  color: var(--text-secondary);
  margin-top: 8px;
  line-height: 1.4;
}

.forgot-form {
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
