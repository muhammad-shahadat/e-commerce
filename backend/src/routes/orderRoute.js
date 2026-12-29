import express from 'express'

import {
  handleCreateOrder,
  handleGetOrder,
  handleGetOrders,
  handleTrackOrder,
  handleUpdateOrder,
} from '../controllers/orderController.js'
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js'
import { publicWriteLimiter } from '../middleware/rateLimiters.js'

const router = express.Router()

router.post('/', publicWriteLimiter, handleCreateOrder)
router.get('/', requireAuth, requireAdmin, handleGetOrders)
router.get('/track', publicWriteLimiter, handleTrackOrder)
router.get('/:id', requireAuth, requireAdmin, handleGetOrder) //id -> order_id
router.patch('/:id', requireAuth, requireAdmin, handleUpdateOrder) //id -> order_id

export default router
