const BASE = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api'
const UPLOADS_BASE = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/uploads` : '/uploads'

function getToken() {
  return localStorage.getItem('token')
}

async function request(method, path, body, isForm = false) {
  const headers = {}
  const token = getToken()
  if (token) headers['Authorization'] = `Bearer ${token}`
  if (!isForm) headers['Content-Type'] = 'application/json'

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: isForm ? body : (body ? JSON.stringify(body) : undefined)
  })

  // Don't hijack the login request's own 401 — let it surface as an error so
  // the form can show "帳號或密碼錯誤".
  if (res.status === 401 && path !== '/auth/login') {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.location.href = '/login'
    return
  }

  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || '請求失敗')
  return data
}

// Authenticated file download — sends the token in the Authorization header
// (never in the URL) and saves the response blob.
async function downloadFile(path, fallbackName) {
  const token = getToken()
  const res = await fetch(`${BASE}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  })
  if (res.status === 401) {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.location.href = '/login'
    return
  }
  if (!res.ok) throw new Error('下載失敗')

  // Prefer the server-provided filename if present
  let name = fallbackName
  const cd = res.headers.get('Content-Disposition') || ''
  const m = cd.match(/filename\*?=(?:UTF-8''|")?([^";]+)/i)
  if (m) name = decodeURIComponent(m[1])

  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  delete: (path) => request('DELETE', path),
  upload: (path, form) => request('POST', path, form, true),

  // Typed helpers
  auth: {
    login: (email, password) => request('POST', '/auth/login', { email, password }),
    me: () => request('GET', '/auth/me')
  },
  assets: {
    list: (params = {}) => request('GET', '/assets?' + new URLSearchParams(params)),
    get: (id) => request('GET', `/assets/${id}`),
    create: (data) => request('POST', '/assets', data),
    update: (id, data) => request('PUT', `/assets/${id}`, data),
    delete: (id) => request('DELETE', `/assets/${id}`),
    exportCsv: () => downloadFile('/assets/export/csv', 'assets.csv'),
    importCsv: (file) => {
      const form = new FormData()
      form.append('file', file)
      return request('POST', '/assets/import/csv', form, true)
    }
  },
  loans: {
    list: (params = {}) => request('GET', '/loans?' + new URLSearchParams(params)),
    create: (data) => request('POST', '/loans', data),
    approve: (id) => request('PUT', `/loans/${id}/approve`),
    reject: (id, rejectReason) => request('PUT', `/loans/${id}/reject`, { rejectReason }),
    return: (id) => request('PUT', `/loans/${id}/return`)
  },
  categories: {
    list: () => request('GET', '/categories'),
    create: (data) => request('POST', '/categories', data),
    delete: (id) => request('DELETE', `/categories/${id}`)
  },
  locations: {
    list: () => request('GET', '/locations'),
    create: (data) => request('POST', '/locations', data),
    delete: (id) => request('DELETE', `/locations/${id}`)
  },
  users: {
    list: () => request('GET', '/users'),
    create: (data) => request('POST', '/users', data),
    update: (id, data) => request('PUT', `/users/${id}`, data),
    delete: (id) => request('DELETE', `/users/${id}`)
  },
  dashboard: {
    get: () => request('GET', '/dashboard')
  },
  logs: {
    list: (params = {}) => request('GET', '/logs?' + new URLSearchParams(params))
  },
  reports: {
    summary: (params = {}) => request('GET', '/reports/summary?' + new URLSearchParams(params)),
    inventory: (params = {}) => request('GET', '/reports/inventory?' + new URLSearchParams(params)),
    exportInventory: (params = {}) =>
      downloadFile('/reports/inventory/export?' + new URLSearchParams(params), 'inventory.csv'),
    exportInventoryXlsx: (params = {}) =>
      downloadFile('/reports/inventory/export-xlsx?' + new URLSearchParams(params), 'inventory.xlsx'),
    exportAssetsXlsx: () =>
      downloadFile('/reports/assets/export-xlsx', 'assets.xlsx')
  },
  maintenance: {
    listByAsset: (assetId) => request('GET', `/maintenance/asset/${assetId}`),
    create: (data) => request('POST', '/maintenance', data),
    update: (id, data) => request('PUT', `/maintenance/${id}`, data),
    delete: (id) => request('DELETE', `/maintenance/${id}`)
  },
  attachments: {
    listByAsset: (assetId) => request('GET', `/attachments/asset/${assetId}`),
    upload: (assetId, file) => {
      const form = new FormData()
      form.append('file', file)
      return request('POST', `/attachments/asset/${assetId}`, form, true)
    },
    delete: (id) => request('DELETE', `/attachments/${id}`),
    url: (filename) => `${UPLOADS_BASE}/${filename}`
  }
}
