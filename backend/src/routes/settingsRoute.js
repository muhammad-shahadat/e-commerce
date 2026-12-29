import express from 'express'
import { body, oneOf } from 'express-validator'

import {
  handleGetSettings,
  handleUpdateSettings,
} from '../controllers/settingsController.js'
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js'
import { validationErrorHandler } from '../middleware/validationHelper.js'

const router = express.Router()

router.get('/settings', handleGetSettings)

router.patch(
  '/admin/settings',
  requireAuth,
  requireAdmin,
  oneOf(
    [
      body('store_name').exists(),
      body('currency_code').exists(),
      body('currency_symbol').exists(),
      body('shipping_inside_dhaka').exists(),
      body('shipping_outside_dhaka').exists(),
      body('free_shipping_threshold').exists(),
      body('low_stock_threshold').exists(),
      body('contact_email').exists(),
      body('contact_phone').exists(),
    ],
    { message: 'At least one setting is required' },
  ),
  body('store_name').optional().trim().isLength({ min: 1, max: 120 }),
  body('currency_code').optional().trim().isLength({ min: 1, max: 10 }),
  body('currency_symbol').optional().trim().isLength({ min: 1, max: 10 }),
  body('shipping_inside_dhaka').optional({ values: 'null' }).isFloat({ min: 0 }),
  body('shipping_outside_dhaka').optional({ values: 'null' }).isFloat({ min: 0 }),
  body('free_shipping_threshold').optional({ values: 'null' }).isFloat({ min: 0 }),
  body('low_stock_threshold').optional({ values: 'null' }).isInt({ min: 0 }),
  body('contact_email').optional({ nullable: true }).isString(),
  body('contact_phone').optional({ nullable: true }).isString().isLength({ max: 20 }),
  validationErrorHandler,
  handleUpdateSettings,
)

export default router
