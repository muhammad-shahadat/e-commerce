import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import createHttpError from 'http-errors'

import pool from '../../config/db.js'
import { getJwtSecret } from '../middleware/authMiddleware.js'
import { successResponse } from './responseController.js'

const COOKIE_NAME = 'admin_token'

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
})

const createAdminSession = async (res, admin) => {
  await pool.query(
    'UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = $1',
    [admin.id],
  )

  const token = jwt.sign(
    { role: 'admin' },
    getJwtSecret(),
    { subject: admin.id, expiresIn: '8h', issuer: 'ecommerce-api' },
  )

  res.cookie(COOKIE_NAME, token, {
    ...cookieOptions(),
    maxAge: 8 * 60 * 60 * 1000,
  })

  successResponse(res, {
    statusCode: 200,
    message: 'Login successful',
    payload: {
      id: admin.id,
      name: admin.name,
      username: admin.username,
      email: admin.email,
      role: admin.role,
    },
  })
}

export const handleAdminLogin = async (req, res, next) => {
  try {
    const identifier = String(req.body?.identifier || '').trim()
    const password = String(req.body?.password || '')

    if (!identifier || !password) {
      return next(createHttpError(400, 'Email or username and password are required'))
    }

    const { rows } = await pool.query(
      `SELECT id, name, username, email, hash_password, role, is_banned
       FROM users
       WHERE LOWER(email) = LOWER($1) OR LOWER(username) = LOWER($1)
       LIMIT 1`,
      [identifier],
    )

    const admin = rows[0]
    const passwordMatches =
      admin &&
      await bcrypt.compare(password, admin.hash_password)

    if (
      !admin ||
      !passwordMatches ||
      admin.role !== 'admin' ||
      admin.is_banned
    ) {
      return next(createHttpError(401, 'Invalid credentials'))
    }

    await createAdminSession(res, admin)
  } catch (error) {
    next(error)
  }
}

export const handleGuestAdminLogin = async (req, res, next) => {
  if (process.env.GUEST_LOGIN_ENABLED !== 'true') {
    return next(createHttpError(404, 'Not found'))
  }

  try {
    const { rows } = await pool.query(
      `SELECT id, name, username, email, role, is_banned
       FROM users
       WHERE LOWER(username) = LOWER($1)
       LIMIT 1`,
      ['demo'],
    )

    const admin = rows[0]
    if (!admin || admin.role !== 'admin' || admin.is_banned) {
      return next(createHttpError(503, 'Guest admin is unavailable'))
    }

    await createAdminSession(res, admin)
  } catch (error) {
    next(error)
  }
}

export const handleAdminMe = async (req, res) => {
  const { id, name, username, email, role } = req.admin
  successResponse(res, {
    statusCode: 200,
    message: 'Admin profile fetched successfully',
    payload: { id, name, username, email, role },
  })
}

export const handleAdminLogout = async (req, res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions())
  successResponse(res, {
    statusCode: 200,
    message: 'Logout successful',
    payload: {},
  })
}
