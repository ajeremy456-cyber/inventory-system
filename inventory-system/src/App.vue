<template>
  <div class="container">
    <Login v-if="!currentUser" @login="handleLogin" />

    <div v-else>
      <div class="header">
        <div class="header-content">
          <div>
            <h1>🏪 庫存管理系統</h1>
            <p>輕鬆管理您的商品庫存與銷售</p>
          </div>
          <div class="user-info">
            <span>{{ currentUser.name }} ({{ currentUser.role === 'admin' ? '管理員' : '使用者' }})</span>
            <button class="btn btn-secondary btn-small" @click="showChangePasswordModal = true">
              修改密碼
            </button>
            <button class="btn btn-secondary btn-small" @click="handleLogout">
              登出
            </button>
          </div>
        </div>
      </div>

      <div class="tabs">
        <button 
          v-if="hasPermission('inventory')"
          :class="['tab-btn', { active: currentTab === 'customers' }]"
          @click="currentTab = 'customers'"
        >
          👤 客戶管理
        </button>
        <button 
          v-if="hasPermission('inventory')"
          :class="['tab-btn', { active: currentTab === 'inventory' }]"
          @click="currentTab = 'inventory'"
        >
          📦 庫存管理
        </button>
        <button 
          v-if="hasPermission('sales')"
          :class="['tab-btn', { active: currentTab === 'sales' }]"
          @click="currentTab = 'sales'"
        >
          💰 銷售記錄
        </button>
        <button 
          v-if="hasPermission('purchases')"
          :class="['tab-btn', { active: currentTab === 'purchase' }]"
          @click="currentTab = 'purchase'"
        >
          📥 進貨管理
        </button>
        <button 
          v-if="hasPermission('reports')"
          :class="['tab-btn', { active: currentTab === 'reports' }]"
          @click="currentTab = 'reports'"
        >
          📊 銷售報表
        </button>
        <button 
          v-if="hasPermission('users')"
          :class="['tab-btn', { active: currentTab === 'users' }]"
          @click="currentTab = 'users'"
        >
          👥 使用者管理
        </button>
        <button 
          v-if="hasPermission('logs')"
          :class="['tab-btn', { active: currentTab === 'logs' }]"
          @click="currentTab = 'logs'"
        >
          📝 操作記錄
        </button>
        <button 
          v-if="hasPermission('settings')"
          :class="['tab-btn', { active: currentTab === 'admin' }]"
          @click="currentTab = 'admin'"
        >
          ⚙️ 系統設定
        </button>
      </div>

      <CustomerManagement 
        v-if="currentTab === 'customers'"
        :customers="customers"
        @add-customer="handleAddCustomer"
      />

      <InventoryManagement 
        v-if="currentTab === 'inventory'"
        :products="products"
        :categories="categories"
        @add-product="handleAddProduct"
        @edit-product="handleEditProduct"
        @delete-product="handleDeleteProduct"
        @sell-product="handleSellProduct"
        @export-excel="handleExportExcel"
      />

      <SalesManagement 
        v-if="currentTab === 'sales'"
        :sales-records="salesRecords"
        :products="products"
        @export-excel="handleExportExcel"
      />

      <PurchaseManagement 
        v-if="currentTab === 'purchase'"
        :purchase-records="purchaseRecords"
        :products="products"
        @add-purchase="handleAddPurchase"
        @export-excel="handleExportExcel"
      />

      <SalesReport 
        v-if="currentTab === 'reports'"
        :sales-records="salesRecords"
        :products="products"
        @export-excel="handleExportExcel"
      />

      <UserManagement 
        v-if="currentTab === 'users'"
        :users="users"
        @add-user="handleAddUser"
        @edit-user="handleEditUser"
        @delete-user="handleDeleteUser"
      />

      <OperationLogs 
        v-if="currentTab === 'logs'"
        :logs="logs"
      />

      <SystemSettings 
        v-if="currentTab === 'admin'"
        :categories="categories"
        :is-admin="currentUser.role === 'admin'"
        @add-category="handleAddCategory"
        @delete-category="handleDeleteCategory"
        @export-data="handleExportData"
        @import-data="handleImportData"
        @reset-data="handleResetData"
      />

      <div v-if="showChangePasswordModal" class="modal-overlay" @click.self="showChangePasswordModal = false">
        <div class="modal">
          <h2>修改密碼</h2>
          <form @submit.prevent="changePassword">
            <div class="form-group">
              <label>舊密碼</label>
              <input v-model="passwordForm.oldPassword" type="password" required />
            </div>
            <div class="form-group">
              <label>新密碼</label>
              <input v-model="passwordForm.newPassword" type="password" required />
            </div>
            <div class="form-group">
              <label>確認新密碼</label>
              <input v-model="passwordForm.confirmPassword" type="password" required />
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" @click="showChangePasswordModal = false">
                取消
              </button>
              <button type="submit" class="btn btn-success">
                確認修改
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { API_BASE } from './config.js'
import * as XLSX from 'xlsx'
import Login from './components/Login.vue'
import CustomerManagement from './components/CustomerManagement.vue'
import InventoryManagement from './components/InventoryManagement.vue'
import SalesManagement from './components/SalesManagement.vue'
import PurchaseManagement from './components/PurchaseManagement.vue'
import SalesReport from './components/SalesReport.vue'
import UserManagement from './components/UserManagement.vue'
import OperationLogs from './components/OperationLogs.vue'
import SystemSettings from './components/SystemSettings.vue'

const currentUser = ref(null)
const currentTab = ref('customers')
const showChangePasswordModal = ref(false)

const products = ref([])
const salesRecords = ref([])
const purchaseRecords = ref([])
const categories = ref([])
const users = ref([])
const logs = ref([])
const customers = ref([
  { id: 1, customerNo: 'C001', name: '張小明', phone: '0912-345-678', plate: 'ABC-123', carModel: 'Toyota Camry' },
  { id: 2, customerNo: 'C002', name: '李大同', phone: '0923-456-789', plate: 'DEF-456', carModel: 'Honda Civic' },
  { id: 3, customerNo: 'C003', name: '王美麗', phone: '0934-567-890', plate: 'GHI-789', carModel: 'Nissan Sentra' }
])

const passwordForm = ref({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

function hasPermission(permission) {
  if (!currentUser.value) return false
  if (currentUser.value.role === 'admin') return true
  if (!currentUser.value.permissions) return false
  return currentUser.value.permissions[permission] === true
}

async function handleLogin(loginData) {
  try {
    const res = await fetch(`${API_BASE}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(loginData)
    })
    if (!res.ok) {
      const err = await res.json()
      alert(err.error || '登入失敗')
      return
    }
    currentUser.value = await res.json()
    await loadData()
  } catch (err) {
    alert('無法連線到伺服器')
  }
}

function handleLogout() {
  currentUser.value = null
}

async function loadData() {
  try {
    const [productsRes, salesRes, purchasesRes, categoriesRes, usersRes, logsRes] = await Promise.all([
      fetch(`${API_BASE}/products`),
      fetch(`${API_BASE}/sales`),
      fetch(`${API_BASE}/purchases`),
      fetch(`${API_BASE}/categories`),
      currentUser.value?.role === 'admin' ? fetch(`${API_BASE}/users`) : Promise.resolve({ json: () => [] }),
      currentUser.value?.role === 'admin' ? fetch(`${API_BASE}/logs`) : Promise.resolve({ json: () => [] })
    ])
    products.value = await productsRes.json()
    salesRecords.value = await salesRes.json()
    purchaseRecords.value = await purchasesRes.json()
    categories.value = await categoriesRes.json()
    users.value = await usersRes.json()
    logs.value = await logsRes.json()
  } catch (err) {
    console.error('載入資料失敗:', err)
  }
}

function handleAddCustomer(data) {
  const newId = customers.value.length > 0 ? Math.max(...customers.value.map(c => c.id)) + 1 : 1
  const seq = String(newId).padStart(3, '0')
  customers.value.push({
    id: newId,
    customerNo: `C${seq}`,
    name: data.name,
    phone: data.phone,
    plate: data.plate,
    carModel: data.carModel
  })
}

async function handleAddProduct(data) {
  await fetch(`${API_BASE}/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...data, userId: currentUser.value.id, userName: currentUser.value.name })
  })
  await loadData()
}

async function handleEditProduct(data) {
  await fetch(`${API_BASE}/products/${data.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...data, userId: currentUser.value.id, userName: currentUser.value.name })
  })
  await loadData()
}

async function handleDeleteProduct(id) {
  if (confirm('確定要刪除此商品嗎？')) {
    await fetch(`${API_BASE}/products/${id}?userId=${currentUser.value.id}&userName=${encodeURIComponent(currentUser.value.name)}`, { method: 'DELETE' })
    await loadData()
  }
}

async function handleSellProduct(data) {
  const res = await fetch(`${API_BASE}/sales`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...data,
      userId: currentUser.value.id,
      userName: currentUser.value.name
    })
  })
  
  if (!res.ok) {
    const err = await res.json()
    alert(err.error || '銷售失敗！')
    return
  }
  
  await loadData()
}

async function handleAddPurchase(data) {
  const product = products.value.find(p => p.id === data.productId)
  if (!product) return
  
  await fetch(`${API_BASE}/purchases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      productId: product.id,
      productName: product.name,
      quantity: data.quantity,
      costPrice: data.costPrice,
      userId: currentUser.value.id,
      userName: currentUser.value.name
    })
  })
  
  await loadData()
}

async function handleAddCategory(name) {
  if (categories.value.includes(name)) {
    alert('此類別已存在！')
    return
  }
  await fetch(`${API_BASE}/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, userId: currentUser.value.id, userName: currentUser.value.name })
  })
  await loadData()
}

async function handleDeleteCategory(cat) {
  if (confirm('確定要刪除此類別嗎？')) {
    await fetch(`${API_BASE}/categories/${encodeURIComponent(cat)}?userId=${currentUser.value.id}&userName=${encodeURIComponent(currentUser.value.name)}`, { method: 'DELETE' })
    await loadData()
  }
}

async function handleAddUser(data) {
  const res = await fetch(`${API_BASE}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...data, userId: currentUser.value.id, userName: currentUser.value.name })
  })
  if (!res.ok) {
    const err = await res.json()
    alert(err.error || '新增失敗')
    return
  }
  await loadData()
}

async function handleEditUser(data) {
  await fetch(`${API_BASE}/users/${data.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 
      name: data.name, 
      role: data.role, 
      permissions: data.role === 'admin' ? null : data.permissions,
      userId: currentUser.value.id, 
      userName: currentUser.value.name 
    })
  })
  await loadData()
}

async function handleDeleteUser(id) {
  if (confirm('確定要刪除此使用者嗎？')) {
    const res = await fetch(`${API_BASE}/users/${id}?userId=${currentUser.value.id}&userName=${encodeURIComponent(currentUser.value.name)}`, { method: 'DELETE' })
    if (!res.ok) {
      const err = await res.json()
      alert(err.error || '刪除失敗')
      return
    }
    await loadData()
  }
}

async function handleExportData() {
  const res = await fetch(`${API_BASE}/export`)
  const data = await res.json()
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `inventory-backup-${new Date().toISOString().split('T')[0]}.json`
  a.click()
  URL.revokeObjectURL(url)
}

async function handleImportData(file) {
  const reader = new FileReader()
  reader.onload = async (e) => {
    try {
      const data = JSON.parse(e.target.result)
      await fetch(`${API_BASE}/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })
      await loadData()
      alert('資料匯入成功！')
    } catch (err) {
      alert('檔案格式錯誤！')
    }
  }
  reader.readAsText(file)
}

async function handleResetData() {
  if (confirm('確定要重置所有資料嗎？此動作無法復原！')) {
    await fetch(`${API_BASE}/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser.value.id, userName: currentUser.value.name })
    })
    await loadData()
    alert('資料已重置！')
  }
}

function handleExportExcel(type, extraData) {
  if (type === 'inventory') {
    exportInventoryExcel()
  } else if (type === 'sales') {
    exportSalesExcel()
  } else if (type === 'purchases') {
    exportPurchasesExcel()
  } else if (type === 'reports') {
    exportReportsExcel(extraData)
  }
}

function exportInventoryExcel() {
  const data = products.value.map(p => ({
    '編號': p.id,
    '商品名稱': p.name,
    '類別': p.category,
    '庫存數量': p.quantity,
    '進貨價': p.costPrice,
    '售價': p.sellPrice
  }))
  const worksheet = XLSX.utils.json_to_sheet(data)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, '庫存清單')
  XLSX.writeFile(workbook, '庫存清單.xlsx')
}

function exportSalesExcel() {
  const data = salesRecords.value.map(s => ({
    '日期': new Date(s.date).toLocaleString(),
    '商品名稱': s.productName,
    '數量': s.quantity,
    '單價': s.price,
    '小計': s.quantity * s.price,
    '操作人員': s.userName || ''
  }))
  const worksheet = XLSX.utils.json_to_sheet(data)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, '銷售記錄')
  XLSX.writeFile(workbook, '銷售記錄.xlsx')
}

function exportPurchasesExcel() {
  const data = purchaseRecords.value.map(p => ({
    '日期': new Date(p.date).toLocaleString(),
    '商品名稱': p.productName,
    '數量': p.quantity,
    '進貨價': p.costPrice,
    '操作人員': p.userName || ''
  }))
  const worksheet = XLSX.utils.json_to_sheet(data)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, '進貨記錄')
  XLSX.writeFile(workbook, '進貨記錄.xlsx')
}

function exportReportsExcel(extraData) {
  const data = extraData?.topProducts?.value?.map?.((p, i) => ({
    '排名': i + 1,
    '商品名稱': p.productName,
    '銷售數量': p.totalQuantity,
    '銷售金額': p.totalAmount
  })) || []
  
  const summary = [
    { '項目': '統計時間', '值': extraData?.periodLabel?.value || '' },
    { '項目': '銷售金額', '值': extraData?.reportSales?.value || 0 },
    { '項目': '利潤', '值': extraData?.reportProfit?.value || 0 },
    { '項目': '銷售數量', '值': extraData?.reportQuantity?.value || 0 },
    { '項目': '交易筆數', '值': extraData?.reportCount?.value || 0 }
  ]
  
  const worksheet1 = XLSX.utils.json_to_sheet(summary)
  const worksheet2 = XLSX.utils.json_to_sheet(data)
  
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet1, '統計摘要')
  XLSX.utils.book_append_sheet(workbook, worksheet2, '銷售排行')
  XLSX.writeFile(workbook, '銷售報表.xlsx')
}

async function changePassword() {
  if (passwordForm.value.newPassword !== passwordForm.value.confirmPassword) {
    alert('兩次輸入的新密碼不一致！')
    return
  }
  
  const res = await fetch(`${API_BASE}/users/${currentUser.value.id}/change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      oldPassword: passwordForm.value.oldPassword,
      newPassword: passwordForm.value.newPassword,
      userId: currentUser.value.id,
      userName: currentUser.value.name
    })
  })
  
  if (!res.ok) {
    const err = await res.json()
    alert(err.error || '修改失敗')
    return
  }
  
  alert('密碼修改成功！')
  showChangePasswordModal.value = false
  passwordForm.value = { oldPassword: '', newPassword: '', confirmPassword: '' }
}

onMounted(() => {
})
</script>
