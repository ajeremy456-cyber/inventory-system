<template>
  <div class="card">
    <div class="search-bar">
      <h3>進貨記錄</h3>
      <button class="btn btn-primary" @click="showAddModal = true">
        + 新增進貨
      </button>
      <button class="btn btn-success" @click="exportExcel">
        📊 匯出 Excel
      </button>
    </div>
    <div class="table-container">
      <table v-if="purchaseRecords.length > 0">
        <thead>
          <tr>
            <th>時間</th>
            <th>操作人員</th>
            <th>商品編號</th>
            <th>商品名稱</th>
            <th>數量</th>
            <th>進貨價</th>
            <th>小計</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="record in purchaseRecords" :key="record.id">
            <td>{{ formatDate(record.date) }}</td>
            <td>{{ record.userName || '-' }}</td>
            <td>{{ record.productId }}</td>
            <td>{{ record.productName }}</td>
            <td>{{ record.quantity }}</td>
            <td>NT$ {{ record.costPrice.toLocaleString() }}</td>
            <td>NT$ {{ (record.quantity * record.costPrice).toLocaleString() }}</td>
          </tr>
        </tbody>
      </table>
      <div v-else class="empty-state">
        <h3>沒有進貨記錄</h3>
        <p>點擊「新增進貨」按鈕開始記錄進貨</p>
      </div>
    </div>

    <div v-if="showAddModal" class="modal-overlay" @click.self="closeAddModal">
      <div class="modal">
        <h2>新增進貨</h2>
        <form @submit.prevent="confirmPurchase">
          <div class="form-group">
            <label>選擇商品</label>
            <select v-model="form.productId" required>
              <option value="">請選擇商品</option>
              <option v-for="product in products" :key="product.id" :value="product.id">
                {{ product.name }} (目前庫存: {{ product.quantity }})
              </option>
            </select>
          </div>
          <div class="form-group">
            <label>進貨數量</label>
            <input v-model.number="form.quantity" type="number" min="1" required />
          </div>
          <div class="form-group">
            <label>進貨價</label>
            <input v-model.number="form.costPrice" type="number" min="0" step="0.01" required />
          </div>
          <div class="total-price" v-if="selectedProduct">
            <strong>總金額：NT$ {{ (form.quantity * form.costPrice).toLocaleString() }}</strong>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="closeAddModal">
              取消
            </button>
            <button type="submit" class="btn btn-success">
              確認進貨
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
  purchaseRecords: { type: Array, default: () => [] },
  products: { type: Array, default: () => [] }
})

const emit = defineEmits(['add-purchase', 'export-excel'])

const showAddModal = ref(false)

const form = ref({
  productId: null,
  quantity: 0,
  costPrice: 0
})

const selectedProduct = computed(() => {
  return props.products.find(p => p.id === form.value.productId)
})

function exportExcel() {
  emit('export-excel', 'purchases')
}

function closeAddModal() {
  showAddModal.value = false
  form.value = { productId: null, quantity: 0, costPrice: 0 }
}

function confirmPurchase() {
  emit('add-purchase', { ...form.value })
  closeAddModal()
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
