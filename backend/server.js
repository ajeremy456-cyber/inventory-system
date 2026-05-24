const express = require('express')
const cors = require('cors')
const initSqlJs = require('sql.js')
const path = require('path')
const os = require('os')
const fs = require('fs')
const crypto = require('crypto')
const machineId = require('node-machine-id')

const app = express()
const PORT = 3000

const DB_PATH = path.join(__dirname, 'inventory.db')
const FRONTEND_PATH = path.join(__dirname, '../frontend')
app.use(express.static(FRONTEND_PATH))

let customIP = null
try {
  const configPath = path.join(__dirname, 'config.json')
  if (fs.existsSync(configPath)) {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'))
    customIP = config.ip
  }
} catch (e) {}

let db = null
let SQL = null

function getLocalIP() {
  if (customIP) return customIP
  
  const interfaces = os.networkInterfaces()
  const candidates = []
  
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        candidates.push(iface.address)
      }
    }
  }
  
  const preferred = candidates.find(ip => 
    ip.startsWith('192.168.') || 
    ip.startsWith('10.')
  )
  
  return preferred || candidates[0] || 'localhost'
}

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex')
}

async function initDatabase() {
  SQL = await initSqlJs()
  
  let dbBuffer = null
  if (fs.existsSync(DB_PATH)) {
    dbBuffer = fs.readFileSync(DB_PATH)
  }
  
  db = new SQL.Database(dbBuffer)
  
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE
    )
  `)
  
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 0,
      costPrice REAL NOT NULL DEFAULT 0,
      sellPrice REAL NOT NULL DEFAULT 0
    )
  `)
  
  db.exec(`
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      productId INTEGER NOT NULL,
      productName TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL,
      userId INTEGER,
      userName TEXT,
      memberId INTEGER
    )
  `)
  
  db.exec(`
    CREATE TABLE IF NOT EXISTS purchases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      productId INTEGER NOT NULL,
      productName TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      costPrice REAL NOT NULL,
      userId INTEGER,
      userName TEXT
    )
  `)
  
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      permissions TEXT,
      createdAt TEXT NOT NULL
    )
  `)
  
  db.exec(`
    CREATE TABLE IF NOT EXISTS operation_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      userId INTEGER,
      userName TEXT,
      action TEXT NOT NULL,
      details TEXT
    )
  `)
  
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `)
  

  
  const defaultCategories = ['電子產品', '服飾', '食品', '文具', '家具', '其他']
  const insertCategory = db.prepare('INSERT OR IGNORE INTO categories (name) VALUES (?)')
  defaultCategories.forEach(cat => insertCategory.run([cat]))
  
  const userCount = db.exec('SELECT COUNT(*) as count FROM users')[0].values[0][0]
  if (userCount === 0) {
    const defaultPermissions = JSON.stringify({
      inventory: true,
      sales: true,
      purchases: true,
      reports: true,
      users: true,
      logs: true,
      settings: true
    })
    const insertUser = db.prepare(`
      INSERT INTO users (username, password, name, role, permissions, createdAt)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    insertUser.run(['admin', hashPassword('admin'), '管理員', 'admin', defaultPermissions, new Date().toISOString()])
  }
  
  const productCount = db.exec('SELECT COUNT(*) as count FROM products')[0].values[0][0]
  if (productCount === 0) {
    const insertProduct = db.prepare(`
      INSERT INTO products (name, category, quantity, costPrice, sellPrice)
      VALUES (?, ?, ?, ?, ?)
    `)
    insertProduct.run(['無線滑鼠', '電子產品', 50, 150, 299])
  }
  
  saveDatabase()
  //下面這兩段是綁定主機板授權的程式碼
  // const currentMachineId = await machineId.machineId()
  // const storedMachineIdResult = queryAll('SELECT * FROM settings WHERE key = ?', ['machine_id'])
  
  // if (storedMachineIdResult.length === 0) {
  //   run('INSERT INTO settings (key, value) VALUES (?, ?)', ['machine_id', currentMachineId])
  //   console.log('✅ 已註冊此電腦')
  // } else {
  //   if (storedMachineIdResult[0].value !== currentMachineId) {
  //     console.error('========================================')
  //     console.error('❌ 錯誤：此軟體已綁定其他電腦！')
  //     console.error('   請聯繫廠商取得授權')
  //     console.error('========================================')
  //     process.exit(1)
  //   }
  //   console.log('✅ 硬體驗證通過')
  // }
  //到這邊
}

function saveDatabase() {
  const data = db.export()
  const buffer = Buffer.from(data)
  fs.writeFileSync(DB_PATH, buffer)
}

function queryAll(sql, params = []) {
  const stmt = db.prepare(sql)
  const result = []
  stmt.bind(params)
  while (stmt.step()) {
    const row = stmt.getAsObject()
    result.push(row)
  }
  stmt.free()
  return result
}

function queryOne(sql, params = []) {
  const results = queryAll(sql, params)
  return results.length > 0 ? results[0] : null
}

function run(sql, params = []) {
  const stmt = db.prepare(sql)
  stmt.run(params)
  const lastId = db.exec('SELECT last_insert_rowid() as id')[0].values[0][0]
  stmt.free()
  saveDatabase()
  return lastId
}

function addLog(userId, userName, action, details = '') {
  run(
    'INSERT INTO operation_logs (date, userId, userName, action, details) VALUES (?, ?, ?, ?, ?)',
    [new Date().toISOString(), userId, userName, action, details]
  )
}

app.use(cors())
app.use(express.json())

app.post('/api/login', (req, res) => {
  const { username, password } = req.body
  const user = queryOne('SELECT * FROM users WHERE username = ?', [username])
  
  if (!user) {
    return res.status(401).json({ error: '帳號或密碼錯誤' })
  }
  
  if (user.password !== hashPassword(password)) {
    return res.status(401).json({ error: '帳號或密碼錯誤' })
  }
  
  addLog(user.id, user.name, '登入')
  
  res.json({
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    permissions: user.permissions ? JSON.parse(user.permissions) : null
  })
})

app.get('/api/categories', (req, res) => {
  const categories = queryAll('SELECT name FROM categories ORDER BY name')
  res.json(categories.map(c => c.name))
})

app.post('/api/categories', (req, res) => {
  const { name, userId, userName } = req.body
  try {
    const id = run('INSERT INTO categories (name) VALUES (?)', [name])
    addLog(userId, userName, '新增類別', name)
    res.json({ success: true, id })
  } catch (err) {
    res.status(400).json({ error: '類別已存在' })
  }
})

app.delete('/api/categories/:name', (req, res) => {
  const { name } = req.params
  const { userId, userName } = req.query
  run('DELETE FROM categories WHERE name = ?', [name])
  addLog(userId, userName, '刪除類別', name)
  res.json({ success: true })
})

app.get('/api/products', (req, res) => {
  const products = queryAll('SELECT * FROM products ORDER BY id')
  res.json(products)
})

app.post('/api/products', (req, res) => {
  const { name, category, quantity, costPrice, sellPrice, userId, userName } = req.body
  const id = run(
    'INSERT INTO products (name, category, quantity, costPrice, sellPrice) VALUES (?, ?, ?, ?, ?)',
    [name, category, quantity, costPrice, sellPrice]
  )
  const product = queryOne('SELECT * FROM products WHERE id = ?', [id])
  addLog(userId, userName, '新增商品', `${name} (${quantity})`)
  res.json(product)
})

app.put('/api/products/:id', (req, res) => {
  const { id } = req.params
  const { name, category, quantity, costPrice, sellPrice, userId, userName } = req.body
  run(
    'UPDATE products SET name = ?, category = ?, quantity = ?, costPrice = ?, sellPrice = ? WHERE id = ?',
    [name, category, quantity, costPrice, sellPrice, id]
  )
  const product = queryOne('SELECT * FROM products WHERE id = ?', [id])
  addLog(userId, userName, '編輯商品', name)
  res.json(product)
})

app.delete('/api/products/:id', (req, res) => {
  const { id } = req.params
  const { userId, userName } = req.query
  const product = queryOne('SELECT * FROM products WHERE id = ?', [id])
  run('DELETE FROM products WHERE id = ?', [id])
  addLog(userId, userName, '刪除商品', product ? product.name : id)
  res.json({ success: true })
})

app.get('/api/sales', (req, res) => {
  const sales = queryAll('SELECT * FROM sales ORDER BY date DESC')
  res.json(sales)
})

app.post('/api/sales', (req, res) => {
  const { items, userId, userName } = req.body
  
  for (const item of items) {
    const product = queryOne('SELECT * FROM products WHERE id = ?', [item.productId])
    if (!product) {
      return res.status(404).json({ error: `商品 ${item.productId} 不存在` })
    }
    if (product.quantity < item.quantity) {
      return res.status(400).json({ error: `${product.name} 庫存不足` })
    }
  }
  
  const saleIds = []
  for (const item of items) {
    run('UPDATE products SET quantity = quantity - ? WHERE id = ?', [item.quantity, item.productId])
    
    const id = run(
      'INSERT INTO sales (date, productId, productName, quantity, price, userId, userName) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [new Date().toISOString(), item.productId, item.productName, item.quantity, item.price, userId, userName]
    )
    saleIds.push(id)
  }
  
  addLog(userId, userName, '賣出商品', `${items.length} 項商品`)
  
  const sales = saleIds.map(id => queryOne('SELECT * FROM sales WHERE id = ?', [id]))
  res.json(sales)
})

app.get('/api/purchases', (req, res) => {
  const purchases = queryAll('SELECT * FROM purchases ORDER BY date DESC')
  res.json(purchases)
})

app.post('/api/purchases', (req, res) => {
  const { productId, productName, quantity, costPrice, userId, userName } = req.body
  
  run('UPDATE products SET quantity = quantity + ?, costPrice = ? WHERE id = ?', [quantity, costPrice, productId])
  
  const id = run(
    'INSERT INTO purchases (date, productId, productName, quantity, costPrice, userId, userName) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [new Date().toISOString(), productId, productName, quantity, costPrice, userId, userName]
  )
  
  addLog(userId, userName, '進貨', `${productName} x${quantity}`)
  
  const purchase = queryOne('SELECT * FROM purchases WHERE id = ?', [id])
  res.json(purchase)
})

app.get('/api/users', (req, res) => {
  const users = queryAll('SELECT id, username, name, role, permissions, createdAt FROM users ORDER BY id')
  const usersWithParsedPermissions = users.map(u => ({
    ...u,
    permissions: u.permissions ? JSON.parse(u.permissions) : null
  }))
  res.json(usersWithParsedPermissions)
})

app.post('/api/users', (req, res) => {
  const { username, password, name, role, permissions, userId, userName } = req.body
  try {
    const permissionsStr = permissions ? JSON.stringify(permissions) : null
    const id = run(
      'INSERT INTO users (username, password, name, role, permissions, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
      [username, hashPassword(password), name, role, permissionsStr, new Date().toISOString()]
    )
    addLog(userId, userName, '新增使用者', `${name} (${username})`)
    const user = queryOne('SELECT id, username, name, role, permissions, createdAt FROM users WHERE id = ?', [id])
    res.json({
      ...user,
      permissions: user.permissions ? JSON.parse(user.permissions) : null
    })
  } catch (err) {
    res.status(400).json({ error: '帳號已存在' })
  }
})

app.put('/api/users/:id', (req, res) => {
  const { id } = req.params
  const { name, role, permissions, userId, userName } = req.body
  const permissionsStr = permissions ? JSON.stringify(permissions) : null
  run('UPDATE users SET name = ?, role = ?, permissions = ? WHERE id = ?', [name, role, permissionsStr, id])
  addLog(userId, userName, '編輯使用者', name)
  const user = queryOne('SELECT id, username, name, role, permissions, createdAt FROM users WHERE id = ?', [id])
  res.json({
    ...user,
    permissions: user.permissions ? JSON.parse(user.permissions) : null
  })
})

app.delete('/api/users/:id', (req, res) => {
  const { id } = req.params
  const { userId, userName } = req.query
  const user = queryOne('SELECT * FROM users WHERE id = ?', [id])
  if (user && user.username === 'admin') {
    return res.status(400).json({ error: '無法刪除管理員帳號' })
  }
  run('DELETE FROM users WHERE id = ?', [id])
  addLog(userId, userName, '刪除使用者', user ? user.name : id)
  res.json({ success: true })
})

app.post('/api/users/:id/change-password', (req, res) => {
  const { id } = req.params
  const { oldPassword, newPassword, userId, userName } = req.body
  const user = queryOne('SELECT * FROM users WHERE id = ?', [id])
  
  if (!user) {
    return res.status(404).json({ error: '使用者不存在' })
  }
  
  if (user.password !== hashPassword(oldPassword)) {
    return res.status(400).json({ error: '舊密碼錯誤' })
  }
  
  run('UPDATE users SET password = ? WHERE id = ?', [hashPassword(newPassword), id])
  addLog(userId, userName, '變更密碼', user.name)
  res.json({ success: true })
})

app.get('/api/logs', (req, res) => {
  const logs = queryAll('SELECT * FROM operation_logs ORDER BY date DESC LIMIT 500')
  res.json(logs)
})

app.get('/api/export', (req, res) => {
  const products = queryAll('SELECT * FROM products')
  const sales = queryAll('SELECT * FROM sales')
  const purchases = queryAll('SELECT * FROM purchases')
  const categories = queryAll('SELECT name FROM categories')
  const users = queryAll('SELECT id, username, name, role, createdAt FROM users')
  
  res.json({
    products,
    salesRecords: sales,
    purchaseRecords: purchases,
    categories: categories.map(c => c.name),
    users,
    exportDate: new Date().toISOString()
  })
})

app.post('/api/import', (req, res) => {
  const { products, salesRecords, purchaseRecords, categories, users } = req.body
  
  run('DELETE FROM products')
  run('DELETE FROM sales')
  run('DELETE FROM purchases')
  run('DELETE FROM categories')
  
  if (categories && categories.length > 0) {
    const insertCat = db.prepare('INSERT INTO categories (name) VALUES (?)')
    categories.forEach(cat => insertCat.run([cat]))
    insertCat.free()
  }
  
  if (products && products.length > 0) {
    const insertProd = db.prepare(`
      INSERT INTO products (id, name, category, quantity, costPrice, sellPrice)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    products.forEach(p => insertProd.run([p.id, p.name, p.category, p.quantity, p.costPrice, p.sellPrice]))
    insertProd.free()
  }
  
  if (salesRecords && salesRecords.length > 0) {
    const insertSale = db.prepare(`
      INSERT INTO sales (id, date, productId, productName, quantity, price, userId, userName)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    salesRecords.forEach(s => insertSale.run([s.id, s.date, s.productId, s.productName, s.quantity, s.price, s.userId, s.userName]))
    insertSale.free()
  }
  
  if (purchaseRecords && purchaseRecords.length > 0) {
    const insertPurchase = db.prepare(`
      INSERT INTO purchases (id, date, productId, productName, quantity, costPrice, userId, userName)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    purchaseRecords.forEach(p => insertPurchase.run([p.id, p.date, p.productId, p.productName, p.quantity, p.costPrice, p.userId, p.userName]))
    insertPurchase.free()
  }
  
  saveDatabase()
  res.json({ success: true })
})



app.post('/api/reset', (req, res) => {
  const { userId, userName } = req.body
  
  run('DELETE FROM products')
  run('DELETE FROM sales')
  run('DELETE FROM purchases')
  run('DELETE FROM categories')
  run('DELETE FROM operation_logs')
  
  const defaultCategories = ['電子產品', '服飾', '食品', '文具', '家具', '其他']
  const insertCategory = db.prepare('INSERT OR IGNORE INTO categories (name) VALUES (?)')
  defaultCategories.forEach(cat => insertCategory.run([cat]))
  insertCategory.free()
  
  const insertProduct = db.prepare(`
    INSERT INTO products (name, category, quantity, costPrice, sellPrice)
    VALUES (?, ?, ?, ?, ?)
  `)
  insertProduct.run(['無線滑鼠', '電子產品', 50, 150, 299])
  insertProduct.free()
  
  addLog(userId, userName, '重置系統')
  
  saveDatabase()
  res.json({ success: true })
})

async function startServer() {
  await initDatabase()
  
  const localIP = getLocalIP()
  
  function tryListen(port) {
    const server = app.listen(port, '0.0.0.0', () => {
      console.log(`🚀 庫存管理系統已啟動`)
      console.log(`   本機存取: http://localhost:${port}`)
      console.log(`   區域網路存取: http://${localIP}:${port}`)
      console.log(``)
      console.log(`💡 所有電腦請打開: http://${localIP}:${port}`)
    })
    
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.log(`Port ${port} 已被占用，嘗試 Port ${port + 1}...`)
        tryListen(port + 1)
      } else {
        console.error('啟動失敗:', err)
      }
    })
  }
  
  tryListen(PORT)
}

startServer()
