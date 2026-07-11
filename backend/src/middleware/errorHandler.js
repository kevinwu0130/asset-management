function errorHandler(err, req, res, next) {
  console.error(`[${new Date().toISOString()}] ${err.message}`)

  // Map common Prisma errors to friendly responses instead of leaking raw
  // messages with a 500.
  if (err.code === 'P2025') {
    return res.status(404).json({ error: '找不到資料' })
  }
  if (err.code === 'P2002') {
    const field = Array.isArray(err.meta?.target) ? err.meta.target.join('、') : '欄位'
    return res.status(409).json({ error: `資料已存在（${field} 重複）` })
  }
  if (err.code === 'P2003') {
    return res.status(409).json({ error: '此資料被其他紀錄引用，無法刪除' })
  }

  const status = err.status || err.statusCode || 500
  res.status(status).json({
    error: err.message || '伺服器內部錯誤',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  })
}

module.exports = { errorHandler }
