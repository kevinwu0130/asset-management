const jwt = require('jsonwebtoken')
const prisma = require('../lib/prisma')

async function authenticate(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) return res.status(401).json({ error: '未授權，請先登入' })

  let decoded
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET)
  } catch {
    return res.status(401).json({ error: 'Token 無效或已過期' })
  }

  try {
    // Re-check against the DB so disabled users / role changes take effect
    // immediately instead of waiting for the token to expire.
    const user = await prisma.user.findUnique({
      where: { id: decoded.id ?? decoded.userId },
      select: { id: true, name: true, email: true, role: true, isActive: true }
    })
    if (!user || !user.isActive) {
      return res.status(401).json({ error: '帳號已停用或不存在' })
    }
    req.user = user
    next()
  } catch (err) {
    next(err)
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: '權限不足' })
    }
    next()
  }
}

module.exports = { authenticate, requireRole }
