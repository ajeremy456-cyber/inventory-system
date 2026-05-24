<template>
  <div class="login-container">
    <div class="login-card">
      <h2>🏪 庫存管理系統</h2>
      <form @submit.prevent="handleSubmit">
        <div class="form-group">
          <label>帳號</label>
          <input v-model="form.username" type="text" required />
        </div>
        <div class="form-group">
          <label>密碼</label>
          <input v-model="form.password" type="password" required />
        </div>
        <button type="submit" class="btn btn-primary" style="width: 100%;">
          登入
        </button>
      </form>
      <p class="login-hint">預設帳號: admin / 密碼: admin</p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const emit = defineEmits(['login'])

const form = ref({
  username: '',
  password: ''
})

function handleSubmit() {
  emit('login', form.value)
  form.value = { username: '', password: '' }
}
</script>
