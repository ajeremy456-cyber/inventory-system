const getBackendUrl = () => {
  const hostname = window.location.hostname
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://localhost:3000/api'
  }
  return `http://${hostname}:3000/api`
}

export const API_BASE = getBackendUrl()
