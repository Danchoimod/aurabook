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

                <!-- Add block button next to move buttons -->
                <div class="block-add-actions relative mr-1">
                  <button @click.stop="activeMenuBlockIdx = activeMenuBlockIdx === idx ? null : idx" class="add-block-hover-btn" title="Thêm block ở đây">
                    <Icon name="lucide:plus" class="w-3.5 h-3.5" />
                  </button>
                  
                  <!-- Dropdown Menu -->
                  <div v-if="activeMenuBlockIdx === idx" class="block-menu-dropdown">
                    <button @click="addBlockAt('text', idx)" class="menu-item">
                      <Icon name="lucide:plus" class="w-3.5 h-3.5" />
                      <span>Text</span>
                    </button>
                    <button @click="addBlockAt('todo', idx)" class="menu-item">
                      <Icon name="lucide:plus" class="w-3.5 h-3.5" />
                      <span>To-do List</span>
                    </button>
                    <button @click="triggerImageUploadAt(idx)" class="menu-item">
                      <Icon name="lucide:image" class="w-3.5 h-3.5 text-blue-500" />
                      <span>Image</span>
                    </button>
                    <button @click="addBlockAt('table', idx)" class="menu-item">
                      <Icon name="lucide:table" class="w-3.5 h-3.5 text-green-500" />
                      <span>Bảng</span>
                    </button>
                  </div>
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
                    @focus="activeBlockIdx = idx"
                    @mouseup="handleTextSelection($event, idx)"
                    @keyup="handleTextSelection($event, idx)"
                    placeholder="To-do" 
                    class="notion-block-content outline-none"
                    :class="{ 'done': item.is_done }"
                    v-safe-html="item.content"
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

                <!-- Table Block -->
                <div v-else-if="item.type === 'table'" class="notion-block block-table my-3 p-3 border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-gray-900/50 w-full overflow-x-auto relative group">
                  <table class="w-full border-collapse text-sm min-w-[400px]">
                    <thead>
                      <tr>
                        <th v-for="(header, colIdx) in getTableData(item).headers" :key="colIdx" class="border border-gray-200 dark:border-gray-800 p-2 bg-gray-50 dark:bg-gray-800 relative">
                          <input 
                            type="text" 
                            v-model="getTableData(item).headers[colIdx]" 
                            @input="updateTableBlock(idx, item)" 
                            class="bg-transparent w-full font-bold outline-none"
                          />
                          <!-- Delete column button on hover -->
                          <button @click.stop="deleteColumn(idx, colIdx)" class="absolute -top-2 -right-2 hidden group-hover:flex bg-red-500 hover:bg-red-600 text-white rounded-full w-4 h-4 items-center justify-center text-[10px]" title="Xóa cột">
                            <Icon name="lucide:x" class="w-2.5 h-2.5" />
                          </button>
                        </th>
                        <th class="w-10 border-0 p-0 bg-transparent text-center">
                          <button @click.stop="addColumn(idx)" class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 flex items-center justify-center w-full" title="Thêm cột">
                            <Icon name="lucide:plus" class="w-4 h-4" />
                          </button>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="(row, rowIdx) in getTableData(item).rows" :key="rowIdx">
                        <td v-for="(cell, colIdx) in row" :key="colIdx" class="border border-gray-200 dark:border-gray-800 p-2 relative">
                          <input 
                            type="text" 
                            v-model="getTableData(item).rows[rowIdx][colIdx]" 
                            @input="updateTableBlock(idx, item)" 
                            class="bg-transparent w-full outline-none"
                          />
                        </td>
                        <td class="w-10 border-0 p-0 bg-transparent text-center">
                          <!-- Delete row button on hover -->
                          <button @click.stop="deleteRow(idx, rowIdx)" class="text-red-400 hover:text-red-600 hidden group-hover:inline-flex items-center justify-center" title="Xóa hàng">
                            <Icon name="lucide:trash-2" class="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                      <tr>
                        <td :colspan="getTableData(item).headers.length" class="border-0 p-1 text-left">
                          <button @click.stop="addRow(idx)" class="text-xs text-blue-500 hover:text-blue-600 flex items-center gap-1 mt-1">
                            <Icon name="lucide:plus" class="w-3.5 h-3.5" />
                            <span>Thêm hàng</span>
                          </button>
                        </td>
                        <td></td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <!-- Text Block -->
                <div v-else class="notion-block block-text">
                  <Icon name="lucide:grip-vertical" class="text-block-bullet" />
                  <div 
                    :id="`block-${idx}`"
                    contenteditable="true"
                    @input="item.content = $event.target.innerHTML; handleAutoSave()"
                    @focus="activeBlockIdx = idx"
                    @mouseup="handleTextSelection($event, idx)"
                    @keyup="handleTextSelection($event, idx)"
                    placeholder="Type '/' for commands or start writing..." 
                    class="notion-block-content outline-none min-h-[28px]"
                    v-safe-html="item.content"
                  ></div>
                </div>

                <!-- Delete block button -->
                <button @click="removeBlock(idx)" class="delete-block-btn" title="Delete block">
                  <Icon name="lucide:x" />
                </button>
              </div>

              <!-- Block Controls / Add block (Floating) -->
              <div class="floating-block-controls">
                <button @click="addBlock('text')" class="floating-block-btn">
                  <Icon name="lucide:plus" />
                  <span>Text</span>
                </button>
                <button @click="addBlock('todo')" class="floating-block-btn">
                  <Icon name="lucide:plus" />
                  <span>To-do List</span>
                </button>
                
                <!-- Add Image Button -->
                <input 
                  type="file" 
                  ref="imageFileInput" 
                  accept="image/*" 
                  @change="handleImageFileChange" 
                  style="display: none" 
                />
                <button @click="triggerImageUpload" class="floating-block-btn">
                  <Icon name="lucide:image" class="text-blue-500" />
                  <span>Image</span>
                </button>
                <button @click="addBlock('table')" class="floating-block-btn">
                  <Icon name="lucide:table" class="text-green-500" />
                  <span>Bảng</span>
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
      <AiDrawer :noteId="noteId" :note="note" @insert-response="insertAiResponseAsBlock" />
    </div>

    <!-- Floating Action Button (FAB) for AI Sidebar Toggle -->
    <button 
      v-if="!isAiOpen"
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
      <div v-if="aiStage === 'menu'" class="toolbar-menu-content relative">
        <!-- Style selector & formatting row -->
        <div class="toolbar-row flex items-center justify-between px-2 py-1.5 border-b border-[var(--border-color)]">
          <button @mousedown.prevent="showBlockTypeDropdown = !showBlockTypeDropdown" class="style-dropdown-btn flex items-center gap-1 text-xs font-semibold py-1 px-2 hover:bg-[var(--hover-bg)] rounded text-[var(--text-primary)]">
            <Icon name="lucide:type" class="w-3.5 h-3.5" />
            <span>Normal Text</span>
            <Icon name="lucide:chevron-right" class="w-3 h-3 text-[var(--text-muted)]" />
          </button>

          <!-- Block Type Dropdown Menu (Notion Style) -->
          <div v-if="showBlockTypeDropdown" class="block-type-dropdown">
            <button @mousedown.prevent="changeBlockFormat('div')" class="dropdown-item">
              <Icon name="lucide:type" class="w-4 h-4 text-gray-500" />
              <span>Văn bản</span>
            </button>
            <button @mousedown.prevent="changeBlockFormat('h1')" class="dropdown-item">
              <Icon name="lucide:heading-1" class="w-4 h-4 text-gray-700 font-bold" />
              <span>Đề mục 1</span>
            </button>
            <button @mousedown.prevent="changeBlockFormat('h2')" class="dropdown-item">
              <Icon name="lucide:heading-2" class="w-4 h-4 text-gray-700 font-bold" />
              <span>Đề mục 2</span>
            </button>
            <button @mousedown.prevent="changeBlockFormat('h3')" class="dropdown-item">
              <Icon name="lucide:heading-3" class="w-4 h-4 text-gray-700 font-bold" />
              <span>Đề mục 3</span>
            </button>
            <button @mousedown.prevent="changeBlockFormat('h4')" class="dropdown-item">
              <Icon name="lucide:heading-4" class="w-4 h-4 text-gray-700 font-bold" />
              <span>Đề mục 4</span>
            </button>
            <button @mousedown.prevent="changeBlockFormat('ul')" class="dropdown-item">
              <Icon name="lucide:list" class="w-4 h-4 text-gray-500" />
              <span>Danh sách có dấu đầu dòng</span>
            </button>
            <button @mousedown.prevent="changeBlockFormat('ol')" class="dropdown-item">
              <Icon name="lucide:list-ordered" class="w-4 h-4 text-gray-500" />
              <span>Danh sách được đánh số</span>
            </button>
            <button @mousedown.prevent="changeBlockFormat('blockquote')" class="dropdown-item">
              <Icon name="lucide:quote" class="w-4 h-4 text-gray-500" />
              <span>Trích dẫn</span>
            </button>
            <button @mousedown.prevent="changeBlockFormat('pre')" class="dropdown-item">
              <Icon name="lucide:code" class="w-4 h-4 text-red-500" />
              <span>Mã</span>
            </button>

            <!-- Color Options -->
            <div class="dropdown-section-title px-2.5 py-1 text-[10px] font-semibold text-gray-400 border-t border-[var(--border-color)] mt-1">Màu sắc</div>
            <button @mousedown.prevent="changeTextColor('default')" class="dropdown-item">
              <span class="w-3.5 h-3.5 rounded-full border border-gray-300 bg-white dark:bg-black inline-block"></span>
              <span>Mặc định</span>
            </button>
            <button @mousedown.prevent="changeTextColor('#eb5757')" class="dropdown-item">
              <span class="w-3.5 h-3.5 rounded-full bg-[#eb5757] inline-block"></span>
              <span class="text-[#eb5757] font-medium">Đỏ</span>
            </button>
            <button @mousedown.prevent="changeTextColor('#007bff')" class="dropdown-item">
              <span class="w-3.5 h-3.5 rounded-full bg-[#007bff] inline-block"></span>
              <span class="text-[#007bff] font-medium">Xanh dương</span>
            </button>
            <button @mousedown.prevent="changeTextColor('#0f7b4e')" class="dropdown-item">
              <span class="w-3.5 h-3.5 rounded-full bg-[#0f7b4e] inline-block"></span>
              <span class="text-[#0f7b4e] font-medium">Xanh lá</span>
            </button>
            <button @mousedown.prevent="changeTextColor('#a855f7')" class="dropdown-item">
              <span class="w-3.5 h-3.5 rounded-full bg-[#a855f7] inline-block"></span>
              <span class="text-[#a855f7] font-medium">Tím</span>
            </button>
            <button @mousedown.prevent="changeTextColor('#df5b0a')" class="dropdown-item">
              <span class="w-3.5 h-3.5 rounded-full bg-[#df5b0a] inline-block"></span>
              <span class="text-[#df5b0a] font-medium">Cam</span>
            </button>
          </div>
          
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

// Custom directive to prevent cursor jump in contenteditable
const vSafeHtml = {
  mounted(el, binding) {
    el.innerHTML = binding.value || ''
  },
  updated(el, binding) {
    if (el.innerHTML !== binding.value) {
      el.innerHTML = binding.value || ''
    }
  }
}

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

// Block menu dropdown state
const activeMenuBlockIdx = ref(null)
const uploadTargetIndex = ref(null)

// AI Drawer States
const isAiOpen = useState('is_ai_open', () => false)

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
  const newBlock = {
    type,
    content: '',
    is_done: false,
    order: 0
  }
  
  if (activeBlockIdx.value !== null) {
    // Insert immediately below the active block
    note.value.items.splice(activeBlockIdx.value + 1, 0, newBlock)
    const newIdx = activeBlockIdx.value + 1
    focusBlock(newIdx)
  } else {
    // Fallback: append to the bottom
    note.value.items.push(newBlock)
    const newIdx = note.value.items.length - 1
    focusBlock(newIdx)
  }
  
  // Re-index all orders
  note.value.items.forEach((item, idx) => {
    item.order = idx
  })
  
  handleAutoSave()
}

const getTableData = (item) => {
  try {
    if (!item._tableData) {
      if (item.content && item.content.trim().startsWith('{')) {
        item._tableData = JSON.parse(item.content)
      } else {
        item._tableData = { headers: ['Cột 1', 'Cột 2'], rows: [['', ''], ['', '']] }
      }
    }
    return item._tableData
  } catch (e) {
    item._tableData = { headers: ['Cột 1', 'Cột 2'], rows: [['', ''], ['', '']] }
    return item._tableData
  }
}

const updateTableBlock = (idx, item) => {
  if (item._tableData) {
    item.content = JSON.stringify(item._tableData)
    handleAutoSave()
  }
}

const addRow = (idx) => {
  const item = note.value.items[idx]
  const data = getTableData(item)
  const newRow = Array(data.headers.length).fill('')
  data.rows.push(newRow)
  updateTableBlock(idx, item)
}

const deleteRow = (idx, rowIdx) => {
  const item = note.value.items[idx]
  const data = getTableData(item)
  if (data.rows.length > 1) {
    data.rows.splice(rowIdx, 1)
    updateTableBlock(idx, item)
  }
}

const addColumn = (idx) => {
  const item = note.value.items[idx]
  const data = getTableData(item)
  data.headers.push(`Cột ${data.headers.length + 1}`)
  data.rows.forEach(row => row.push(''))
  updateTableBlock(idx, item)
}

const deleteColumn = (idx, colIdx) => {
  const item = note.value.items[idx]
  const data = getTableData(item)
  if (data.headers.length > 1) {
    data.headers.splice(colIdx, 1)
    data.rows.forEach(row => row.splice(colIdx, 1))
    updateTableBlock(idx, item)
  }
}

const addBlockAt = (type, index) => {
  const newBlock = {
    type,
    content: '',
    is_done: false,
    order: 0
  }
  note.value.items.splice(index + 1, 0, newBlock)
  
  // Re-index all orders
  note.value.items.forEach((item, idx) => {
    item.order = idx
  })
  
  activeMenuBlockIdx.value = null
  focusBlock(index + 1)
  handleAutoSave()
}

const triggerImageUploadAt = (index) => {
  uploadTargetIndex.value = index
  imageFileInput.value?.click()
  activeMenuBlockIdx.value = null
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
const showBlockTypeDropdown = ref(false)

const changeBlockFormat = (format) => {
  const selection = window.getSelection()
  if (selection && selection.rangeCount > 0) {
    const range = selection.getRangeAt(0)
    
    let el = null
    if (format === 'h1') {
      el = document.createElement('span')
      el.className = 'font-bold text-purple-800 text-xl'
    } else if (format === 'h2') {
      el = document.createElement('span')
      el.className = 'font-bold text-purple-700 text-lg'
    } else if (format === 'h3') {
      el = document.createElement('span')
      el.className = 'font-bold text-purple-600 text-base'
    } else if (format === 'h4') {
      el = document.createElement('span')
      el.className = 'font-bold text-gray-800 text-sm'
    } else if (format === 'blockquote') {
      el = document.createElement('span')
      el.className = 'border-l-4 border-gray-300 pl-2 italic block my-1'
    } else if (format === 'pre') {
      el = document.createElement('code')
      el.className = 'bg-gray-100 dark:bg-gray-800 px-1 py-0.5 rounded text-red-500 font-mono text-xs'
    } else if (format === 'div') {
      const textNode = document.createTextNode(range.toString())
      range.deleteContents()
      range.insertNode(textNode)
    }
    
    if (el) {
      el.textContent = range.toString()
      range.deleteContents()
      range.insertNode(el)
    }
  }
  
  if (selectedBlockIndex.value !== null) {
    const blockEl = document.getElementById(`block-${selectedBlockIndex.value}`)
    if (blockEl) {
      note.value.items[selectedBlockIndex.value].content = blockEl.innerHTML
      handleAutoSave()
    }
  }
  showBlockTypeDropdown.value = false
  showSelectionToolbar.value = false
}

const changeTextColor = (color) => {
  const selection = window.getSelection()
  if (selection && selection.rangeCount > 0) {
    const range = selection.getRangeAt(0)
    if (range.toString().trim().length > 0) {
      if (color === 'default') {
        document.execCommand('foreColor', false, 'inherit')
      } else {
        document.execCommand('foreColor', false, color)
      }
    }
  }
  if (selectedBlockIndex.value !== null) {
    const blockEl = document.getElementById(`block-${selectedBlockIndex.value}`)
    if (blockEl) {
      note.value.items[selectedBlockIndex.value].content = blockEl.innerHTML
      handleAutoSave()
    }
  }
  showBlockTypeDropdown.value = false
  showSelectionToolbar.value = false
}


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
  if (commandType === 'custom') {
    promptText = `Thực hiện yêu cầu sau trên văn bản: "${customText}".\nVăn bản gốc:\n"${textToProcess}"\nChỉ trả về văn bản kết quả sau khi thực hiện yêu cầu.`
  } else {
    promptText = `Thực hiện yêu cầu sau trên văn bản: "${commandType}".\nVăn bản gốc:\n"${textToProcess}"\nChỉ trả về văn bản kết quả sau khi thực hiện yêu cầu.`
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
  if (!e.target.closest('.block-add-actions')) {
    activeMenuBlockIdx.value = null
  }
  if (!e.target.closest('.style-dropdown-btn') && !e.target.closest('.block-type-dropdown')) {
    showBlockTypeDropdown.value = false
  }

  const toolbarEl = document.getElementById('notion-selection-toolbar')
  if (toolbarEl && toolbarEl.contains(e.target)) {
    return
  }
  showSelectionToolbar.value = false
  
  // Clear active block only when clicking outside all block components
  const isClickInsideBlock = e.target.closest('.notion-block') || e.target.closest('.floating-block-controls')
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
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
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
        order: 0
      }
      
      let insertIndex = note.value.items.length
      if (uploadTargetIndex.value !== null) {
        insertIndex = uploadTargetIndex.value + 1
      } else if (activeBlockIdx.value !== null) {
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
    uploadTargetIndex.value = null
    // Reset file input value
    if (event.target) {
      event.target.value = ''
    }
  }
}
</script>

<style src="~/assets/css/workspace.css"></style>
