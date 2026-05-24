<template>
  <div class="card">
    <div class="search-bar">
      <input 
        v-model="searchQuery" 
        placeholder="搜尋商品名稱..."
      />
      <select v-model="filterCategory">
        <option value="">所有類別</option>
        <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
      </select>
      <button class="btn btn-primary" @click="showAddModal = true">
        + 新增商品
      </button>
      <button class="btn btn-success" @click="exportExcel">
        📊 匯出 Excel
      </button>
    </div>

    <div class="table-container">
      <table v-if="filteredProducts.length > 0">
        <thead>
          <tr>
            <th>編號</th>
            <th>商品名稱</th>
            <th>類別</th>
            <th>庫存數量</th>
            <th>進貨價</th>
            <th>售價</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="product in filteredProducts" :key="product.id">
            <td>{{ product.id }}</td>
            <td>{{ product.name }}</td>
            <td>{{ product.category }}</td>
            <td>
              <span :class="['stock-quantity', { 'stock-low': product.quantity < 3 }]">
                {{ product.quantity }}
              </span>
            </td>
            <td>NT$ {{ product.costPrice.toLocaleString() }}</td>
            <td>NT$ {{ product.sellPrice.toLocaleString() }}</td>
            <td>
              <div class="action-buttons">
                <button class="btn btn-success" @click="sellProduct(product)">
                  賣出
                </button>
                <button class="btn btn-warning" @click="editProduct(product)">
                  編輯
                </button>
                <button class="btn btn-danger" @click="deleteProduct(product.id)">
                  刪除
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-else class="empty-state">
        <h3>沒有找到商品</h3>
        <p>點擊「新增商品」按鈕開始添加商品</p>
      </div>
    </div>

    <div v-if="showAddModal || showEditModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <h2>{{ showAddModal ? '新增商品' : '編輯商品' }}</h2>
        <form @submit.prevent="saveProduct">
          <div class="form-group">
            <label>商品名稱</label>
            <input v-model="form.name" type="text" required />
          </div>
          <div class="form-group">
            <label>類別</label>
            <select v-model="form.category" required>
              <option value="">請選擇類別</option>
              <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
            </select>
          </div>
          <div class="form-group">
            <label>數量</label>
            <input v-model.number="form.quantity" type="number" min="0" required />
          </div>
          <div class="form-group">
            <label>進貨價</label>
            <input v-model.number="form.costPrice" type="number" min="0" step="0.01" required />
          </div>
          <div class="form-group">
            <label>售價</label>
            <input v-model.number="form.sellPrice" type="number" min="0" step="0.01" required />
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

    <div v-if="showSellModal" class="modal-overlay" @click.self="closeSellModal">
      <div class="modal">
        <h2>賣出商品</h2>
        <div class="product-info">
          <p><strong>商品：</strong>{{ sellingProduct?.name }}</p>
          <p><strong>售價：</strong>NT$ {{ sellingProduct?.sellPrice.toLocaleString() }}</p>
          <p><strong>目前庫存：</strong>{{ sellingProduct?.quantity }}</p>
        </div>
        <form @submit.prevent="confirmSell">
          <div class="form-group">
            <label>賣出數量</label>
            <input v-model.number="sellQuantity" type="number" min="1" :max="sellingProduct?.quantity" required />
          </div>
          <div class="total-price">
            <strong>總金額：NT$ {{ (sellQuantity * (sellingProduct?.sellPrice || 0)).toLocaleString() }}</strong>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="closeSellModal">
              取消
            </button>
            <button type="submit" class="btn btn-success">
              確認賣出
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import * as XLSX from 'xlsx'

const props = defineProps({
  products: { type: Array, default: () => [] },
  categories: { type: Array, default: () => [] }
})

const emit = defineEmits(['add-product', 'edit-product', 'delete-product', 'sell-product', 'export-excel'])

const searchQuery = ref('')
const filterCategory = ref('')
const showAddModal = ref(false)
const showEditModal = ref(false)
const showSellModal = ref(false)
const editingId = ref(null)
const sellingProduct = ref(null)
const sellQuantity = ref(1)

const form = ref({
  name: '',
  category: '',
  quantity: 0,
  costPrice: 0,
  sellPrice: 0
})

const filteredProducts = computed(() => {
  return props.products.filter(product => {
    const matchesSearch = !searchQuery.value || 
      product.name.toLowerCase().includes(searchQuery.value.toLowerCase())
    const matchesCategory = !filterCategory.value || product.category === filterCategory.value
    return matchesSearch && matchesCategory
  })
})

function exportExcel() {
  emit('export-excel', 'inventory')
}

function editProduct(product) {
  editingId.value = product.id
  form.value = { ...product }
  showEditModal.value = true
}

function deleteProduct(id) {
  emit('delete-product', id)
}

function sellProduct(product) {
  if (product.quantity <= 0) {
    alert('此商品已無庫存！')
    return
  }
  sellingProduct.value = { ...product }
  sellQuantity.value = 1
  showSellModal.value = true
}

function saveProduct() {
  if (showAddModal.value) {
    emit('add-product', { ...form.value })
  } else {
    emit('edit-product', { id: editingId.value, ...form.value })
  }
  closeModal()
}

function closeModal() {
  showAddModal.value = false
  showEditModal.value = false
  editingId.value = null
  form.value = {
    name: '',
    category: '',
    quantity: 0,
    costPrice: 0,
    sellPrice: 0
  }
}

function closeSellModal() {
  showSellModal.value = false
  sellingProduct.value = null
  sellQuantity.value = 1
}

function confirmSell() {
  if (sellQuantity.value > sellingProduct.value.quantity) {
    alert('庫存不足！')
    return
  }
  emit('sell-product', {
    productId: sellingProduct.value.id,
    productName: sellingProduct.value.name,
    quantity: sellQuantity.value,
    price: sellingProduct.value.sellPrice
  })
  closeSellModal()
}
</script>
