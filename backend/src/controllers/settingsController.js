import createHttpError from 'http-errors'

import pool from '../../config/db.js'
import { successResponse } from './responseController.js'

export const handleGetSettings = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, store_name, currency_code, currency_symbol,
              shipping_inside_dhaka, shipping_outside_dhaka,
              free_shipping_threshold, low_stock_threshold,
              contact_email, contact_phone, updated_at
       FROM store_settings
       WHERE id = 1`,
    )

    if (rows.length !== 1) {
      return next(createHttpError(404, 'Store settings not found'))
    }

    successResponse(res, {
      statusCode: 200,
      message: 'Store settings fetched successfully',
      payload: rows[0],
    })
  } catch (error) {
    next(error)
  }
}

export const handleUpdateSettings = async (req, res, next) => {
  try {
    const allowedFields = [
      'store_name',
      'currency_code',
      'currency_symbol',
      'shipping_inside_dhaka',
      'shipping_outside_dhaka',
      'free_shipping_threshold',
      'low_stock_threshold',
      'contact_email',
      'contact_phone',
    ]
    const updates = allowedFields.filter((field) => req.body[field] !== undefined)

    if (updates.length === 0) {
      return next(createHttpError(400, 'At least one setting is required'))
    }

    const setClauses = updates.map((field, index) => `${field} = $${index + 1}`)
    const values = updates.map((field) => req.body[field])

    const { rows } = await pool.query(
      `UPDATE store_settings
       SET ${setClauses.join(', ')}
       WHERE id = 1
       RETURNING id, store_name, currency_code, currency_symbol,
                 shipping_inside_dhaka, shipping_outside_dhaka,
                 free_shipping_threshold, low_stock_threshold,
                 contact_email, contact_phone, updated_at`,
      values,
    )

    if (rows.length !== 1) {
      return next(createHttpError(404, 'Store settings not found'))
    }

    successResponse(res, {
      statusCode: 200,
      message: 'Store settings updated successfully',
      payload: rows[0],
    })
  } catch (error) {
    next(error)
  }
}
