import express from 'express'
import {
  handleGetDashboardStats,
  handleGetDashboardCharts,
} from '../controllers/dashboardController.js'
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js'

const router = express.Router()

// GET /api/admin/dashboard/stats
router.get('/stats', requireAuth, requireAdmin, handleGetDashboardStats)

// GET /api/admin/dashboard/charts
router.get('/charts', requireAuth, requireAdmin, handleGetDashboardCharts)

export default router
