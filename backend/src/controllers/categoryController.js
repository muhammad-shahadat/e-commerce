import crypto from 'crypto' // node.js built in module
import createHttpError from 'http-errors'
import slugify from 'slugify'

import { successResponse } from './responseController.js'
import pool from '../../config/db.js'

export const handleGetCategories = async (req, res, next) => {
  try {
    const search = String(req.query.q || '').trim()
    const limit = Math.min(Number.parseInt(req.query.limit, 10) || 100, 100)
    const result = search
      ? await pool.query(
          `SELECT id, name, slug, category_code, parent_id, created_at
           FROM categories
           WHERE name ILIKE $1 OR slug ILIKE $1 OR category_code ILIKE $1
           ORDER BY created_at DESC
           LIMIT $2`,
          [`%${search}%`, limit],
        )
      : await pool.query(
          `SELECT id, name, slug, category_code, parent_id, created_at
           FROM categories
           ORDER BY created_at DESC
           LIMIT $1`,
          [limit],
        )

    successResponse(res, {
      statusCode: 200,
      message: result.rows.length
        ? 'Categories were fetched successfully.'
        : 'category not found',
      payload: result.rows,
    })
  } catch (error) {
    next(error)
  }
}

export const handleCreateCategory = async (req, res, next) => {
  try {
    const categoryName = String(req.body.categoryName || '').trim()
    const categoryCode = req.body.categoryCode ?? req.body.category_code
    const parentId = req.body.parentId ?? req.body.parent_id

    if (!categoryName) {
      return next(createHttpError(400, 'Category name is required'))
    }

    const categorySlug = slugify(categoryName, { lower: true, strict: true })

    let finalCategoryCode = categoryCode ? String(categoryCode).trim() : null
    if (!finalCategoryCode) {
      const cleanName = categoryName.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()
      const baseCode = cleanName.substring(0, 3) // যেমন: HOM
      // ২ অক্ষরের একটা ছোট র্যান্ডম স্ট্রিং (যেমন: A1, 9X) যোগ করব যেন কখনো ডুপ্লিকেট না হয়
      const randomSuffix = crypto.randomBytes(1).toString('hex').toUpperCase()
      finalCategoryCode = `${baseCode}${randomSuffix}` // আউটপুট হবে: HOM8F, HOM2A etc.
    } else {
      finalCategoryCode = finalCategoryCode.toUpperCase()
    }

    const finalParentId = parentId || null

    if (finalParentId) {
      const parent = await pool.query(
        'SELECT id FROM categories WHERE id = $1',
        [finalParentId],
      )
      if (parent.rows.length !== 1) {
        return next(createHttpError(404, 'Parent category not found'))
      }
    }

    const query = `
            INSERT INTO categories (name, slug, category_code, parent_id) 
            VALUES ($1, $2, $3, $4) 
            RETURNING id, name, slug, category_code, parent_id, created_at
        `

    const { rows } = await pool.query(query, [
      categoryName,
      categorySlug,
      finalCategoryCode,
      finalParentId,
    ])

    if (rows.length === 0) {
      throw createHttpError(500, 'Category could not be created')
    }

    successResponse(res, {
      statusCode: 201,
      message: finalParentId
        ? 'Subcategory created successfully'
        : 'Main Category created successfully',
      payload: rows[0],
    })
  } catch (error) {
    if (error.code === '23505') {
      return next(
        createHttpError(
          409,
          'A category with this name, slug or code already exists.',
        ),
      )
    }
    next(error)
  }
}

export const handleUpdateCategory = async (req, res, next) => {
  try {
    const id = req.params.id
    const categoryName =
      req.body.categoryName !== undefined
        ? req.body.categoryName
        : req.body.name
    const categoryCode =
      req.body.categoryCode !== undefined
        ? req.body.categoryCode
        : req.body.category_code
    const parentId =
      req.body.parentId !== undefined
        ? req.body.parentId
        : req.body.parent_id

    const updates = {}
    if (categoryName !== undefined) {
      updates.name = String(categoryName).trim()
      if (req.body.slug === undefined) {
        updates.slug = slugify(updates.name, { lower: true, strict: true })
      }
    }
    if (req.body.slug !== undefined) {
      updates.slug = String(req.body.slug).trim()
    }
    if (categoryCode !== undefined) {
      updates.category_code = categoryCode === null
        ? null
        : String(categoryCode).trim().toUpperCase()
    }
    if (parentId !== undefined) {
      updates.parent_id = parentId === null ? null : parentId
    }

    if (Object.keys(updates).length === 0) {
      return next(createHttpError(400, 'At least one category field is required'))
    }

    if (updates.parent_id !== undefined && updates.parent_id !== null) {
      if (updates.parent_id === id) {
        return next(createHttpError(400, 'A category cannot be its own parent'))
      }

      const parent = await pool.query(
        'SELECT id FROM categories WHERE id = $1',
        [updates.parent_id],
      )
      if (parent.rows.length !== 1) {
        return next(createHttpError(404, 'Parent category not found'))
      }

      const cycle = await pool.query(
        `WITH RECURSIVE descendants AS (
           SELECT id, parent_id FROM categories WHERE id = $1
           UNION ALL
           SELECT c.id, c.parent_id
           FROM categories c
           JOIN descendants d ON c.parent_id = d.id
         )
         SELECT id FROM descendants WHERE id = $2`,
        [id, updates.parent_id],
      )
      if (cycle.rows.length !== 0) {
        return next(createHttpError(400, 'A category cannot use a descendant as its parent'))
      }
    }

    const fields = Object.keys(updates)
    const setClause = fields
      .map((field, index) => `${field} = $${index + 1}`)
      .join(', ')
    const values = fields.map((field) => updates[field])

    const { rows } = await pool.query(
      `UPDATE categories
       SET ${setClause}
       WHERE id = $${fields.length + 1}
       RETURNING id, name, slug, category_code, parent_id, created_at, updated_at`,
      [...values, id],
    )

    if (rows.length !== 1) {
      return next(createHttpError(404, 'Category not found'))
    }

    successResponse(res, {
      statusCode: 200,
      message: 'Category updated successfully',
      payload: rows[0],
    })
  } catch (error) {
    if (error.code === '23505') {
      return next(
        createHttpError(
          409,
          'A category with this name, slug or code already exists.',
        ),
      )
    }
    next(error)
  }
}

export const handleDeleteCategory = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `DELETE FROM categories
       WHERE id = $1
       RETURNING id, name, slug, category_code, parent_id`,
      [req.params.id],
    )

    if (rows.length !== 1) {
      return next(createHttpError(404, 'Category not found'))
    }

    successResponse(res, {
      statusCode: 200,
      message: 'Category deleted successfully',
      payload: rows[0],
    })
  } catch (error) {
    if (error.code === '23503') {
      return next(
        createHttpError(
          409,
          'Category cannot be deleted because subcategories or products reference it',
        ),
      )
    }
    next(error)
  }
}
