import express from 'express'
import { handleGetLowStockProducts } from '../controllers/inventoryController.js'
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js'

const router = express.Router()

//GET /api/admin/inventory/low-stock
router.get('/low-stock', requireAuth, requireAdmin, handleGetLowStockProducts)

export default router
