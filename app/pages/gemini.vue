<template>
  <div class="notion-chat-workspace flex flex-col h-screen overflow-hidden">
    <!-- Notion Topbar -->
    <header class="notion-topbar">
      <div class="topbar-left">
        <Icon name="lucide:bot" class="mr-1 text-purple-500" />
        <span class="breadcrumb-item">Workspace</span>
        <span class="breadcrumb-sep">/</span>
        <span class="breadcrumb-item active">Gemini AI Assistant</span>
        <span class="lock-icon">🔒 Direct Messages</span>
      </div>
      <div class="topbar-right">
        <button @click="clearChat" class="topbar-action-btn flex items-center gap-1 text-red-500">
          <Icon name="lucide:trash-2" />
          <span>Clear Chat</span>
        </button>
      </div>
    </header>

    <!-- Chat Workspace Body -->
    <div class="chat-body-container flex-grow flex flex-col overflow-hidden">
      <!-- Scrollable Message List -->
      <div ref="chatContainer" class="flex-grow overflow-y-auto px-6 py-8 space-y-8 flex flex-col items-center">
        <div class="chat-thread-width w-full max-w-3xl space-y-6">
          <div 
            v-for="(msg, idx) in messages" 
            :key="idx" 
            class="flex items-start gap-4"
          >
            <!-- Avatar -->
            <div class="msg-avatar flex-shrink-0">
              <span v-if="msg.role === 'model'" class="avatar-bot">🤖</span>
              <span v-else class="avatar-user">{{ auth.user.value?.username?.[0]?.toUpperCase() || 'U' }}</span>
            </div>

            <!-- Content Area -->
            <div class="flex-grow space-y-1">
              <div class="flex items-center gap-2">
                <span class="msg-author-name font-bold text-xs">{{ msg.role === 'model' ? 'Gemini AI' : auth.user.value?.username }}</span>
                <span class="msg-time text-[10px] text-gray-400">Today</span>
              </div>

              <!-- Message Text -->
              <div class="msg-bubble-content">
                <!-- Attached image if exists -->
                <div v-if="msg.role === 'user' && msg.image" class="mb-2 max-w-xs rounded overflow-hidden border border-white/20">
                  <img :src="msg.image" alt="Attached preview" class="w-full h-auto object-cover max-h-48" />
                </div>

                <!-- Markdown Content -->
                <div 
                  class="prose prose-light max-w-none text-sm leading-relaxed" 
                  v-html="renderMarkdown(msg.content)"
                ></div>
              </div>
            </div>
          </div>

          <!-- Typing Indicator -->
          <div v-if="sending" class="flex items-start gap-4">
            <div class="msg-avatar flex-shrink-0">
              <span class="avatar-bot">🤖</span>
            </div>
            <div class="flex-grow space-y-1">
              <div class="flex items-center gap-2">
                <span class="msg-author-name font-bold text-xs">Gemini AI</span>
                <span class="msg-time text-[10px] text-gray-400">typing...</span>
              </div>
              <div class="typing-loading flex gap-1 items-center py-2">
                <span class="dot animate-bounce"></span>
                <span class="dot animate-bounce delay-75"></span>
                <span class="dot animate-bounce delay-150"></span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Attachment Preview Box -->
      <div v-if="imagePreview" class="px-6 py-2 border-t border-gray-100 flex items-center justify-center bg-gray-50/50">
        <div class="w-full max-w-3xl flex items-center gap-4">
          <div class="relative w-16 h-16 rounded border border-gray-200 overflow-hidden bg-white">
            <img :src="imagePreview" alt="Upload preview" class="w-full h-full object-cover" />
            <button 
              @click="removeAttachment" 
              class="absolute top-1 right-1 bg-black/60 rounded-full w-5 h-5 flex items-center justify-center text-xs text-white"
            >
              &times;
            </button>
          </div>
          <div class="text-xs text-gray-400">
            Image ready to send with your message
          </div>
        </div>
      </div>

      <!-- Chat Bottom Input Bar -->
      <div class="px-6 py-6 border-t border-gray-100 flex justify-center bg-white">
        <div class="w-full max-w-3xl">
          <form @submit.prevent="sendMessage" class="notion-chat-form-box">
            <!-- Add image button -->
            <label class="notion-chat-attach-btn flex-shrink-0" title="Attach image">
              <input 
                type="file" 
                accept="image/*" 
                class="hidden" 
                @change="handleImageUpload"
              />
              <Icon name="lucide:image" class="text-lg text-gray-400 hover:text-gray-600" />
            </label>

            <!-- Text area -->
            <textarea 
              v-model="inputMsg" 
              placeholder="Ask Gemini AI anything..." 
              class="notion-chat-textarea flex-grow resize-none overflow-hidden"
              rows="1"
              @input="adjustTextareaHeight($event)"
            ></textarea>

            <!-- Send button -->
            <button type="submit" class="notion-chat-send-btn flex-shrink-0" :disabled="sending || (!inputMsg.trim() && !imagePreview)">
              <Icon name="lucide:send" />
            </button>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { Marked } from 'marked'

const auth = useAuth()
const api = useApi()

// Protect route
onMounted(() => {
  if (!auth.isAuthenticated.value) {
    navigateTo('/login')
  }
})

const messages = ref([
  {
    role: 'model',
    content: 'Xin chào! Tôi là Gemini AI Assistant. Tôi có thể giúp gì cho bạn hôm nay? Hãy nhập câu hỏi hoặc đính kèm ảnh cần phân tích để bắt đầu cuộc trò chuyện riêng nhé!'
  }
])

const inputMsg = ref('')
const sending = ref(false)
const chatContainer = ref(null)

// Image attachment states
const imageBase64 = ref(null)
const imageMimeType = ref('image/jpeg')
const imagePreview = ref(null)

const handleImageUpload = (event) => {
  const file = event.target.files[0]
  if (!file) return

  imageMimeType.value = file.type
  
  const reader = new FileReader()
  reader.onload = (e) => {
    imagePreview.value = e.target.result
    imageBase64.value = e.target.result.split(',')[1]
  }
  reader.readAsDataURL(file)
}

const removeAttachment = () => {
  imagePreview.value = null
  imageBase64.value = null
}

const markedInstance = new Marked()
const renderMarkdown = (text) => {
  try {
    return markedInstance.parse(text)
  } catch (err) {
    return text
  }
}

const scrollToBottom = async () => {
  await nextTick()
  if (chatContainer.value) {
    chatContainer.value.scrollTop = chatContainer.value.scrollHeight
  }
}

const sendMessage = async () => {
  const text = inputMsg.value.trim()
  const img = imagePreview.value
  
  if (!text && !img) return
  if (sending.value) return

  sending.value = true
  
  messages.value.push({
    role: 'user',
    content: text || 'Gửi kèm một ảnh để phân tích.',
    image: img
  })
  
  inputMsg.value = ''
  removeAttachment()
  await scrollToBottom()

  try {
    const res = await api.post('/gemini/chat', {
      message: text,
      image_base64: imageBase64.value,
      mime_type: imageMimeType.value
    })
    
    if (res && res.success) {
      messages.value.push({
        role: 'model',
        content: res.response
      })
    } else {
      messages.value.push({
        role: 'model',
        content: 'Xin lỗi, tôi đã gặp sự cố khi xử lý yêu cầu của bạn.'
      })
    }
  } catch (err) {
    console.error(err)
    messages.value.push({
      role: 'model',
      content: `❌ Lỗi: ${err.data?.detail || 'Không thể kết nối đến máy chủ AI.'}`
    })
  } finally {
    sending.value = false
    await scrollToBottom()
  }
}

const clearChat = () => {
  messages.value = [
    {
      role: 'model',
      content: 'Lịch sử chat đã được xóa. Tôi sẵn sàng cho câu hỏi mới!'
    }
  ]
}

const adjustTextareaHeight = (event) => {
  const element = event.target
  element.style.height = 'auto'
  element.style.height = element.scrollHeight + 'px'
}
</script>

<style scoped>
.notion-chat-workspace {
  background: var(--bg-primary);
  color: var(--text-primary);
}

/* Topbar Styles */
.notion-topbar {
  height: 45px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  border-bottom: 1px solid var(--border-color);
  font-size: 14px;
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 6px;
}

.breadcrumb-item {
  color: var(--text-secondary);
  font-weight: 500;
}

.breadcrumb-item.active {
  color: var(--text-primary);
  font-weight: 600;
}

.breadcrumb-sep {
  color: var(--text-muted);
}

.lock-icon {
  font-size: 11px;
  color: var(--text-secondary);
  background: var(--hover-bg);
  padding: 2px 6px;
  border-radius: 4px;
  margin-left: 10px;
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.topbar-action-btn {
  background: transparent;
  border: none;
  cursor: pointer;
  color: var(--text-secondary);
  font-size: 13px;
  padding: 4px 8px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
}

.topbar-action-btn:hover {
  background: var(--hover-bg);
  color: var(--text-primary);
}

/* Avatar Styles */
.msg-avatar {
  width: 28px;
  height: 28px;
  border-radius: 4px;
  overflow: hidden;
}

.avatar-bot {
  font-size: 18px;
  background: var(--hover-bg);
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
}

.avatar-user {
  font-size: 13px;
  font-weight: 700;
  background: #db2777;
  color: white;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
}

.msg-author-name {
  color: var(--text-primary);
}

/* Chat box input styling */
.notion-chat-form-box {
  display: flex;
  align-items: center;
  gap: 8px;
  border: 1px solid var(--border-color);
  background: var(--bg-secondary);
  border-radius: 8px;
  padding: 8px 12px;
}

.notion-chat-attach-btn {
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  display: inline-flex;
}

.notion-chat-attach-btn:hover {
  background: var(--hover-bg);
}

.notion-chat-textarea {
  border: none;
  background: transparent;
  outline: none;
  color: var(--text-primary);
  font-size: 14px;
  resize: none;
  font-family: var(--font-sans);
  padding: 4px 0;
}

.notion-chat-send-btn {
  background: transparent;
  border: none;
  color: var(--primary);
  cursor: pointer;
  padding: 6px;
  border-radius: 4px;
  display: inline-flex;
}

.notion-chat-send-btn:hover {
  background: var(--hover-bg);
}

.notion-chat-send-btn:disabled {
  color: var(--text-muted);
  cursor: not-allowed;
  background: transparent;
}

/* Loading dots */
.dot {
  width: 6px;
  height: 6px;
  background-color: var(--text-secondary);
  border-radius: 50%;
  display: inline-block;
}

.delay-75 {
  animation-delay: 0.1s;
}

.delay-150 {
  animation-delay: 0.2s;
}

.mr-1 {
  margin-right: 4px;
}

/* Formatting for markdown content */
:deep(.prose) {
  font-size: 14px;
  color: var(--text-primary);
}
:deep(.prose p) {
  margin-bottom: 8px;
}
:deep(.prose p:last-child) {
  margin-bottom: 0;
}
:deep(.prose ul) {
  list-style-type: disc;
  margin-left: 20px;
  margin-bottom: 8px;
}
:deep(.prose ol) {
  list-style-type: decimal;
  margin-left: 20px;
  margin-bottom: 8px;
}
:deep(.prose code) {
  background: var(--hover-bg);
  padding: 2px 4px;
  border-radius: 4px;
  font-family: monospace;
}
:deep(.prose pre) {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  padding: 12px;
  border-radius: 6px;
  overflow-x: auto;
  margin: 8px 0;
}
</style>
