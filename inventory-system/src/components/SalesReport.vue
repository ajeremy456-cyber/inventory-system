<template>
  <div class="card">
    <div class="search-bar">
      <h3>銷售報表</h3>
      <select v-model="period">
        <option value="daily">今日</option>
        <option value="weekly">本週</option>
        <option value="monthly">本月</option>
        <option value="all">全部</option>
      </select>
      <button class="btn btn-success" @click="exportExcel">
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
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  salesRecords: { type: Array, default: () => [] },
  products: { type: Array, default: () => [] }
})

const emit = defineEmits(['export-excel'])

const period = ref('daily')

const filteredReportRecords = computed(() => {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  
  return props.salesRecords.filter(record => {
    const recordDate = new Date(record.date)
    switch (period.value) {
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
    const product = props.products.find(p => p.id === record.productId)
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
    .sort((a, b) => b.totalQuantity - a.totalQuantity)
    .slice(0, 10)
})

const periodLabel = computed(() => {
  switch (period.value) {
    case 'daily': return '今日'
    case 'weekly': return '本週'
    case 'monthly': return '本月'
    default: return '全部'
  }
})

function exportExcel() {
  emit('export-excel', 'reports', { period, periodLabel, reportSales, reportProfit, reportQuantity, reportCount, topProducts })
}
</script>
