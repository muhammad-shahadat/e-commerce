import jwt from 'jsonwebtoken'
import createHttpError from 'http-errors'

import pool from '../../config/db.js'

export const getJwtSecret = () => {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET
  }

  if (process.env.NODE_ENV === 'production') {
    throw createHttpError(500, 'JWT_SECRET is not configured')
  }

  return 'development-only-admin-secret'
}

export const requireAuth = async (req, res, next) => {
  try {
    const token = req.cookies?.admin_token
    if (!token) {
      return next(createHttpError(401, 'Authentication required'))
    }

    let payload
    try {
      payload = jwt.verify(token, getJwtSecret())
    } catch {
      return next(createHttpError(401, 'Invalid or expired session'))
    }

    const { rows } = await pool.query(
      `SELECT id, name, username, email, role, is_banned
       FROM users
       WHERE id = $1`,
      [payload.sub],
    )

    if (
      rows.length !== 1 ||
      rows[0].role !== 'admin' ||
      rows[0].is_banned
    ) {
      return next(createHttpError(401, 'Authentication required'))
    }

    req.admin = rows[0]
    next()
  } catch (error) {
    next(error)
  }
}

export const requireAdmin = (req, res, next) => {
  if (!req.admin || req.admin.role !== 'admin' || req.admin.is_banned) {
    next(createHttpError(403, 'Admin access required'))
    return
  }

  next()
}
