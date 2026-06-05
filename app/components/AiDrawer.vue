<template>
  <!-- AI Drawer (Slide-out Sidebar) -->
  <aside class="ai-drawer" :class="{ 'open': isAiOpen }">
    <div class="ai-drawer-header">
      <div class="flex items-center gap-2">
        <Icon name="lucide:sparkles" class="text-purple-500 animate-pulse text-lg" />
        <h3 class="font-bold text-sm">Gemini AI Assistant</h3>
      </div>
      <button @click="isAiOpen = false" class="close-drawer-btn">
        <Icon name="lucide:x" />
      </button>
    </div>

    <!-- AI Chat Area -->
    <div class="ai-drawer-body">
      <!-- Quick actions with page content -->
      <div class="quick-ai-actions mb-4 p-3 bg-purple-500/5 rounded-lg border border-purple-500/10">
        <h4 class="text-xs font-semibold text-purple-300 mb-2">Hành động nhanh với trang hiện tại:</h4>
        <button 
          @click="analyzeCurrentPage" 
          class="w-full text-left text-xs bg-purple-600 text-white rounded p-2 flex items-center justify-center gap-1 font-medium hover:bg-purple-700 transition"
          :disabled="!noteId || aiLoading"
        >
          <Icon name="lucide:file-search" />
          <span>Phân tích nội dung trang này</span>
        </button>
      </div>

      <div ref="aiChatContainer" class="ai-messages space-y-4">
        <div 
          v-for="(msg, index) in aiMessages" 
          :key="index" 
          class="ai-msg-bubble"
          :class="msg.role"
        >
          <div 
            class="msg-content text-xs leading-relaxed prose-chat"
            v-html="renderMarkdown(msg.content)"
          ></div>
          <!-- Insert AI content as block action button -->
          <button 
            v-if="msg.role === 'model' && index > 0" 
            @click="insertAiResponseAsBlock(msg.content)" 
            class="insert-block-btn mt-2 text-[10px] text-purple-400 hover:text-purple-300 font-medium flex items-center gap-1"
          >
            <Icon name="lucide:plus" />
            <span>Thêm phản hồi này vào trang</span>
          </button>
        </div>
        
        <div v-if="aiLoading" class="ai-msg-bubble model loading">
          <span class="dot animate-bounce"></span>
          <span class="dot animate-bounce delay-75"></span>
          <span class="dot animate-bounce delay-150"></span>
        </div>
      </div>
    </div>

    <div class="ai-drawer-footer">
      <form @submit.prevent="sendAiMessage" class="flex gap-2 items-center">
        <textarea 
          v-model="aiInput" 
          placeholder="Hỏi Gemini về trang này..." 
          class="ai-chat-textarea flex-grow text-xs resize-none overflow-hidden"
          rows="1"
          @input="adjustTextareaHeight($event)"
          :disabled="aiLoading"
        ></textarea>
        <button type="submit" class="ai-send-btn flex-shrink-0" :disabled="aiLoading || !aiInput.trim()">
          <Icon name="lucide:send" />
        </button>
      </form>
    </div>
  </aside>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'

const props = defineProps({
  noteId: String,
  note: Object
})

const emit = defineEmits(['insert-response'])

const isAiOpen = useState('is_ai_open', () => false)
const api = useApi()

const aiInput = ref('')
const aiLoading = ref(false)
const aiChatContainer = ref(null)
const aiMessages = ref([
  { role: 'model', content: 'Xin chào! Tôi có thể giúp gì cho bạn? Bạn có thể bấm nút "Phân tích nội dung trang này" ở trên để nhờ tôi tóm tắt hoặc viết tiếp nội dung nhé!' }
])

const adjustTextareaHeight = (event) => {
  const element = event.target
  element.style.height = 'auto'
  element.style.height = element.scrollHeight + 'px'
}

const scrollToAiBottom = async () => {
  await nextTick()
  if (aiChatContainer.value) {
    aiChatContainer.value.scrollTop = aiChatContainer.value.scrollHeight
  }
}

const sendAiMessage = async () => {
  const text = aiInput.value.trim()
  if (!text || aiLoading.value) return

  aiLoading.value = true
  aiMessages.value.push({ role: 'user', content: text })
  aiInput.value = ''
  await scrollToAiBottom()

  try {
    const res = await api.post('/gemini/chat', {
      message: text
    })
    
    if (res && res.success) {
      aiMessages.value.push({ role: 'model', content: res.response })
    } else {
      aiMessages.value.push({ role: 'model', content: 'Không có phản hồi từ máy chủ AI.' })
    }
  } catch (err) {
    aiMessages.value.push({ role: 'model', content: 'Không thể kết nối đến máy chủ AI.' })
  } finally {
    aiLoading.value = false
    await scrollToAiBottom()
  }
}

const analyzeCurrentPage = async () => {
  if (!props.noteId || aiLoading.value) return
  
  aiLoading.value = true
  isAiOpen.value = true
  
  const pageContent = props.note.items.map(item => {
    return item.type === 'todo' ? `[${item.is_done ? 'x' : ' '}] ${item.content}` : item.content
  }).join('\n')

  const prompt = `Đây là nội dung trang ghi chú hiện tại của tôi.\nTiêu đề: ${props.note.title}\nNội dung:\n${pageContent}\nHãy phân tích nội dung trên và đưa ra tóm tắt ngắn gọn cùng với 3 gợi ý viết tiếp dưới dạng danh sách gạch đầu dòng.`
  
  aiMessages.value.push({ role: 'user', content: 'Hãy phân tích nội dung trang này giúp tôi.' })
  await scrollToAiBottom()

  try {
    const res = await api.post('/gemini/chat', {
      message: prompt
    })
    if (res && res.success) {
      aiMessages.value.push({ role: 'model', content: res.response })
    } else {
      aiMessages.value.push({ role: 'model', content: 'Phân tích thất bại.' })
    }
  } catch (err) {
    aiMessages.value.push({ role: 'model', content: 'Không thể kết nối tới dịch vụ AI.' })
  } finally {
    aiLoading.value = false
    await scrollToAiBottom()
  }
}

const insertAiResponseAsBlock = (content) => {
  emit('insert-response', content)
}

const renderMarkdown = (text) => {
  if (!text) return ''
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
  
  html = html.replace(/^### (.*$)/gim, '<h3 class="font-bold text-sm mt-2 mb-1 text-purple-600">$1</h3>')
  html = html.replace(/^## (.*$)/gim, '<h2 class="font-bold text-base mt-3 mb-1 text-purple-700">$1</h2>')
  html = html.replace(/^# (.*$)/gim, '<h1 class="font-bold text-lg mt-4 mb-2 text-purple-800">$1</h1>')
  html = html.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>')
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>')
  html = html.replace(/~~([^~]+)~~/g, '<del>$1</del>')
  html = html.replace(/`([^`]+)`/g, '<code class="bg-gray-100 dark:bg-gray-800 px-1 py-0.5 rounded text-red-500 font-mono text-xs">$1</code>')
  html = html.replace(/^\* (.*$)/gim, '<li class="ml-4 list-disc my-1">$1</li>')
  html = html.replace(/^- (.*$)/gim, '<li class="ml-4 list-disc my-1">$1</li>')
  html = html.replace(/\n/g, '<br>')
  return html
}
</script>
