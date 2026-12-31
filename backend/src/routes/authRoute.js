import express from 'express'
import { body } from 'express-validator'

import {
  handleAdminLogin,
  handleAdminLogout,
  handleAdminMe,
  handleGuestAdminLogin,
} from '../controllers/authController.js'
import { requireAdmin, requireAuth } from '../middleware/authMiddleware.js'
import { authLoginLimiter, guestLoginLimiter } from '../middleware/rateLimiters.js'
import { validationErrorHandler } from '../middleware/validationHelper.js'

const router = express.Router()

router.post(
  '/login',
  authLoginLimiter,
  body('identifier').trim().notEmpty().withMessage('identifier is required'),
  body('password').isString().notEmpty().withMessage('password is required'),
  validationErrorHandler,
  handleAdminLogin,
)

router.post('/guest-login', guestLoginLimiter, handleGuestAdminLogin)

router.get('/me', requireAuth, requireAdmin, handleAdminMe)
router.post('/logout', requireAuth, requireAdmin, handleAdminLogout)

export default router
