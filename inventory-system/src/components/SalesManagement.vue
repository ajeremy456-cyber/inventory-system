<template>
  <div class="card">
    <div class="sales-header">
      <h3>銷售記錄</h3>
      <button class="btn btn-success" @click="exportExcel">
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
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  salesRecords: { type: Array, default: () => [] },
  products: { type: Array, default: () => [] }
})

const emit = defineEmits(['export-excel'])

const todayTotal = computed(() => {
  const today = new Date().toDateString()
  return props.salesRecords
    .filter(record => new Date(record.date).toDateString() === today)
    .reduce((sum, record) => sum + (record.quantity * record.price), 0)
})

const totalSales = computed(() => {
  return props.salesRecords.reduce((sum, record) => sum + (record.quantity * record.price), 0)
})

const todayProfit = computed(() => {
  const today = new Date().toDateString()
  return props.salesRecords
    .filter(record => new Date(record.date).toDateString() === today)
    .reduce((sum, record) => {
      const product = props.products.find(p => p.id === record.productId)
      const costPrice = product ? product.costPrice : (record.price * 0.6)
      return sum + (record.quantity * (record.price - costPrice))
    }, 0)
})

const totalProfit = computed(() => {
  return props.salesRecords.reduce((sum, record) => {
    const product = props.products.find(p => p.id === record.productId)
    const costPrice = product ? product.costPrice : (record.price * 0.6)
    return sum + (record.quantity * (record.price - costPrice))
  }, 0)
})

function exportExcel() {
  emit('export-excel', 'sales')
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
