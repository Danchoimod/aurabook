<template>
  <div class="notion-workspace flex flex-col h-screen overflow-hidden relative">
    <!-- Notion Topbar / Breadcrumbs -->
    <header class="notion-topbar">
      <div class="topbar-left">
        <Icon name="lucide:folder" class="mr-1 text-gray-400" />
        <span class="breadcrumb-item">Workspace</span>
        <span class="breadcrumb-sep">/</span>
        <span class="breadcrumb-item active">{{ note.title || 'Untitled' }}</span>
        <span class="lock-icon">
          <Icon name="lucide:lock" class="inline-block align-text-bottom mr-1 text-xs" />
          <span>Private</span>
        </span>
      </div>
      <div class="topbar-right">
        <span class="status-indicator">{{ saveStatus }}</span>
        <button @click="triggerSave" class="topbar-action-btn flex items-center gap-1">
          <Icon name="lucide:save" />
          <span>Save</span>
        </button>
        <span class="topbar-separator">|</span>
        <button @click="toggleAiDrawer" class="topbar-action-btn font-bold flex items-center gap-1 text-purple-600">
          <Icon name="lucide:sparkles" />
          <span>AI Analyze</span>
        </button>
        <button @click="deleteCurrentNote" class="topbar-action-btn text-red-500 flex items-center gap-1">
          <Icon name="lucide:trash-2" />
          <span>Delete</span>
        </button>
      </div>
    </header>

    <!-- Main Workspace Layout with Side-by-Side Editor & AI Drawer -->
    <div class="flex-grow flex overflow-hidden relative">
      <!-- Editor Area -->
      <div class="workspace-body flex-grow overflow-y-auto px-10 md:px-20 transition-all duration-300">
        <div class="editor-container mx-auto">
          <!-- If note is loaded -->
          <div v-if="noteId" class="note-editor" @paste="handlePaste">
            <div class="page-cover-spacer"></div>

            <!-- Page Icon -->
            <div class="page-icon-container">
              <Icon name="lucide:file-text" class="page-icon text-gray-300" />
            </div>

            <!-- Title Input -->
            <input 
              type="text" 
              v-model="note.title" 
              @input="handleAutoSave" 
              class="notion-input-title" 
              placeholder="Untitled"
            />

            <!-- Notion Block List -->
            <div class="notion-blocks-container">
              <div 
                v-for="(item, idx) in note.items" 
                :key="idx" 
                class="notion-block-group"
              >
                <!-- Move block controls -->
                <div class="block-move-actions flex flex-col mr-1">
                  <button @click.stop="moveBlockUp(idx)" class="move-btn-arrow" :disabled="idx === 0" title="Di chuyển lên">
                    <Icon name="lucide:chevron-up" class="text-[10px]" />
                  </button>
                  <button @click.stop="moveBlockDown(idx)" class="move-btn-arrow" :disabled="idx === note.items.length - 1" title="Di chuyển xuống">
                    <Icon name="lucide:chevron-down" class="text-[10px]" />
                  </button>
                </div>

                <!-- Todo Block -->
                <div v-if="item.type === 'todo'" class="notion-block block-todo">
                  <input 
                    type="checkbox" 
                    v-model="item.is_done" 
                    @change="handleAutoSave"
                    class="notion-checkbox"
                  />
                  <div 
                    :id="`block-${idx}`"
                    contenteditable="true"
                    @input="item.content = $event.target.innerHTML; handleAutoSave()"
                    @mouseup="handleTextSelection($event, idx)"
                    @keyup="handleTextSelection($event, idx)"
                    placeholder="To-do" 
                    class="notion-block-content outline-none"
                    :class="{ 'done': item.is_done }"
                    v-html="item.content"
                  ></div>
                </div>

                <!-- Image Block -->
                <div v-else-if="item.type === 'image'" @click="activeBlockIdx = idx" class="notion-block block-image my-2 relative group w-full flex justify-center bg-gray-50/50 dark:bg-gray-900/30 p-2 rounded border border-dashed border-gray-200 dark:border-gray-800">
                  <div class="relative max-w-full">
                    <img :src="item.content" alt="Uploaded Image" class="max-h-[350px] object-contain rounded shadow-sm" />
                    <!-- Trash Button -->
                    <button 
                      @click="removeImageBlock(idx, item.content)" 
                      class="absolute top-2 right-2 bg-red-600 hover:bg-red-700 text-white rounded-full p-1.5 shadow-md flex items-center justify-center transition" 
                      title="Xóa hình ảnh"
                    >
                      <Icon name="lucide:trash-2" class="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <!-- Text Block -->
                <div v-else class="notion-block block-text">
                  <Icon name="lucide:grip-vertical" class="text-block-bullet" />
                  <div 
                    :id="`block-${idx}`"
                    contenteditable="true"
                    @input="item.content = $event.target.innerHTML; handleAutoSave()"
                    @mouseup="handleTextSelection($event, idx)"
                    @keyup="handleTextSelection($event, idx)"
                    placeholder="Type '/' for commands or start writing..." 
                    class="notion-block-content outline-none min-h-[28px]"
                    v-html="item.content"
                  ></div>
                </div>

                <!-- Delete block button -->
                <button @click="removeBlock(idx)" class="delete-block-btn" title="Delete block">
                  <Icon name="lucide:x" />
                </button>
              </div>

              <!-- Block Controls / Add block -->
              <div class="add-block-controls">
                <button @click="addBlock('text')" class="add-block-btn flex items-center gap-1">
                  <Icon name="lucide:plus" />
                  <span>Add Text Block</span>
                </button>
                <button @click="addBlock('todo')" class="add-block-btn flex items-center gap-1">
                  <Icon name="lucide:plus" />
                  <span>Add To-do List</span>
                </button>
                
                <!-- Add Image Button -->
                <input 
                  type="file" 
                  ref="imageFileInput" 
                  accept="image/*" 
                  @change="handleImageFileChange" 
                  style="display: none" 
                />
                <button @click="triggerImageUpload" class="add-block-btn flex items-center gap-1">
                  <Icon name="lucide:image" class="text-blue-500" />
                  <span>Add Image</span>
                </button>
              </div>
            </div>
          </div>



          <!-- If no note selected (Default Landing Page) -->
          <div v-else class="no-note-selected flex flex-col items-center justify-center h-full py-20 text-center">
            <div class="avatar-large">M</div>
            <h2 class="text-2xl font-bold mt-4 mb-2">Welcome to your Notion</h2>
            <p class="text-gray-400 max-w-sm mb-6">Bấm vào các trang ghi chú ở cột bên trái hoặc tạo trang mới ngay để bắt đầu ghi lại ý tưởng của bạn.</p>
            <button @click="createNewPage" class="notion-btn notion-btn-primary flex items-center gap-2">
              <Icon name="lucide:plus" />
              <span>Tạo trang mới</span>
            </button>
          </div>
        </div>
      </div>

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
    </div>

    <!-- Floating Action Button (FAB) for AI Sidebar Toggle -->
    <button 
      @click="toggleAiDrawer" 
      class="ai-fab-btn" 
      title="Mở trợ lý AI Gemini"
    >
      <Icon name="lucide:sparkles" class="text-xl" />
    </button>

    <!-- Floating Notion Selection Toolbar -->
    <div 
      v-if="showSelectionToolbar" 
      id="notion-selection-toolbar"
      :style="selectionToolbarStyle"
      class="notion-floating-toolbar"
    >
      <div v-if="aiStage === 'menu'" class="toolbar-menu-content">
        <!-- Style selector & formatting row -->
        <div class="toolbar-row flex items-center justify-between px-2 py-1.5 border-b border-[var(--border-color)]">
          <button class="style-dropdown-btn flex items-center gap-1 text-xs font-semibold py-1 px-2 hover:bg-[var(--hover-bg)] rounded text-[var(--text-primary)]">
            <Icon name="lucide:type" class="w-3.5 h-3.5" />
            <span>Normal Text</span>
            <Icon name="lucide:chevron-right" class="w-3 h-3 text-[var(--text-muted)]" />
          </button>
          
          <div class="formatting-actions flex items-center gap-0.5">
            <button @mousedown.prevent="applyFormatting('bold')" class="format-btn" title="Bold (B)">
              <Icon name="lucide:bold" class="w-3.5 h-3.5 text-blue-500" />
            </button>
            <button @mousedown.prevent="applyFormatting('italic')" class="format-btn" title="Italic (I)">
              <Icon name="lucide:italic" class="w-3.5 h-3.5" />
            </button>
            <button @mousedown.prevent="applyFormatting('underline')" class="format-btn" title="Underline (U)">
              <Icon name="lucide:underline" class="w-3.5 h-3.5" />
            </button>
            <button @mousedown.prevent="applyFormatting('strike')" class="format-btn" title="Strikethrough">
              <span class="text-xs font-bold font-serif leading-none text-[var(--text-primary)]">Tx</span>
            </button>
          </div>
        </div>

        <!-- Formatting options row 2 -->
        <div class="toolbar-row flex items-center gap-1 px-2 py-1 border-b border-[var(--border-color)]">
          <button @mousedown.prevent="applyFormatting('link')" class="format-icon-btn" title="Link">
            <Icon name="lucide:link" class="w-3.5 h-3.5" />
          </button>
          <button @mousedown.prevent="applyFormatting('strike')" class="format-icon-btn" title="Strikethrough">
            <Icon name="lucide:strikethrough" class="w-3.5 h-3.5" />
          </button>
          <button @mousedown.prevent="applyFormatting('code')" class="format-icon-btn" title="Code">
            <Icon name="lucide:code" class="w-3.5 h-3.5" />
          </button>
          <button class="format-icon-btn" title="Math Equation">
            <span class="text-xs font-serif leading-none">√X</span>
          </button>
          <button class="format-icon-btn" title="More">
            <Icon name="lucide:more-horizontal" class="w-3.5 h-3.5" />
          </button>
        </div>

        <!-- Row 3: Comment, react -->
        <div class="toolbar-row flex items-center gap-1.5 px-3 py-1.5 border-b border-[var(--border-color)] text-xs text-[var(--text-secondary)]">
          <button class="flex items-center gap-1 hover:bg-[var(--hover-bg)] py-1 px-1.5 rounded">
            <Icon name="lucide:message-square" class="w-3.5 h-3.5" />
            <span>Comment</span>
          </button>
          <button class="flex items-center gap-1 hover:bg-[var(--hover-bg)] py-1 px-1.5 rounded">
            <Icon name="lucide:smile" class="w-3.5 h-3.5" />
          </button>
          <button class="flex items-center gap-1 hover:bg-[var(--hover-bg)] py-1 px-1.5 rounded ml-auto">
            <Icon name="lucide:message-square-plus" class="w-3.5 h-3.5" />
          </button>
        </div>

        <!-- AI Skills section -->
        <div class="skills-section p-2 border-b border-[var(--border-color)]">
          <div class="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)] px-2 mb-1">
            <span>Skills</span>
            <Icon name="lucide:sliders" class="w-3 h-3" />
          </div>
          <div class="skills-list max-h-48 overflow-y-auto">
            <button @mousedown.prevent="runAiSelectionCommand('improve')" class="skill-item flex items-center gap-2 w-full text-left text-xs py-1.5 px-2 hover:bg-[var(--hover-bg)] rounded text-[var(--text-primary)]">
              <Icon name="lucide:sparkles" class="w-3.5 h-3.5 text-purple-500" />
              <span>Improve writing</span>
            </button>
            <button @mousedown.prevent="runAiSelectionCommand('proofread')" class="skill-item flex items-center gap-2 w-full text-left text-xs py-1.5 px-2 hover:bg-[var(--hover-bg)] rounded text-[var(--text-primary)]">
              <Icon name="lucide:check-check" class="w-3.5 h-3.5 text-emerald-500" />
              <span>Proofread</span>
            </button>
            <button @mousedown.prevent="runAiSelectionCommand('explain')" class="skill-item flex items-center gap-2 w-full text-left text-xs py-1.5 px-2 hover:bg-[var(--hover-bg)] rounded text-[var(--text-primary)]">
              <Icon name="lucide:help-circle" class="w-3.5 h-3.5 text-blue-500" />
              <span>Explain</span>
            </button>
          </div>
        </div>

        <!-- Edit with AI Input -->
        <div class="custom-prompt-container p-2 flex items-center gap-1.5 bg-[var(--bg-secondary)]">
          <input 
            ref="customPromptInputRef"
            type="text" 
            v-model="customAiPrompt" 
            @keydown.enter.prevent="runAiSelectionCommand('custom', customAiPrompt)"
            placeholder="Edit with AI..." 
            class="custom-prompt-input text-xs flex-grow"
          />
          <span class="text-[9px] text-[var(--text-muted)] bg-[var(--hover-bg)] px-1 py-0.5 rounded border border-[var(--border-color)]">Alt+↑+E</span>
        </div>
      </div>

      <!-- AI loading state -->
      <div v-else-if="aiStage === 'loading'" class="ai-loading-container w-72 flex flex-col overflow-hidden">
        <!-- Progress Bar at top of popup -->
        <div class="ai-progress-bar">
          <div class="ai-progress-bar-fill"></div>
        </div>
        
        <div class="p-4 flex flex-col gap-3">
          <div class="flex items-center gap-1.5 text-xs font-semibold text-purple-600">
            <Icon name="lucide:sparkles" class="w-4 h-4 text-purple-500 animate-spin" />
            <span>Gemini is writing...</span>
          </div>
          
          <!-- Pulsing Shimmer Text Skeletons -->
          <div class="skeleton-lines space-y-2.5">
            <div class="skeleton-line w-full h-3 bg-gray-200 dark:bg-gray-800 rounded"></div>
            <div class="skeleton-line w-[90%] h-3 bg-gray-200 dark:bg-gray-800 rounded"></div>
            <div class="skeleton-line w-[70%] h-3 bg-gray-200 dark:bg-gray-800 rounded"></div>
          </div>
        </div>
      </div>

      <!-- AI result display state -->
      <div v-else-if="aiStage === 'result'" class="ai-result-container p-3 w-72 flex flex-col gap-2.5">
        <div class="flex items-center justify-between pb-1.5 border-b border-[var(--border-color)]">
          <div class="flex items-center gap-1 text-xs font-semibold text-purple-600">
            <Icon name="lucide:sparkles" class="w-3.5 h-3.5" />
            <span>AI Suggestion</span>
          </div>
          <button @click="aiStage = 'menu'" class="text-[var(--text-muted)] hover:text-[var(--text-primary)]">
            <Icon name="lucide:arrow-left" class="w-3.5 h-3.5" />
          </button>
        </div>
        
        <div class="ai-suggestion-box max-h-36 overflow-y-auto p-2 text-xs bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded leading-relaxed text-[var(--text-primary)]">
          {{ aiResult }}
        </div>
        
        <div class="action-buttons flex items-center justify-between gap-2 text-xs">
          <button @mousedown.prevent="acceptAiReplace" class="action-btn replace-btn flex items-center justify-center gap-1 flex-1 py-1.5 bg-purple-600 text-white rounded font-medium hover:bg-purple-700">
            <Icon name="lucide:check" class="w-3.5 h-3.5" />
            <span>Replace</span>
          </button>
          <button @mousedown.prevent="acceptAiInsert" class="action-btn insert-btn flex items-center justify-center gap-1 flex-1 py-1.5 border border-[var(--border-color)] rounded font-medium hover:bg-[var(--hover-bg)] text-[var(--text-primary)]">
            <Icon name="lucide:corner-right-down" class="w-3.5 h-3.5" />
            <span>Insert</span>
          </button>
          <button @mousedown.prevent="showSelectionToolbar = false" class="action-btn discard-btn flex items-center justify-center gap-1 py-1.5 px-2.5 border border-red-200 text-red-500 rounded font-medium hover:bg-red-50 dark:hover:bg-red-950/20 dark:border-red-900/50">
            <Icon name="lucide:trash-2" class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'

const auth = useAuth()
const api = useApi()

// Shared states matching default layout
const notesList = useState('shared_notes', () => [])
const currentNoteId = useState('current_note_id', () => null)

const noteId = ref(null)
const note = ref({
  title: '',
  order: 0,
  items: []
})

const saveStatus = ref('All changes saved')
let autoSaveTimeout = null

// AI Drawer States
const isAiOpen = useState('is_ai_open', () => false)
const aiInput = ref('')
const aiLoading = ref(false)
const aiChatContainer = ref(null)
const aiMessages = ref([
  { role: 'model', content: 'Xin chào! Tôi có thể giúp gì cho bạn? Bạn có thể bấm nút "Phân tích nội dung trang này" ở trên để nhờ tôi tóm tắt hoặc viết tiếp nội dung nhé!' }
])

const toggleAiDrawer = () => {
  isAiOpen.value = !isAiOpen.value
}

// Fetch user notes list on mount
const loadNotesList = async () => {
  if (!auth.user.value) return
  try {
    const res = await api.get(`/notes/user/${auth.user.value.id}`)
    notesList.value = res || []
    
    // Automatically select the first note if none selected
    if (notesList.value.length > 0 && !currentNoteId.value) {
      currentNoteId.value = notesList.value[0].id || notesList.value[0]._id
    }
  } catch (err) {
    console.error(err)
  }
}

const adjustAllTextareas = async () => {
  await nextTick()
  if (import.meta.client) {
    const textareas = document.querySelectorAll('.notion-block-content')
    textareas.forEach(el => {
      if (el.tagName === 'TEXTAREA') {
        el.style.height = 'auto'
        el.style.height = el.scrollHeight + 'px'
      }
    })
  }
}

// Load detail when noteId changes
const loadNoteDetail = async (id) => {
  if (!id) return
  try {
    const detail = await api.get(`/notes/${id}`)
    noteId.value = id
    note.value = {
      title: detail.title || '',
      order: detail.order || 0,
      items: (detail.items || []).map(it => ({
        type: it.type,
        content: unescapeHtml(convertMarkdownToHtml(it.content)),
        is_done: it.is_done,
        order: it.order
      }))
    }
  } catch (err) {
    console.error(err)
  }
}

// Protect route and load data
onMounted(() => {
  if (!auth.isAuthenticated.value) {
    navigateTo('/login')
  } else {
    loadNotesList()
  }
  document.addEventListener('mousedown', closeToolbar)
  document.addEventListener('keydown', handleGlobalKeyDown)
})

onUnmounted(() => {
  document.removeEventListener('mousedown', closeToolbar)
  document.removeEventListener('keydown', handleGlobalKeyDown)
})

// Watch for selected note changes - IMMEDIATE flag fixes loading on startup!
watch(currentNoteId, (newId) => {
  if (newId) {
    loadNoteDetail(newId)
  } else {
    noteId.value = null
    note.value = { title: '', order: 0, items: [] }
  }
}, { immediate: true })

const createNewPage = async () => {
  if (!auth.user.value) return
  try {
    const newNote = {
      title: 'New page',
      owner_id: auth.user.value.id,
      order: notesList.value.length,
      items: [
        { type: 'text', content: 'Bắt đầu viết nội dung tại đây...', is_done: false, order: 0 }
      ]
    }
    const created = await api.post('/notes/', newNote)
    await loadNotesList()
    currentNoteId.value = created.id || created._id
  } catch (err) {
    console.error(err)
  }
}

const addBlock = (type) => {
  note.value.items.push({
    type,
    content: '',
    is_done: false,
    order: note.value.items.length
  })
  handleAutoSave()
}

const removeBlock = (index) => {
  note.value.items.splice(index, 1)
  note.value.items.forEach((item, idx) => {
    item.order = idx
  })
  handleAutoSave()
}

const moveBlockUp = (index) => {
  if (index === 0) return
  const item = note.value.items.splice(index, 1)[0]
  note.value.items.splice(index - 1, 0, item)
  note.value.items.forEach((it, idx) => {
    it.order = idx
  })
  triggerSave()
}

const moveBlockDown = (index) => {
  if (index === note.value.items.length - 1) return
  const item = note.value.items.splice(index, 1)[0]
  note.value.items.splice(index + 1, 0, item)
  note.value.items.forEach((it, idx) => {
    it.order = idx
  })
  triggerSave()
}

const triggerSave = async () => {
  if (!noteId.value) return
  saveStatus.value = 'Saving...'
  try {
    const payload = {
      title: note.value.title,
      order: note.value.order,
      items: note.value.items
    }
    await api.put(`/notes/${noteId.value}`, payload)
    saveStatus.value = 'All changes saved'
    
    // Refresh sidebar list title reactive updates
    const idx = notesList.value.findIndex(n => (n.id || n._id) === noteId.value)
    if (idx !== -1) {
      notesList.value[idx].title = note.value.title
    }
  } catch (err) {
    console.error(err)
    saveStatus.value = 'Failed to save'
  }
}

const handleAutoSave = () => {
  saveStatus.value = 'Typing...'
  clearTimeout(autoSaveTimeout)
  autoSaveTimeout = setTimeout(() => {
    triggerSave()
  }, 1000)
}

const deleteCurrentNote = async () => {
  if (!noteId.value) return
  if (confirm('Bạn có chắc chắn muốn xóa trang này?')) {
    try {
      await api.delete(`/notes/${noteId.value}`)
      noteId.value = null
      currentNoteId.value = null
      await loadNotesList()
    } catch (err) {
      console.error(err)
    }
  }
}

const adjustTextareaHeight = (event) => {
  const element = event.target
  element.style.height = 'auto'
  element.style.height = element.scrollHeight + 'px'
}

// Text Selection & AI Toolbar States
const showSelectionToolbar = ref(false)
const selectionToolbarStyle = ref({ top: '0px', left: '0px' })
const selectedText = ref('')
const selectedBlockIndex = ref(null)
const selectedStart = ref(0)
const selectedEnd = ref(0)
const customAiPrompt = ref('')
const aiResult = ref('')
const aiRunning = ref(false)
const aiStage = ref('menu') // 'menu' | 'loading' | 'result'
const customPromptInputRef = ref(null)
const savedRange = ref(null)

const handleTextSelection = (event, blockIdx) => {
  setTimeout(() => {
    const selection = window.getSelection()
    if (selection && selection.rangeCount > 0) {
      const text = selection.toString()
      if (text.trim().length > 0) {
        selectedText.value = text
        selectedBlockIndex.value = blockIdx
        
        // Save cloned range
        savedRange.value = selection.getRangeAt(0).cloneRange()
        
        const range = selection.getRangeAt(0)
        const rect = range.getBoundingClientRect()
        
        if (rect && rect.width > 0 && rect.height > 0) {
          selectionToolbarStyle.value = {
            position: 'fixed',
            top: `${rect.top - 12}px`,
            left: `${rect.left + rect.width / 2}px`,
            transform: 'translate(-50%, -100%)',
            zIndex: 9999
          }
          
          aiStage.value = 'menu'
          aiResult.value = ''
          customAiPrompt.value = ''
          showSelectionToolbar.value = true
        }
      }
    }
  }, 10)
}

const applyFormatting = (format) => {
  if (format === 'bold') {
    document.execCommand('bold', false)
  } else if (format === 'italic') {
    document.execCommand('italic', false)
  } else if (format === 'underline') {
    document.execCommand('underline', false)
  } else if (format === 'strike') {
    document.execCommand('strikeThrough', false)
  } else if (format === 'code') {
    const selection = window.getSelection()
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0)
      const codeNode = document.createElement('code')
      codeNode.className = 'bg-gray-100 dark:bg-gray-800 px-1 py-0.5 rounded text-red-500 font-mono text-xs'
      codeNode.textContent = range.toString()
      range.deleteContents()
      range.insertNode(codeNode)
    }
  } else if (format === 'link') {
    const url = prompt('Enter URL:')
    if (url) {
      document.execCommand('createLink', false, url)
    }
  }
  
  // Update model content manually for the active block
  if (selectedBlockIndex.value !== null) {
    const blockEl = document.getElementById(`block-${selectedBlockIndex.value}`)
    if (blockEl) {
      note.value.items[selectedBlockIndex.value].content = blockEl.innerHTML
      handleAutoSave()
    }
  }
  
  showSelectionToolbar.value = false
}

const runAiSelectionCommand = async (commandType, customText = '') => {
  const textToProcess = (savedRange.value ? savedRange.value.toString() : '') || selectedText.value
  if (!textToProcess) return
  
  aiStage.value = 'loading'
  aiRunning.value = true
  
  let promptText = ''
  if (commandType === 'improve') {
    promptText = `Hãy cải thiện văn bản sau để chuyên nghiệp và trôi chảy hơn, chỉ trả về văn bản đã cải thiện:\n"${textToProcess}"`
  } else if (commandType === 'proofread') {
    promptText = `Hãy sửa lỗi chính tả và ngữ pháp trong văn bản sau, giữ nguyên ý nghĩa cốt lõi và chỉ trả về văn bản đã sửa:\n"${textToProcess}"`
  } else if (commandType === 'explain') {
    promptText = `Giải thích ngắn gọn ý nghĩa của đoạn văn bản sau bằng 1-2 câu:\n"${textToProcess}"`
  } else if (commandType === 'custom') {
    promptText = `Thực hiện yêu cầu sau trên văn bản: "${customText}".\nVăn bản gốc:\n"${textToProcess}"\nChỉ trả về văn bản kết quả sau khi thực hiện yêu cầu.`
  }
  
  try {
    const res = await api.post('/gemini/chat', {
      message: promptText
    })
    
    if (res && res.success) {
      aiResult.value = res.response
      aiStage.value = 'result'
    } else {
      aiResult.value = 'Có lỗi xảy ra khi xử lý yêu cầu AI.'
      aiStage.value = 'result'
    }
  } catch (err) {
    console.error(err)
    aiResult.value = 'Không thể kết nối đến máy chủ AI.'
    aiStage.value = 'result'
  } finally {
    aiRunning.value = false
  }
}

const acceptAiReplace = () => {
  const range = savedRange.value
  if (range) {
    range.deleteContents()
    
    // Parse markdown to HTML nodes and insert them
    const container = document.createElement('div')
    container.innerHTML = convertMarkdownToHtml(aiResult.value)
    
    const fragment = document.createDocumentFragment()
    while (container.firstChild) {
      fragment.appendChild(container.firstChild)
    }
    range.insertNode(fragment)
    
    if (selectedBlockIndex.value !== null) {
      const blockEl = document.getElementById(`block-${selectedBlockIndex.value}`)
      if (blockEl) {
        note.value.items[selectedBlockIndex.value].content = blockEl.innerHTML
        handleAutoSave()
      }
    }
  } else if (selectedBlockIndex.value !== null) {
    note.value.items[selectedBlockIndex.value].content = convertMarkdownToHtml(aiResult.value)
    handleAutoSave()
  }
  showSelectionToolbar.value = false
  savedRange.value = null
}

const acceptAiInsert = () => {
  if (selectedBlockIndex.value === null) return
  note.value.items.splice(selectedBlockIndex.value + 1, 0, {
    type: 'text',
    content: convertMarkdownToHtml(aiResult.value),
    is_done: false,
    order: selectedBlockIndex.value + 1
  })
  
  note.value.items.forEach((it, idx) => {
    it.order = idx
  })
  
  handleAutoSave()
  showSelectionToolbar.value = false
}

const handleGlobalKeyDown = (e) => {
  if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'e') {
    if (showSelectionToolbar.value) {
      e.preventDefault()
      nextTick(() => {
        if (customPromptInputRef.value) {
          customPromptInputRef.value.focus()
        }
      })
    }
  }
}

const closeToolbar = (e) => {
  const toolbarEl = document.getElementById('notion-selection-toolbar')
  if (toolbarEl && toolbarEl.contains(e.target)) {
    return
  }
  showSelectionToolbar.value = false
  
  // Clear active block only when clicking outside all block components
  const isClickInsideBlock = e.target.closest('.notion-block') || e.target.closest('.add-block-controls')
  if (!isClickInsideBlock) {
    activeBlockIdx.value = null
  }
}

const activeBlockIdx = ref(null)

const focusBlock = async (idx) => {
  activeBlockIdx.value = idx
  await nextTick()
  const blockEl = document.querySelector(`.notion-block-group:nth-child(${idx + 1}) .notion-block-content`)
  if (blockEl) {
    blockEl.focus()
    // Trigger textarea height adjust if it is a textarea
    if (blockEl.tagName === 'TEXTAREA') {
      blockEl.style.height = 'auto'
      blockEl.style.height = blockEl.scrollHeight + 'px'
    }
  }
}

const unescapeHtml = (text) => {
  if (!text) return ''
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

const convertMarkdownToHtml = (text) => {
  if (!text) return ''
  let html = text
  
  // Convert markdown to HTML tags - DO NOT ESCAPE < or > for note blocks!
  html = html.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>')
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>')
  html = html.replace(/~~([^~]+)~~/g, '<del>$1</del>')
  html = html.replace(/`([^`]+)`/g, '<code class="bg-gray-100 dark:bg-gray-800 px-1 py-0.5 rounded text-red-500 font-mono text-xs">$1</code>')
  
  return html
}

const renderMarkdown = (text) => {
  if (!text) return ''
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
  
  // Headers: ### Header
  html = html.replace(/^### (.*$)/gim, '<h3 class="font-bold text-sm mt-2 mb-1 text-purple-600">$1</h3>')
  html = html.replace(/^## (.*$)/gim, '<h2 class="font-bold text-base mt-3 mb-1 text-purple-700">$1</h2>')
  html = html.replace(/^# (.*$)/gim, '<h1 class="font-bold text-lg mt-4 mb-2 text-purple-800">$1</h1>')
  
  // Bold-italic: ***text***
  html = html.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>')
  // Bold: **text**
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  // Italic: *text*
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>')
  // Strikethrough: ~~text~~
  html = html.replace(/~~([^~]+)~~/g, '<del>$1</del>')
  // Code: `text`
  html = html.replace(/`([^`]+)`/g, '<code class="bg-gray-100 dark:bg-gray-800 px-1 py-0.5 rounded text-red-500 font-mono text-xs">$1</code>')
  
  // Bullet lists: * Item or - Item
  html = html.replace(/^\* (.*$)/gim, '<li class="ml-4 list-disc my-1">$1</li>')
  html = html.replace(/^- (.*$)/gim, '<li class="ml-4 list-disc my-1">$1</li>')
  
  // Newlines to br
  html = html.replace(/\n/g, '<br>')
  
  return html
}

// AI Helper Functions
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
  if (!noteId.value || aiLoading.value) return
  
  aiLoading.value = true
  isAiOpen.value = true
  
  // Format current page content to send to AI
  const pageContent = note.value.items.map(item => {
    return item.type === 'todo' ? `[${item.is_done ? 'x' : ' '}] ${item.content}` : item.content
  }).join('\n')

  const prompt = `Đây là nội dung trang ghi chú hiện tại của tôi.\nTiêu đề: ${note.value.title}\nNội dung:\n${pageContent}\nHãy phân tích nội dung trên và đưa ra tóm tắt ngắn gọn cùng với 3 gợi ý viết tiếp dưới dạng danh sách gạch đầu dòng.`
  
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
  note.value.items.push({
    type: 'text',
    content: convertMarkdownToHtml(content),
    is_done: false,
    order: note.value.items.length
  })
  handleAutoSave()
}

const handlePaste = async (event) => {
  const clipboardItems = event.clipboardData?.items
  if (!clipboardItems) return

  for (let i = 0; i < clipboardItems.length; i++) {
    const item = clipboardItems[i]
    if (item.type.indexOf('image') !== -1) {
      // It's an image! Prevent default paste
      event.preventDefault()
      const file = item.getAsFile()
      if (!file) continue

      saveStatus.value = 'Uploading image...'
      
      try {
        const formData = new FormData()
        formData.append('file', file)

        const res = await api.post('/storage/upload', formData)
        
        if (res && res.file_url) {
          // Success! Add image block
          const newBlock = {
            type: 'image',
            content: res.file_url,
            is_done: false,
            order: note.value.items.length
          }
          
          let insertIndex = note.value.items.length
          if (activeBlockIdx.value !== null) {
            insertIndex = activeBlockIdx.value + 1
          }
          
          note.value.items.splice(insertIndex, 0, newBlock)
          
          // Re-index orders
          note.value.items.forEach((it, idx) => {
            it.order = idx
          })
          
          await triggerSave()
          saveStatus.value = 'Image pasted successfully'
        }
      } catch (err) {
        console.error(err)
        saveStatus.value = 'Failed to upload image'
      }
    }
  }
}

const removeImageBlock = async (index, fileUrl) => {
  // 1. Remove from local list
  note.value.items.splice(index, 1)
  note.value.items.forEach((item, idx) => {
    item.order = idx
  })
  
  // 2. Auto save
  await triggerSave()
  
  // 3. Delete from GCS in background
  try {
    await api.delete(`/storage/delete?file_url=${encodeURIComponent(fileUrl)}`)
  } catch (err) {
    console.error("Failed to delete file from GCS:", err)
  }
}

const imageFileInput = ref(null)

const triggerImageUpload = () => {
  imageFileInput.value?.click()
}

const handleImageFileChange = async (event) => {
  const file = event.target.files?.[0]
  if (!file) return

  saveStatus.value = 'Uploading image...'
  
  try {
    const formData = new FormData()
    formData.append('file', file)

    const res = await api.post('/storage/upload', formData)
    
    if (res && res.file_url) {
      // Success! Add image block
      const newBlock = {
        type: 'image',
        content: res.file_url,
        is_done: false,
        order: note.value.items.length
      }
      
      let insertIndex = note.value.items.length
      if (activeBlockIdx.value !== null) {
        insertIndex = activeBlockIdx.value + 1
      }
      
      note.value.items.splice(insertIndex, 0, newBlock)
      
      // Re-index orders
      note.value.items.forEach((it, idx) => {
        it.order = idx
      })
      
      await triggerSave()
      saveStatus.value = 'Image added successfully'
    }
  } catch (err) {
    console.error(err)
    saveStatus.value = 'Failed to upload image'
  } finally {
    // Reset file input value
    if (event.target) {
      event.target.value = ''
    }
  }
}
</script>

<style scoped>
.notion-workspace {
  display: flex;
  flex-direction: column;
  background: var(--bg-primary);
  color: var(--text-primary);
  height: 100vh;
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
  display: inline-flex;
  align-items: center;
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.status-indicator {
  font-size: 12px;
  color: var(--text-muted);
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

.topbar-separator {
  color: var(--border-color);
}

/* Workspace Body */
.workspace-body {
  flex-grow: 1;
}

.editor-container {
  width: 100%;
  max-width: 800px;
}

.page-cover-spacer {
  height: 60px;
}

.page-icon-container {
  margin-bottom: 16px;
}

.page-icon {
  font-size: 78px;
  width: 78px;
  height: 78px;
}

/* Notion-style blocks styling */
.notion-blocks-container {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.notion-block-group {
  position: relative;
  display: flex;
  align-items: center;
}

.notion-block-group:hover .delete-block-btn {
  opacity: 1;
}

.notion-checkbox {
  width: 18px;
  height: 18px;
  accent-color: var(--primary);
  cursor: pointer;
  margin-right: 12px;
  border: 1.5px solid var(--text-secondary);
  border-radius: 3px;
  flex-shrink: 0;
}

.notion-block-content {
  border: none;
  background: transparent;
  outline: none;
  color: var(--text-primary);
  font-size: 16px;
  line-height: 1.5;
  width: 100%;
  resize: none;
  padding: 2px 0;
}

.notion-block-content.done {
  text-decoration: line-through;
  color: var(--text-muted);
}

.text-block-bullet {
  color: var(--text-muted);
  cursor: grab;
  margin-right: 8px;
  opacity: 0;
  transition: opacity 0.2s ease;
  user-select: none;
  font-size: 14px;
}

.notion-block-group:hover .text-block-bullet {
  opacity: 0.5;
}

.delete-block-btn {
  position: absolute;
  right: -24px;
  background: transparent;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.2s ease;
  font-size: 14px;
  display: inline-flex;
  align-items: center;
}

.delete-block-btn:hover {
  color: #eb5757;
}

/* Block controls */
.add-block-controls {
  display: flex;
  gap: 12px;
  margin-top: 20px;
  padding-top: 10px;
  border-top: 1px dashed var(--border-color);
}

.add-block-btn {
  background: transparent;
  border: none;
  cursor: pointer;
  font-size: 13px;
  color: var(--text-secondary);
  padding: 6px 12px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
}

.add-block-btn:hover {
  background: var(--hover-bg);
  color: var(--text-primary);
}

/* Landing state */
.avatar-large {
  width: 72px;
  height: 72px;
  border-radius: 12px;
  background: #db2777;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36px;
  font-weight: 700;
}

.mr-1 {
  margin-right: 4px;
}

.block-move-actions {
  opacity: 0;
  transition: opacity 0.2s ease;
}
.notion-block-group:hover .block-move-actions {
  opacity: 0.5;
}
.notion-block-group:hover .block-move-actions:hover {
  opacity: 1;
}
.move-btn-arrow {
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 1px;
  border-radius: 2px;
  color: var(--text-secondary);
  display: inline-flex;
  line-height: 1;
}
.move-btn-arrow:hover {
  background: var(--hover-bg);
  color: var(--text-primary);
}
.move-btn-arrow:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

/* AI Drawer Sidebar Styles */
.ai-drawer {
  width: 320px;
  height: 100%;
  background: var(--bg-secondary);
  border-left: 1px solid var(--border-color);
  position: absolute;
  top: 0;
  right: 0;
  z-index: 90;
  transform: translateX(100%);
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  display: flex;
  flex-direction: column;
  box-shadow: -4px 0 24px rgba(0, 0, 0, 0.06);
}

.ai-drawer.open {
  transform: translateX(0);
}

.ai-drawer-header {
  height: 45px;
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--border-color);
  background: var(--bg-secondary);
}

.close-drawer-btn {
  background: transparent;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  display: inline-flex;
}

.close-drawer-btn:hover {
  background: var(--hover-bg);
  color: var(--text-primary);
}

.ai-drawer-body {
  flex-grow: 1;
  overflow-y: auto;
  padding: 16px;
  background: var(--bg-secondary);
}

.ai-messages {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ai-msg-bubble {
  max-width: 90%;
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 13px;
}

.ai-msg-bubble.user {
  align-self: flex-end;
  background: var(--hover-bg);
  color: var(--text-primary);
  border-bottom-right-radius: 2px;
}

.ai-msg-bubble.model {
  align-self: flex-start;
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  color: var(--text-primary);
  border-bottom-left-radius: 2px;
}

.ai-msg-bubble.loading {
  display: flex;
  gap: 4px;
  align-items: center;
}

.ai-drawer-footer {
  padding: 12px;
  border-top: 1px solid var(--border-color);
  background: var(--bg-secondary);
}

.ai-chat-textarea {
  border: 1px solid var(--border-color);
  background: var(--bg-primary);
  border-radius: 4px;
  padding: 8px;
  outline: none;
  color: var(--text-primary);
  font-family: var(--font-sans);
}

.ai-chat-textarea:focus {
  border-color: var(--primary);
}

.ai-send-btn {
  background: var(--primary);
  color: white;
  border: none;
  border-radius: 4px;
  padding: 8px;
  cursor: pointer;
  display: inline-flex;
}

.ai-send-btn:hover {
  background: var(--primary-hover);
}

/* Floating Action Button (FAB) */
.ai-fab-btn {
  position: absolute;
  bottom: 24px;
  right: 24px;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 99;
  transition: transform 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease;
  color: var(--text-primary);
}

.ai-fab-btn:hover {
  transform: scale(1.05);
  background: var(--hover-bg);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.12);
}

.ai-fab-btn:active {
  transform: scale(0.95);
}

/* Loading animations */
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

/* Floating Selection Toolbar */
.notion-floating-toolbar {
  position: fixed;
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.toolbar-menu-content {
  width: 250px;
}

.ai-result-container {
  width: 288px;
}

.format-btn {
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 4px 6px;
  border-radius: 4px;
  color: var(--text-primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.format-btn:hover {
  background: var(--hover-bg);
}

.format-icon-btn {
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  color: var(--text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.format-icon-btn:hover {
  background: var(--hover-bg);
  color: var(--text-primary);
}

.skill-item {
  transition: background-color 0.15s ease;
}

.custom-prompt-input {
  border: 1px solid var(--border-color);
  background: var(--bg-secondary);
  border-radius: 4px;
  padding: 4px 8px;
  outline: none;
  color: var(--text-primary);
  width: 100%;
}

.custom-prompt-input:focus {
  border-color: var(--primary);
  background: var(--bg-primary);
}

.ai-suggestion-box {
  white-space: pre-wrap;
  word-break: break-word;
}

:deep(.prose-chat) {
  font-size: 13px;
  color: var(--text-primary);
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}
:deep(.prose-chat h1) {
  font-size: 16px;
  font-weight: 700;
  margin-top: 12px;
  margin-bottom: 6px;
}
:deep(.prose-chat h2) {
  font-size: 15px;
  font-weight: 700;
  margin-top: 10px;
  margin-bottom: 4px;
}
:deep(.prose-chat h3) {
  font-size: 14px;
  font-weight: 700;
  margin-top: 8px;
  margin-bottom: 4px;
  color: var(--primary);
}
:deep(.prose-chat p) {
  margin-bottom: 6px;
}
:deep(.prose-chat ul) {
  list-style-type: disc;
  margin-left: 18px;
  margin-bottom: 6px;
}
:deep(.prose-chat li) {
  margin-bottom: 2px;
}
:deep(.prose-chat strong) {
  font-weight: 600;
}
:deep(.prose-chat code) {
  background: var(--hover-bg);
  padding: 1px 3px;
  border-radius: 3px;
  font-family: monospace;
}

/* Shimmer Progress bar & skeleton loaders */
.ai-progress-bar {
  width: 100%;
  height: 3px;
  background: var(--border-color);
  position: relative;
  overflow: hidden;
}

.ai-progress-bar-fill {
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  background: linear-gradient(90deg, var(--primary), #a855f7, var(--primary));
  width: 50%;
  animation: progress-slide 1.5s infinite linear;
}

@keyframes progress-slide {
  0% {
    left: -50%;
  }
  100% {
    left: 100%;
  }
}

.skeleton-line {
  background: linear-gradient(90deg, var(--border-color) 25%, var(--hover-bg) 50%, var(--border-color) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite linear;
}

@keyframes shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}
</style>
