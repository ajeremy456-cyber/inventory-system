<template>
  <div class="card">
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
</template>

<script setup>
const props = defineProps({
  logs: { type: Array, default: () => [] }
})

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
