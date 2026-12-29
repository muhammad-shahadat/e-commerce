import express from 'express'
import { body, query } from 'express-validator'

import {
  handleCreateCategory,
  handleDeleteCategory,
  handleGetCategories,
  handleUpdateCategory,
} from '../controllers/categoryController.js'
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js'
import {
  validateUuidParam,
  validationErrorHandler,
} from '../middleware/validationHelper.js'

const router = express.Router()

router.get(
  '/',
  query('q').optional().trim().isLength({ max: 120 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  validationErrorHandler,
  handleGetCategories,
)

router.post(
  '/',
  requireAuth,
  requireAdmin,
  body('categoryName').trim().isLength({ min: 1, max: 120 }),
  body('categoryCode').optional({ nullable: true }).trim().isLength({ min: 1, max: 10 }),
  body('category_code').optional({ nullable: true }).trim().isLength({ min: 1, max: 10 }),
  body('parentId').optional({ nullable: true }).isUUID(4),
  body('parent_id').optional({ nullable: true }).isUUID(4),
  validationErrorHandler,
  handleCreateCategory,
)

router.patch(
  '/:id',
  requireAuth,
  requireAdmin,
  validateUuidParam('id'),
  body('categoryName').optional().trim().isLength({ min: 1, max: 120 }),
  body('name').optional().trim().isLength({ min: 1, max: 120 }),
  body('categoryCode').optional({ nullable: true }).trim().isLength({ min: 1, max: 10 }),
  body('category_code').optional({ nullable: true }).trim().isLength({ min: 1, max: 10 }),
  body('slug').optional().trim().isLength({ min: 1, max: 150 }),
  body('parentId').optional({ nullable: true }).isUUID(4),
  body('parent_id').optional({ nullable: true }).isUUID(4),
  validationErrorHandler,
  handleUpdateCategory,
)

router.delete(
  '/:id',
  requireAuth,
  requireAdmin,
  validateUuidParam('id'),
  validationErrorHandler,
  handleDeleteCategory,
)

export default router
