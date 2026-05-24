<template>
  <div class="card">
    <div style="margin-bottom: 32px;">
      <h3 style="margin-bottom: 16px;">商品類別管理</h3>
      <div class="search-bar">
        <input 
          v-model="newCategory" 
          placeholder="輸入新類別名稱..."
          @keyup.enter="addCategory"
        />
        <button class="btn btn-primary" @click="addCategory">
          + 新增類別
        </button>
      </div>
      <div class="category-list">
        <div v-for="cat in categories" :key="cat" class="category-item">
          <span>{{ cat }}</span>
          <button 
            v-if="cat !== '其他'" 
            class="btn btn-danger btn-small" 
            @click="deleteCategory(cat)"
          >
            刪除
          </button>
        </div>
      </div>
    </div>

    <div style="margin-bottom: 32px;">
      <h3 style="margin-bottom: 16px;">資料管理</h3>
      <div class="admin-buttons">
        <button class="btn btn-primary" @click="exportData">
          📤 匯出資料
        </button>
        <button class="btn btn-warning" @click="triggerImport">
          📥 匯入資料
        </button>
        <input 
          type="file" 
          ref="importInput" 
          accept=".json" 
          style="display: none;" 
          @change="importData"
        />
      </div>
    </div>

    <div v-if="isAdmin">
      <h3 style="margin-bottom: 16px;">風險區域</h3>
      <button class="btn btn-danger" @click="resetData">
        🗑️ 重置所有資料
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const props = defineProps({
  categories: { type: Array, default: () => [] },
  isAdmin: { type: Boolean, default: false }
})

const emit = defineEmits(['add-category', 'delete-category', 'export-data', 'import-data', 'reset-data'])

const newCategory = ref('')
const importInput = ref(null)

function addCategory() {
  if (!newCategory.value.trim()) return
  emit('add-category', newCategory.value.trim())
  newCategory.value = ''
}

function deleteCategory(cat) {
  emit('delete-category', cat)
}

function exportData() {
  emit('export-data')
}

function triggerImport() {
  importInput.value.click()
}

function importData(event) {
  const file = event.target.files[0]
  if (file) {
    emit('import-data', file)
    event.target.value = ''
  }
}

function resetData() {
  emit('reset-data')
}
</script>
