<template>
  <div class="card">
    <div class="search-bar">
      <h3>客戶管理</h3>
      <input 
        v-model="searchQuery" 
        placeholder="搜尋客戶姓名、電話..."
      />
      <button class="btn btn-primary" @click="showAddModal = true">
        + 新增客戶
      </button>
    </div>
    <div class="table-container">
      <table v-if="filteredCustomers.length > 0">
        <thead>
          <tr>
            <th>客戶編號</th>
            <th>客戶姓名</th>
            <th>電話</th>
            <th>車牌</th>
            <th>車型</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="customer in filteredCustomers" :key="customer.id">
            <td><span class="customer-id">{{ customer.customerNo }}</span></td>
            <td>{{ customer.name }}</td>
            <td>{{ customer.phone || '-' }}</td>
            <td>{{ customer.plate || '-' }}</td>
            <td>{{ customer.carModel || '-' }}</td>
            <td>
              <div class="action-buttons">
                <button class="btn btn-warning">
                  編輯
                </button>
                <button class="btn btn-danger">
                  刪除
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-else class="empty-state">
        <h3>沒有客戶資料</h3>
        <p>點擊「新增客戶」按鈕開始建立客戶</p>
      </div>
    </div>

    <div v-if="showAddModal" class="modal-overlay" @click.self="closeAddModal">
      <div class="modal" style="max-width: 600px;">
        <h2>新增客戶</h2>
        <form @submit.prevent="saveCustomer">
          <div class="form-group">
            <label>客戶姓名 *</label>
            <input v-model="form.name" type="text" required />
          </div>
          <div class="form-group">
            <label>電話</label>
            <input v-model="form.phone" type="text" />
          </div>
          <div class="form-group">
            <label>車牌</label>
            <input v-model="form.plate" type="text" />
          </div>
          <div class="form-group">
            <label>車型</label>
            <input v-model="form.carModel" type="text" />
          </div>
          <div class="form-group">
            <label>保險日期</label>
            <input v-model="form.insuranceDate" type="date" />
          </div>
          <div class="form-group">
            <label>車輛出廠日期</label>
            <input v-model="form.manufactureDate" type="date" />
          </div>
          <div class="form-group">
            <label>車輛回廠時間</label>
            <input v-model="form.returnDate" type="date" />
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="closeAddModal">
              取消
            </button>
            <button type="submit" class="btn btn-success">
              新增客戶
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  customers: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['add-customer'])

const searchQuery = ref('')
const showAddModal = ref(false)

const form = ref({
  name: '',
  phone: '',
  plate: '',
  carModel: '',
  insuranceDate: '',
  manufactureDate: '',
  returnDate: ''
})

const filteredCustomers = computed(() => {
  if (!searchQuery.value) return props.customers
  const query = searchQuery.value.toLowerCase()
  return props.customers.filter(c => 
    c.name.toLowerCase().includes(query) || 
    (c.phone && c.phone.includes(query)) ||
    (c.plate && c.plate.toLowerCase().includes(query))
  )
})

function closeAddModal() {
  showAddModal.value = false
  resetForm()
}

function resetForm() {
  form.value = {
    name: '',
    phone: '',
    plate: '',
    carModel: '',
    insuranceDate: '',
    manufactureDate: '',
    returnDate: ''
  }
}

function saveCustomer() {
  emit('add-customer', { ...form.value })
  closeAddModal()
}
</script>
