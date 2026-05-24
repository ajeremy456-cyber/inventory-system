<template>
  <div class="card">
    <div class="search-bar">
      <h3>使用者管理</h3>
      <button class="btn btn-primary" @click="showAddModal = true">
        + 新增使用者
      </button>
    </div>
    <div class="table-container">
      <table v-if="users.length > 0">
        <thead>
          <tr>
            <th>編號</th>
            <th>帳號</th>
            <th>姓名</th>
            <th>角色</th>
            <th>建立時間</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in users" :key="user.id">
            <td>{{ user.id }}</td>
            <td>{{ user.username }}</td>
            <td>{{ user.name }}</td>
            <td><span :class="['role-badge', user.role]">{{ user.role === 'admin' ? '管理員' : '一般使用者' }}</span></td>
            <td>{{ formatDate(user.createdAt) }}</td>
            <td>
              <div class="action-buttons">
                <button class="btn btn-warning" @click="editUser(user)">
                  編輯
                </button>
                <button v-if="user.username !== 'admin'" class="btn btn-danger" @click="deleteUser(user.id)">
                  刪除
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="showAddModal || showEditModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal" style="max-width: 600px;">
        <h2>{{ showAddModal ? '新增使用者' : '編輯使用者' }}</h2>
        <form @submit.prevent="saveUser">
          <div class="form-group" v-if="showAddModal">
            <label>帳號</label>
            <input v-model="form.username" type="text" required />
          </div>
          <div class="form-group" v-if="showAddModal">
            <label>密碼</label>
            <input v-model="form.password" type="password" required />
          </div>
          <div class="form-group">
            <label>姓名</label>
            <input v-model="form.name" type="text" required />
          </div>
          <div class="form-group">
            <label>角色</label>
            <select v-model="form.role" required>
              <option value="user">一般使用者</option>
              <option value="admin">管理員</option>
            </select>
          </div>
          <div class="form-group" v-if="form.role !== 'admin'">
            <label>可使用功能</label>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 8px;">
              <label style="display: flex; align-items: center; gap: 8px;">
                <input type="checkbox" v-model="form.permissions.inventory" />
                📦 庫存管理
              </label>
              <label style="display: flex; align-items: center; gap: 8px;">
                <input type="checkbox" v-model="form.permissions.sales" />
                💰 銷售記錄
              </label>
              <label style="display: flex; align-items: center; gap: 8px;">
                <input type="checkbox" v-model="form.permissions.purchases" />
                📥 進貨管理
              </label>
              <label style="display: flex; align-items: center; gap: 8px;">
                <input type="checkbox" v-model="form.permissions.reports" />
                📊 銷售報表
              </label>
              <label style="display: flex; align-items: center; gap: 8px;">
                <input type="checkbox" v-model="form.permissions.users" />
                👥 使用者管理
              </label>
              <label style="display: flex; align-items: center; gap: 8px;">
                <input type="checkbox" v-model="form.permissions.logs" />
                📝 操作記錄
              </label>
              <label style="display: flex; align-items: center; gap: 8px;">
                <input type="checkbox" v-model="form.permissions.settings" />
                ⚙️ 系統設定
              </label>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="closeModal">
              取消
            </button>
            <button type="submit" class="btn btn-success">
              {{ showAddModal ? '新增' : '儲存' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const props = defineProps({
  users: { type: Array, default: () => [] }
})

const emit = defineEmits(['add-user', 'edit-user', 'delete-user'])

const showAddModal = ref(false)
const showEditModal = ref(false)
const editingUserId = ref(null)

const form = ref({
  username: '',
  password: '',
  name: '',
  role: 'user',
  permissions: {
    inventory: true,
    sales: true,
    purchases: true,
    reports: true,
    users: false,
    logs: false,
    settings: false
  }
})

function editUser(user) {
  editingUserId.value = user.id
  form.value = {
    username: user.username,
    password: '',
    name: user.name,
    role: user.role,
    permissions: user.permissions || {
      inventory: true,
      sales: true,
      purchases: true,
      reports: true,
      users: false,
      logs: false,
      settings: false
    }
  }
  showEditModal.value = true
}

function deleteUser(id) {
  emit('delete-user', id)
}

function saveUser() {
  if (showAddModal.value) {
    emit('add-user', { ...form.value })
  } else {
    emit('edit-user', { id: editingUserId.value, ...form.value })
  }
  closeModal()
}

function closeModal() {
  showAddModal.value = false
  showEditModal.value = false
  editingUserId.value = null
  form.value = {
    username: '',
    password: '',
    name: '',
    role: 'user',
    permissions: {
      inventory: true,
      sales: true,
      purchases: true,
      reports: true,
      users: false,
      logs: false,
      settings: false
    }
  }
}

function formatDate(dateString) {
  const date = new Date(dateString)
  return date.toLocaleString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}
</script>
