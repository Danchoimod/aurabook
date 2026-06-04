<template>
  <div class="reset-container">
    <div class="reset-card">
      <div class="card-header">
        <span class="logo-icon">🔒</span>
        <h1>Reset Password</h1>
        <p class="subtitle">Enter the OTP sent to your email and your new password.</p>
      </div>

      <form @submit.prevent="handleResetPassword" class="reset-form">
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

        <div class="form-group">
          <label for="otp">OTP Verification Code</label>
          <input 
            type="text" 
            id="otp" 
            v-model="otp" 
            required 
            maxlength="6"
            class="notion-input otp-input" 
            placeholder="123456"
          />
        </div>

        <div class="form-group">
          <label for="newPassword">New Password</label>
          <input 
            type="password" 
            id="newPassword" 
            v-model="newPassword" 
            required 
            class="notion-input" 
            placeholder="••••••••"
          />
        </div>

        <div class="form-group">
          <label for="confirmPassword">Confirm New Password</label>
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
          {{ loading ? 'Resetting password...' : 'Reset Password' }}
        </button>
      </form>

      <div class="card-footer">
        <NuxtLink to="/login" class="link">Back to Log in</NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'

definePageMeta({
  layout: false
})

const route = useRoute()
const api = useApi()

const email = ref('')
const otp = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const loading = ref(false)
const errorMsg = ref('')
const successMsg = ref('')

onMounted(() => {
  if (route.query.email) {
    email.value = route.query.email
  }
})

const handleResetPassword = async () => {
  if (newPassword.value !== confirmPassword.value) {
    errorMsg.value = 'Mật khẩu mới không trùng khớp.'
    return
  }

  loading.value = true
  errorMsg.value = ''
  successMsg.value = ''
  try {
    const res = await api.post('/auth/reset-password', {
      email: email.value,
      otp: otp.value,
      new_password: newPassword.value
    })
    successMsg.value = res?.message || 'Đặt lại mật khẩu thành công!'
    
    // Redirect to login after 2 seconds
    setTimeout(() => {
      navigateTo('/login')
    }, 2000)
  } catch (err) {
    console.error(err)
    errorMsg.value = err.data?.detail || 'Không thể đặt lại mật khẩu. Vui lòng kiểm tra lại mã OTP.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.reset-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background: var(--bg-primary);
}

.reset-card {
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

.reset-form {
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

.otp-input {
  letter-spacing: 4px;
  font-family: monospace;
  font-size: 16px;
  text-align: center;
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
