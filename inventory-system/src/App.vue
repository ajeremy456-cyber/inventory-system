<template>
  <div class="container">
    <div v-if="!currentUser" class="login-container">
      <div class="login-card">
        <h2>🏪 庫存管理系統</h2>
        <form @submit.prevent="handleLogin">
          <div class="form-group">
            <label>帳號</label>
            <input v-model="loginForm.username" type="text" required />
          </div>
          <div class="form-group">
            <label>密碼</label>
            <input v-model="loginForm.password" type="password" required />
          </div>
          <button type="submit" class="btn btn-primary" style="width: 100%;">
            登入
          </button>
        </form>
        <p class="login-hint">預設帳號: admin / 密碼: admin</p>
      </div>
    </div>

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

      <div v-if="currentTab === 'inventory'" class="card">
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
           <button class="btn btn-success" @click="exportInventoryExcel">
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
      </div>

      <div v-if="currentTab === 'sales'" class="card">
        <div class="sales-header">
          <h3>銷售記錄</h3>
          <button class="btn btn-success" @click="exportSalesExcel">
                      📊 匯出 Excel
          </button>
          <div class="sales-summary">
            <span>今日銷售：NT$ {{ todayTotal.toLocaleString() }}</span>
            <span>今日利潤：NT$ {{ todayProfit.toLocaleString() }}</span>
            <span>總銷售：NT$ {{ totalSales.toLocaleString() }}</span>
            <span>總利潤：NT$ {{ totalProfit.toLocaleString() }}</span>
          </div>
        </div>
        <div class="table-container">
          <table v-if="salesRecords.length > 0">
            <thead>
              <tr>
                <th>時間</th>
                <th>操作人員</th>
                <th>商品編號</th>
                <th>商品名稱</th>
                <th>數量</th>
                <th>售價</th>
                <th>小計</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in salesRecords" :key="record.id">
                <td>{{ formatDate(record.date) }}</td>
                <td>{{ record.userName || '-' }}</td>
                <td>{{ record.productId }}</td>
                <td>{{ record.productName }}</td>
                <td>{{ record.quantity }}</td>
                <td>NT$ {{ record.price.toLocaleString() }}</td>
                <td>NT$ {{ (record.quantity * record.price).toLocaleString() }}</td>
              </tr>
            </tbody>
          </table>
          <div v-else class="empty-state">
            <h3>沒有銷售記錄</h3>
            <p>開始銷售商品來建立記錄</p>
          </div>
        </div>
      </div>

      <div v-if="currentTab === 'purchase'" class="card">
        <div class="search-bar">
          <h3>進貨記錄</h3>
          <button class="btn btn-primary" @click="showPurchaseModal = true">
            + 新增進貨
          </button>
          <button class="btn btn-success" @click="exportPurchasesExcel">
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
      </div>

      <div v-if="currentTab === 'reports'" class="card">
        <div class="search-bar">
          <h3>銷售報表</h3>
          <select v-model="reportPeriod">
            <option value="daily">今日</option>
            <option value="weekly">本週</option>
            <option value="monthly">本月</option>
            <option value="all">全部</option>
          </select>
          <button class="btn btn-success" @click="exportReportsExcel">
                      📊 匯出 Excel
          </button>  
        </div>
 
        <div class="report-summary">
          <div class="report-card">
            <h4>銷售金額</h4>
            <p class="report-number">NT$ {{ reportSales.toLocaleString() }}</p>
          </div>
          <div class="report-card">
            <h4>利潤</h4>
            <p class="report-number profit">NT$ {{ reportProfit.toLocaleString() }}</p>
          </div>
          <div class="report-card">
            <h4>銷售數量</h4>
            <p class="report-number">{{ reportQuantity }}</p>
          </div>
          <div class="report-card">
            <h4>交易筆數</h4>
            <p class="report-number">{{ reportCount }}</p>
          </div>
        </div>
        <div class="table-container">
          <h4 style="margin-bottom: 16px;">商品銷售排行</h4>
          <table v-if="topProducts.length > 0">
            <thead>
              <tr>
                <th>排名</th>
                <th>商品名稱</th>
                <th>銷售數量</th>
                <th>銷售金額</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(product, index) in topProducts" :key="product.productId">
                <td>#{{ index + 1 }}</td>
                <td>{{ product.productName }}</td>
                <td>{{ product.totalQuantity }}</td>
                <td>NT$ {{ product.totalAmount.toLocaleString() }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div v-if="currentTab === 'users'" class="card">
        <div class="search-bar">
          <h3>使用者管理</h3>
          <button class="btn btn-primary" @click="showAddUserModal = true">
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
      </div>

      <div v-if="currentTab === 'logs'" class="card">
        <div class="search-bar">
          <h3>操作記錄</h3>
        </div>
        <div class="table-container">
          <table v-if="logs.length > 0">
            <thead>
              <tr>
                <th>時間</th>
                <th>操作人員</th>
                <th>動作</th>
                <th>細節</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="log in logs" :key="log.id">
                <td>{{ formatDate(log.date) }}</td>
                <td>{{ log.userName || '-' }}</td>
                <td>{{ log.action }}</td>
                <td>{{ log.details || '-' }}</td>
              </tr>
            </tbody>
          </table>
          <div v-else class="empty-state">
            <h3>沒有操作記錄</h3>
          </div>
        </div>
      </div>

      <div v-if="currentTab === 'admin'" class="card">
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

        <div v-if="currentUser.role === 'admin'">
          <h3 style="margin-bottom: 16px;">風險區域</h3>
          <button class="btn btn-danger" @click="resetData">
            🗑️ 重置所有資料
          </button>
        </div>
      </div>

      <div v-if="showAddModal || showEditModal" class="modal-overlay" @click.self="closeModal">
        <div class="modal">
          <h2>{{ showAddModal ? '新增商品' : '編輯商品' }}</h2>
          <form @submit.prevent="saveProduct">
            <div class="form-group">
              <label>商品名稱</label>
              <input v-model="formData.name" type="text" required />
            </div>
            <div class="form-group">
              <label>類別</label>
              <select v-model="formData.category" required>
                <option value="">請選擇類別</option>
                <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>數量</label>
              <input v-model.number="formData.quantity" type="number" min="0" required />
            </div>
            <div class="form-group">
              <label>進貨價</label>
              <input v-model.number="formData.costPrice" type="number" min="0" step="0.01" required />
            </div>
            <div class="form-group">
              <label>售價</label>
              <input v-model.number="formData.sellPrice" type="number" min="0" step="0.01" required />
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

      <div v-if="showPurchaseModal" class="modal-overlay" @click.self="closePurchaseModal">
        <div class="modal">
          <h2>新增進貨</h2>
          <form @submit.prevent="confirmPurchase">
            <div class="form-group">
              <label>選擇商品</label>
              <select v-model="purchaseForm.productId" required>
                <option value="">請選擇商品</option>
                <option v-for="product in products" :key="product.id" :value="product.id">
                  {{ product.name }} (目前庫存: {{ product.quantity }})
                </option>
              </select>
            </div>
            <div class="form-group">
              <label>進貨數量</label>
              <input v-model.number="purchaseForm.quantity" type="number" min="1" required />
            </div>
            <div class="form-group">
              <label>進貨價</label>
              <input v-model.number="purchaseForm.costPrice" type="number" min="0" step="0.01" required />
            </div>
            <div class="total-price" v-if="selectedProduct">
              <strong>總金額：NT$ {{ (purchaseForm.quantity * purchaseForm.costPrice).toLocaleString() }}</strong>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" @click="closePurchaseModal">
                取消
              </button>
              <button type="submit" class="btn btn-success">
                確認進貨
              </button>
            </div>
          </form>
        </div>
      </div>

      <div v-if="showAddUserModal || showEditUserModal" class="modal-overlay" @click.self="closeUserModal">
        <div class="modal" style="max-width: 600px;">
          <h2>{{ showAddUserModal ? '新增使用者' : '編輯使用者' }}</h2>
          <form @submit.prevent="saveUser">
            <div class="form-group" v-if="showAddUserModal">
              <label>帳號</label>
              <input v-model="userForm.username" type="text" required />
            </div>
            <div class="form-group" v-if="showAddUserModal">
              <label>密碼</label>
              <input v-model="userForm.password" type="password" required />
            </div>
            <div class="form-group">
              <label>姓名</label>
              <input v-model="userForm.name" type="text" required />
            </div>
            <div class="form-group">
              <label>角色</label>
              <select v-model="userForm.role" required>
                <option value="user">一般使用者</option>
                <option value="admin">管理員</option>
              </select>
            </div>
            <div class="form-group" v-if="userForm.role !== 'admin'">
              <label>可使用功能</label>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 8px;">
                <label style="display: flex; align-items: center; gap: 8px;">
                  <input type="checkbox" v-model="userForm.permissions.inventory" />
                  📦 庫存管理
                </label>
                <label style="display: flex; align-items: center; gap: 8px;">
                  <input type="checkbox" v-model="userForm.permissions.sales" />
                  💰 銷售記錄
                </label>
                <label style="display: flex; align-items: center; gap: 8px;">
                  <input type="checkbox" v-model="userForm.permissions.purchases" />
                  📥 進貨管理
                </label>
                <label style="display: flex; align-items: center; gap: 8px;">
                  <input type="checkbox" v-model="userForm.permissions.reports" />
                  📊 銷售報表
                </label>
                <label style="display: flex; align-items: center; gap: 8px;">
                  <input type="checkbox" v-model="userForm.permissions.users" />
                  👥 使用者管理
                </label>
                <label style="display: flex; align-items: center; gap: 8px;">
                  <input type="checkbox" v-model="userForm.permissions.logs" />
                  📝 操作記錄
                </label>
                <label style="display: flex; align-items: center; gap: 8px;">
                  <input type="checkbox" v-model="userForm.permissions.settings" />
                  ⚙️ 系統設定
                </label>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" @click="closeUserModal">
                取消
              </button>
              <button type="submit" class="btn btn-success">
                {{ showAddUserModal ? '新增' : '儲存' }}
              </button>
            </div>
          </form>
        </div>
      </div>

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
import { ref, computed, onMounted } from 'vue'
import { API_BASE } from './config.js'
import * as XLSX from 'xlsx'

const currentUser = ref(null)
const loginForm = ref({ username: '', password: '' })

const products = ref([])
const salesRecords = ref([])
const purchaseRecords = ref([])
const categories = ref([])
const users = ref([])
const logs = ref([])

const currentTab = ref('inventory')
const searchQuery = ref('')
const filterCategory = ref('')
const reportPeriod = ref('daily')
const newCategory = ref('')
const importInput = ref(null)

const showAddModal = ref(false)
const showEditModal = ref(false)
const showSellModal = ref(false)
const showPurchaseModal = ref(false)
const showAddUserModal = ref(false)
const showEditUserModal = ref(false)
const showChangePasswordModal = ref(false)

const editingId = ref(null)
const editingUserId = ref(null)
const sellingProduct = ref(null)
const sellQuantity = ref(1)

const formData = ref({
  name: '',
  category: '',
  quantity: 0,
  costPrice: 0,
  sellPrice: 0
})

const purchaseForm = ref({
  productId: null,
  quantity: 0,
  costPrice: 0
})

const userForm = ref({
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

function hasPermission(permission) {
  if (!currentUser.value) return false
  if (currentUser.value.role === 'admin') return true
  if (!currentUser.value.permissions) return false
  return currentUser.value.permissions[permission] === true
}

const passwordForm = ref({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const filteredProducts = computed(() => {
  return products.value.filter(product => {
    const matchesSearch = !searchQuery.value || 
      product.name.toLowerCase().includes(searchQuery.value.toLowerCase())
    const matchesCategory = !filterCategory.value || product.category === filterCategory.value
    return matchesSearch && matchesCategory
  })
})

const selectedProduct = computed(() => {
  return products.value.find(p => p.id === purchaseForm.value.productId)
})

const todayTotal = computed(() => {
  const today = new Date().toDateString()
  return salesRecords.value
    .filter(record => new Date(record.date).toDateString() === today)
    .reduce((sum, record) => sum + (record.quantity * record.price), 0)
})

const totalSales = computed(() => {
  return salesRecords.value.reduce((sum, record) => sum + (record.quantity * record.price), 0)
})

const todayProfit = computed(() => {
  const today = new Date().toDateString()
  return salesRecords.value
    .filter(record => new Date(record.date).toDateString() === today)
    .reduce((sum, record) => {
      const product = products.value.find(p => p.id === record.productId)
      const costPrice = product ? product.costPrice : (record.price * 0.6)
      return sum + (record.quantity * (record.price - costPrice))
    }, 0)
})

const totalProfit = computed(() => {
  return salesRecords.value.reduce((sum, record) => {
    const product = products.value.find(p => p.id === record.productId)
    const costPrice = product ? product.costPrice : (record.price * 0.6)
    return sum + (record.quantity * (record.price - costPrice))
  }, 0)
})

const filteredReportRecords = computed(() => {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  
  return salesRecords.value.filter(record => {
    const recordDate = new Date(record.date)
    switch (reportPeriod.value) {
      case 'daily':
        return recordDate >= today
      case 'weekly':
        return recordDate >= weekAgo
      case 'monthly':
        return recordDate >= monthStart
      default:
        return true
    }
  })
})

const reportSales = computed(() => {
  return filteredReportRecords.value.reduce((sum, r) => sum + (r.quantity * r.price), 0)
})

const reportProfit = computed(() => {
  return filteredReportRecords.value.reduce((sum, record) => {
    const product = products.value.find(p => p.id === record.productId)
    const costPrice = product ? product.costPrice : (record.price * 0.6)
    return sum + (record.quantity * (record.price - costPrice))
  }, 0)
})

const reportQuantity = computed(() => {
  return filteredReportRecords.value.reduce((sum, r) => sum + r.quantity, 0)
})

const reportCount = computed(() => {
  return filteredReportRecords.value.length
})

const topProducts = computed(() => {
  const productMap = {}
  filteredReportRecords.value.forEach(record => {
    if (!productMap[record.productId]) {
      productMap[record.productId] = {
        productId: record.productId,
        productName: record.productName,
        totalQuantity: 0,
        totalAmount: 0
      }
    }
    productMap[record.productId].totalQuantity += record.quantity
    productMap[record.productId].totalAmount += record.quantity * record.price
  })
  return Object.values(productMap)
    .sort((a, b) => b.totalQuantity - a.quantity)
    .slice(0, 10)
})

onMounted(() => {
})

async function handleLogin() {
  try {
    const res = await fetch(`${API_BASE}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(loginForm.value)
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
  loginForm.value = { username: '', password: '' }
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

function editProduct(product) {
  editingId.value = product.id
  formData.value = { ...product }
  showEditModal.value = true
}

async function deleteProduct(id) {
  if (confirm('確定要刪除此商品嗎？')) {
    await fetch(`${API_BASE}/products/${id}?userId=${currentUser.value.id}&userName=${encodeURIComponent(currentUser.value.name)}`, { method: 'DELETE' })
    await loadData()
  }
}

async function saveProduct() {
  if (showAddModal.value) {
    await fetch(`${API_BASE}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...formData.value, userId: currentUser.value.id, userName: currentUser.value.name })
    })
  } else {
    await fetch(`${API_BASE}/products/${editingId.value}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...formData.value, userId: currentUser.value.id, userName: currentUser.value.name })
    })
  }
  await loadData()
  closeModal()
}

function closeModal() {
  showAddModal.value = false
  showEditModal.value = false
  editingId.value = null
  formData.value = {
    name: '',
    category: '',
    quantity: 0,
    costPrice: 0,
    sellPrice: 0
  }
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

async function confirmSell() {
  if (sellQuantity.value > sellingProduct.value.quantity) {
    alert('庫存不足！')
    return
  }
  
  const res = await fetch(`${API_BASE}/sales`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      productId: sellingProduct.value.id,
      productName: sellingProduct.value.name,
      quantity: sellQuantity.value,
      price: sellingProduct.value.sellPrice,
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
  closeSellModal()
}

function closeSellModal() {
  showSellModal.value = false
  sellingProduct.value = null
  sellQuantity.value = 1
}

async function confirmPurchase() {
  const product = products.value.find(p => p.id === purchaseForm.value.productId)
  if (!product) return
  
  await fetch(`${API_BASE}/purchases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      productId: product.id,
      productName: product.name,
      quantity: purchaseForm.value.quantity,
      costPrice: purchaseForm.value.costPrice,
      userId: currentUser.value.id,
      userName: currentUser.value.name
    })
  })
  
  await loadData()
  closePurchaseModal()
}

function closePurchaseModal() {
  showPurchaseModal.value = false
  purchaseForm.value = {
    productId: null,
    quantity: 0,
    costPrice: 0
  }
}

async function addCategory() {
  if (!newCategory.value.trim()) return
  if (categories.value.includes(newCategory.value.trim())) {
    alert('此類別已存在！')
    return
  }
  await fetch(`${API_BASE}/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: newCategory.value.trim(), userId: currentUser.value.id, userName: currentUser.value.name })
  })
  newCategory.value = ''
  await loadData()
}

async function deleteCategory(cat) {
  if (confirm('確定要刪除此類別嗎？')) {
    await fetch(`${API_BASE}/categories/${encodeURIComponent(cat)}?userId=${currentUser.value.id}&userName=${encodeURIComponent(currentUser.value.name)}`, { method: 'DELETE' })
    await loadData()
  }
}

function editUser(user) {
  editingUserId.value = user.id
  userForm.value = {
    username: user.username,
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
  showEditUserModal.value = true
}

async function deleteUser(id) {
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

async function saveUser() {
  if (showAddUserModal.value) {
    const res = await fetch(`${API_BASE}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...userForm.value, userId: currentUser.value.id, userName: currentUser.value.name })
    })
    if (!res.ok) {
      const err = await res.json()
      alert(err.error || '新增失敗')
      return
    }
  } else {
    await fetch(`${API_BASE}/users/${editingUserId.value}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        name: userForm.value.name, 
        role: userForm.value.role, 
        permissions: userForm.value.role === 'admin' ? null : userForm.value.permissions,
        userId: currentUser.value.id, 
        userName: currentUser.value.name 
      })
    })
  }
  await loadData()
  closeUserModal()
}

function closeUserModal() {
  showAddUserModal.value = false
  showEditUserModal.value = false
  editingUserId.value = null
  userForm.value = { 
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

async function exportData() {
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

function triggerImport() {
  importInput.value.click()
}

async function importData(event) {
  const file = event.target.files[0]
  if (!file) return
  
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
  event.target.value = ''
}

async function resetData() {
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
// 庫存管理匯出 Excel
function exportInventoryExcel() {
  const data = filteredProducts.value.map(p => ({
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

// 銷售記錄匯出 Excel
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

// 進貨管理匯出 Excel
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

// 銷售報表匯出 Excel
function exportReportsExcel() {
  const data = topProducts.value.map((p, i) => ({
    '排名': i + 1,
    '商品名稱': p.productName,
    '銷售數量': p.totalQuantity,
    '銷售金額': p.totalAmount
  }))
  
  const summary = [
    { '項目': '統計時間', '值': reportPeriodLabel.value },
    { '項目': '銷售金額', '值': reportSales.value },
    { '項目': '利潤', '值': reportProfit.value },
    { '項目': '銷售數量', '值': reportQuantity.value },
    { '項目': '交易筆數', '值': reportCount.value }
  ]
  
  const worksheet1 = XLSX.utils.json_to_sheet(summary)
  const worksheet2 = XLSX.utils.json_to_sheet(data)
  
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet1, '統計摘要')
  XLSX.utils.book_append_sheet(workbook, worksheet2, '銷售排行')
  XLSX.writeFile(workbook, '銷售報表.xlsx')
}

// （選擇性）如果您需要報表週期的文字顯示
const reportPeriodLabel = computed(() => {
  switch (reportPeriod.value) {
    case 'daily': return '今日'
    case 'weekly': return '本週'
    case 'monthly': return '本月'
    default: return '全部'
  }
})
</script>
