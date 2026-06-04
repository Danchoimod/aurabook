<template>
  <div class="app-layout" :data-theme="theme">
    <!-- Sidebar -->
    <aside v-if="auth.isAuthenticated.value" class="sidebar">
      <!-- Workspace Switcher -->
      <div class="workspace-header">
        <div class="workspace-avatar">
          {{ auth.user.value?.username?.[0]?.toUpperCase() || 'M' }}
        </div>
        <div class="workspace-name-container">
          <span class="workspace-name">Aura Book</span>
          <Icon name="lucide:chevron-down" class="workspace-dropdown" />
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="sidebar-menu">
        <NuxtLink to="/" class="menu-item" active-class="active">
          <Icon name="lucide:home" class="menu-icon" />
          <span class="menu-label">Home</span>
        </NuxtLink>
        <NuxtLink to="/gemini" class="menu-item" active-class="active">
          <Icon name="lucide:sparkles" class="menu-icon" />
          <span class="menu-label">AI</span>
        </NuxtLink>
      </div>

      <!-- Section: Meetings -->
      <div class="sidebar-section">
        <div class="section-title">Meetings</div>
        <div class="menu-item disabled">
          <Icon name="lucide:calendar" class="menu-icon" />
          <span class="menu-label">Connect calendar</span>
        </div>
        <div class="menu-item disabled">
          <Icon name="lucide:mic" class="menu-icon" />
          <span class="menu-label">New AI meeting note</span>
        </div>
      </div>

      <!-- Section: Recents / Notes List -->
      <div class="sidebar-section">
        <div class="section-title flex justify-between items-center">
          <span>Notes / Pages</span>
          <Icon name="lucide:plus" class="add-page-icon-btn" @click.stop="createNewPage" title="Tạo trang mới" />
        </div>
        <div class="notes-list">
          <div 
            v-for="(note, idx) in notesList" 
            :key="note.id || note._id" 
            class="menu-item note-item flex justify-between items-center group"
            :class="{ 'active': currentNoteId === (note.id || note._id) }"
            @click="selectNote(note.id || note._id)"
          >
            <div class="flex items-center gap-2 overflow-hidden flex-grow mr-2">
              <Icon name="lucide:file-text" class="menu-icon flex-shrink-0" />
              <span class="menu-label truncate">{{ note.title || 'Untitled' }}</span>
            </div>
            
            <!-- Up/Down position swap controls -->
            <div class="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity ml-auto">
              <button 
                @click.stop="moveNoteUp(idx)" 
                :disabled="idx === 0" 
                class="hover:bg-[var(--hover-bg)] p-0.5 rounded text-[var(--text-secondary)] disabled:opacity-30" 
                title="Di chuyển lên"
              >
                <Icon name="lucide:chevron-up" class="w-3 h-3" />
              </button>
              <button 
                @click.stop="moveNoteDown(idx)" 
                :disabled="idx === notesList.length - 1" 
                class="hover:bg-[var(--hover-bg)] p-0.5 rounded text-[var(--text-secondary)] disabled:opacity-30" 
                title="Di chuyển xuống"
              >
                <Icon name="lucide:chevron-down" class="w-3 h-3" />
              </button>
            </div>
          </div>
          
          <div v-if="notesList.length === 0" class="empty-state">
            Chưa có ghi chú
          </div>

          <div class="menu-item add-page-row" @click="createNewPage">
            <Icon name="lucide:plus" class="menu-icon text-gray-400" />
            <span class="menu-label text-gray-400">Add a page</span>
          </div>
        </div>
      </div>

      <!-- Section: Agents -->
      <div class="sidebar-section">
        <div class="section-title">Agents</div>
        <NuxtLink to="/gemini" class="menu-item" active-class="active">
          <Icon name="lucide:bot" class="menu-icon" />
          <span class="menu-label">Gemini AI</span>
        </NuxtLink>
        <div class="menu-item disabled">
          <Icon name="lucide:plus" class="menu-icon" />
          <span class="menu-label">New agent</span>
        </div>
      </div>

      <!-- Sidebar Footer -->
      <div class="sidebar-footer">
        <div class="footer-actions">
          <button @click="toggleTheme" class="footer-btn" title="Toggle Dark/Light Mode">
            <Icon :name="theme === 'light' ? 'lucide:moon' : 'lucide:sun'" />
            <span class="ml-1">{{ theme === 'light' ? 'Dark' : 'Light' }}</span>
          </button>
          <button @click="handleLogout" class="footer-btn logout">
            <Icon name="lucide:log-out" />
            <span class="ml-1">Sign out</span>
          </button>
        </div>
      </div>
    </aside>

    <!-- Main Container -->
    <main class="main-container" :class="{ 'no-sidebar': !auth.isAuthenticated.value }">
      <slot />
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'

const auth = useAuth()
const api = useApi()
const route = useRoute()

const theme = ref('light')

const toggleTheme = () => {
  theme.value = theme.value === 'light' ? 'dark' : 'light'
  if (import.meta.client) {
    document.documentElement.setAttribute('data-theme', theme.value)
    localStorage.setItem('aura_theme', theme.value)
  }
}

// Shared Notes state for Notion Sidebar
const notesList = useState('shared_notes', () => [])
const currentNoteId = useState('current_note_id', () => null)
const isAiOpen = useState('is_ai_open', () => false)

const loadNotesList = async () => {
  if (auth.isAuthenticated.value && auth.user.value) {
    try {
      const res = await api.get(`/notes/user/${auth.user.value.id}`)
      notesList.value = (res || []).sort((a, b) => (a.order || 0) - (b.order || 0))
    } catch (err) {
      console.error('Failed to load notes in layout:', err)
    }
  }
}

onMounted(async () => {
  if (import.meta.client) {
    const savedTheme = localStorage.getItem('aura_theme')
    if (savedTheme) {
      theme.value = savedTheme
      document.documentElement.setAttribute('data-theme', savedTheme)
    }
    
    // Fetch notes on load if authenticated
    await loadNotesList()
  }
})

const openAiOnHome = () => {
  isAiOpen.value = !isAiOpen.value
  navigateTo('/')
}

const selectNote = (id) => {
  currentNoteId.value = id
  navigateTo('/')
}

const saveNoteOrder = async (noteItem) => {
  try {
    const id = noteItem.id || noteItem._id
    await api.put(`/notes/${id}`, {
      title: noteItem.title,
      order: noteItem.order,
      items: noteItem.items
    })
  } catch (err) {
    console.error('Failed to update note order:', err)
  }
}

const moveNoteUp = async (idx) => {
  if (idx === 0) return
  const list = [...notesList.value]
  const temp = list[idx]
  list[idx] = list[idx - 1]
  list[idx - 1] = temp
  
  // Re-calculate orders
  list.forEach((n, index) => {
    n.order = index
  })
  
  notesList.value = list
  
  // Save both notes to backend
  await saveNoteOrder(list[idx])
  await saveNoteOrder(list[idx - 1])
}

const moveNoteDown = async (idx) => {
  if (idx === notesList.value.length - 1) return
  const list = [...notesList.value]
  const temp = list[idx]
  list[idx] = list[idx + 1]
  list[idx + 1] = temp
  
  // Re-calculate orders
  list.forEach((n, index) => {
    n.order = index
  })
  
  notesList.value = list
  
  // Save both notes to backend
  await saveNoteOrder(list[idx])
  await saveNoteOrder(list[idx + 1])
}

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
    navigateTo('/')
  } catch (err) {
    console.error(err)
  }
}

const handleLogout = async () => {
  try {
    await api.post('/auth/logout')
  } catch (err) {
    console.error('Logout error:', err)
  } finally {
    auth.clearSession()
    navigateTo('/login')
  }
}
</script>

<style scoped>
.app-layout {
  display: flex;
  min-height: 100vh;
  background: var(--bg-primary);
  color: var(--text-primary);
}

/* Sidebar Styles */
.sidebar {
  width: var(--sidebar-width);
  background: var(--bg-secondary);
  border-right: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  height: 100vh;
  position: fixed;
  top: 0;
  left: 0;
  z-index: 100;
  padding: 12px 4px 8px 4px;
}

.workspace-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  cursor: pointer;
  border-radius: 6px;
  margin-bottom: 16px;
  transition: background 0.15s ease;
}

.workspace-header:hover {
  background: var(--hover-bg);
}

.workspace-avatar {
  width: 20px;
  height: 20px;
  border-radius: 4px;
  background: #db2777;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
}

.workspace-name-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-grow: 1;
}

.workspace-name {
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 140px;
}

.workspace-dropdown {
  font-size: 14px;
  color: var(--text-secondary);
}

/* Menu items */
.sidebar-menu {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-bottom: 20px;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: 6px;
  cursor: pointer;
  text-decoration: none;
  color: var(--text-primary);
  font-size: 14px;
  font-weight: 500;
  transition: background 0.1s ease;
}

.menu-item:hover {
  background: var(--hover-bg);
}

.menu-item.active {
  background: var(--active-bg);
  font-weight: 600;
}

.menu-item.disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.menu-icon {
  font-size: 16px;
  color: var(--text-secondary);
}

.menu-item.active .menu-icon {
  color: var(--text-primary);
}

/* Sections */
.sidebar-section {
  margin-bottom: 24px;
}

.section-title {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
  padding: 4px 12px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 4px;
}

.notes-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.note-item {
  padding-left: 20px;
}

.empty-state {
  font-size: 12px;
  color: var(--text-muted);
  padding: 4px 20px;
}

/* Footer */
.sidebar-footer {
  margin-top: auto;
  border-top: 1px solid var(--border-color);
  padding-top: 10px;
}

.footer-actions {
  display: flex;
  justify-content: space-between;
  gap: 4px;
  padding: 0 8px;
}

.footer-btn {
  flex-grow: 1;
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 6px;
  font-size: 12px;
  color: var(--text-secondary);
  border-radius: 4px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.footer-btn:hover {
  background: var(--hover-bg);
}

.footer-btn.logout {
  color: #eb5757;
}

.footer-btn.logout:hover {
  background: rgba(235, 87, 87, 0.08);
}

.ml-1 {
  margin-left: 4px;
}

/* Main Container Layout */
.main-container {
  flex-grow: 1;
  margin-left: var(--sidebar-width);
  min-height: 100vh;
  background: var(--bg-primary);
}

.main-container.no-sidebar {
  margin-left: 0;
}

@media (max-width: 768px) {
  .sidebar {
    display: none;
  }
  .main-container {
    margin-left: 0;
  }
}
</style>
