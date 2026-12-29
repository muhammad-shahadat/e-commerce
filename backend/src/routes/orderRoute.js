import express from 'express'

import {
  handleCreateOrder,
  handleGetOrder,
  handleGetOrders,
  handleUpdateOrder,
} from '../controllers/orderController.js'
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js'

const router = express.Router()

router.post('/', handleCreateOrder)
router.get('/', requireAuth, requireAdmin, handleGetOrders)
router.get('/:id', requireAuth, requireAdmin, handleGetOrder) //id -> order_id
router.patch('/:id', requireAuth, requireAdmin, handleUpdateOrder) //id -> order_id

export default router
