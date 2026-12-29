import express from 'express'

import {
  handleCreateCategory,
  handleGetCategories,
} from '../controllers/categoryController.js'
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get('/', handleGetCategories)
router.post('/', requireAuth, requireAdmin, handleCreateCategory)

export default router
