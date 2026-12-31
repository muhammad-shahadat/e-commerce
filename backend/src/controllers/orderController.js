import { randomBytes } from 'node:crypto'
import createHttpError from 'http-errors'

import pool from '../../config/db.js'
import { successResponse } from './responseController.js'

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const allowedStatuses = ['pending', 'paid', 'shipped', 'completed', 'cancelled']
const allowedTransitions = {
  pending: ['paid', 'shipped', 'cancelled'],
  paid: ['shipped', 'completed', 'cancelled'],
  shipped: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
}

const isUuid = (value) => typeof value === 'string' && uuidPattern.test(value)

const requiredText = (value, field, maxLength) => {
  if (typeof value !== 'string' || !value.trim()) {
    throw createHttpError(400, `${field} is required`)
  }

  const text = value.trim()
  if (maxLength && text.length > maxLength) {
    throw createHttpError(400, `${field} must be at most ${maxLength} characters`)
  }

  return text
}

const optionalText = (value, field, maxLength) => {
  if (value === null || value === undefined) return null
  if (typeof value !== 'string') {
    throw createHttpError(400, `${field} must be a string or null`)
  }

  const text = value.trim()
  if (text.length > maxLength) {
    throw createHttpError(400, `${field} must be at most ${maxLength} characters`)
  }

  return text || null
}

const asCents = (value) => {
  const amount = Number(value)
  const cents = Math.round(amount * 100)

  if (!Number.isFinite(amount) || !Number.isSafeInteger(cents)) {
    throw createHttpError(400, 'Order total is outside the supported range')
  }

  return cents
}

const moneyFromCents = (cents) => (cents / 100).toFixed(2)

const createOrderNumber = () =>
  `ORD-${new Date().getFullYear()}-${randomBytes(8).toString('hex').toUpperCase()}`

export const handleCreateOrder = async (req, res, next) => {
  const client = await pool.connect()
  let transactionStarted = false

  try {
    const body = req.body || {}
    const customerName = requiredText(body.customer_name, 'Customer name', 100)
    const customerEmail = requiredText(body.customer_email, 'Customer email', 150)
    const customerPhone = requiredText(body.customer_phone, 'Customer phone', 20)
    const addressLine1 = requiredText(
      body.shipping_address_line1,
      'Shipping address',
      255,
    )
    const shippingCity = requiredText(body.shipping_city, 'Shipping city', 100)
    if (
      body.shipping_country !== undefined &&
      body.shipping_country !== null &&
      typeof body.shipping_country !== 'string'
    ) {
      throw createHttpError(400, 'Shipping country must be a string')
    }
    const shippingCountry =
      typeof body.shipping_country === 'string' && body.shipping_country.trim()
        ? body.shipping_country.trim()
        : 'Bangladesh'
    if (shippingCountry.length > 100) {
      throw createHttpError(400, 'Shipping country must be at most 100 characters')
    }

    if (!Array.isArray(body.items) || body.items.length === 0) {
      throw createHttpError(400, 'At least one order item is required')
    }

    const requestedItems = body.items.map((item) => {
      if (
        !item ||
        !isUuid(item.product_id) ||
        !isUuid(item.product_variant_id) ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity <= 0 ||
        item.quantity > 2147483647
      ) {
        throw createHttpError(
          400,
          'Each item requires valid product and variant IDs and a positive integer quantity',
        )
      }

      return {
        productId: item.product_id,
        variantId: item.product_variant_id,
        quantity: item.quantity,
      }
    })

    const variantIds = requestedItems.map((item) => item.variantId)
    if (new Set(variantIds).size !== variantIds.length) {
      throw createHttpError(400, 'Duplicate variants are not allowed')
    }

    await client.query('BEGIN')
    transactionStarted = true

    const lockedItems = new Map()
    let subtotalCents = 0

    for (const item of [...requestedItems].sort((a, b) =>
      a.variantId.localeCompare(b.variantId),
    )) {
      const { rows } = await client.query(
        `SELECT
           p.id AS product_id,
           p.title AS product_title,
           p.base_price,
           p.discount_percent,
           pv.id AS product_variant_id,
           pv.price_modifier,
           pv.sku AS variant_sku,
           i.quantity AS stock_quantity,
           ROUND(
             (p.base_price * (100 - p.discount_percent) / 100)
             + pv.price_modifier,
             2
           ) AS unit_price,
           (
             SELECT string_agg(
               vo.option_name || ': ' || vo.option_value,
               ', ' ORDER BY vo.option_name
             )
             FROM variant_options vo
             WHERE vo.product_variant_id = pv.id
           ) AS variant_label
         FROM products p
         JOIN product_variants pv ON pv.product_id = p.id
         JOIN inventory i ON i.product_variant_id = pv.id
         WHERE p.id = $1 AND pv.id = $2 AND p.is_active = TRUE
         FOR UPDATE OF i`,
        [item.productId, item.variantId],
      )

      if (rows.length === 0) {
        throw createHttpError(400, 'Product or variant is unavailable')
      }

      const product = rows[0]
      const unitPriceCents = asCents(product.unit_price)
      if (unitPriceCents < 0) {
        throw createHttpError(400, 'Product variant price cannot be negative')
      }
      if (product.stock_quantity < item.quantity) {
        throw createHttpError(409, 'Insufficient stock for one or more items')
      }

      const itemSubtotalCents = unitPriceCents * item.quantity
      subtotalCents += itemSubtotalCents
      if (!Number.isSafeInteger(subtotalCents)) {
        throw createHttpError(400, 'Order total is outside the supported range')
      }

      const stockResult = await client.query(
        `UPDATE inventory
         SET quantity = quantity - $1
         WHERE product_variant_id = $2 AND quantity >= $1
         RETURNING quantity`,
        [item.quantity, item.variantId],
      )
      if (stockResult.rowCount !== 1) {
        throw createHttpError(409, 'Insufficient stock for one or more items')
      }

      lockedItems.set(item.variantId, {
        ...item,
        productTitle: product.product_title,
        variantSku: product.variant_sku,
        variantLabel: product.variant_label,
        unitPriceCents,
        itemSubtotalCents,
      })
    }

    const settingsResult = await client.query(
      `SELECT shipping_inside_dhaka, shipping_outside_dhaka,
              free_shipping_threshold
       FROM store_settings
       WHERE id = 1`,
    )
    if (settingsResult.rows.length !== 1) {
      throw createHttpError(500, 'Store shipping settings are unavailable')
    }

    const settings = settingsResult.rows[0]
    const thresholdCents =
      settings.free_shipping_threshold === null
        ? null
        : asCents(settings.free_shipping_threshold)
    const freeShipping =
      thresholdCents !== null && subtotalCents >= thresholdCents
    const shippingChargeCents = freeShipping
      ? 0
      : asCents(
          shippingCity.toLowerCase() === 'dhaka'
            ? settings.shipping_inside_dhaka
            : settings.shipping_outside_dhaka,
        )
    const totalCents = subtotalCents + shippingChargeCents
    if (!Number.isSafeInteger(totalCents)) {
      throw createHttpError(400, 'Order total is outside the supported range')
    }

    const orderNumber = createOrderNumber()
    const orderResult = await client.query(
      `INSERT INTO orders (
         order_number, customer_name, customer_email, customer_phone,
         shipping_address_line1, shipping_address_line2, shipping_city,
         shipping_state, shipping_postal_code, shipping_country,
         payment_method, subtotal, shipping_charge, total
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'COD', $11, $12, $13)
       RETURNING id, order_number, tracking_token, customer_name,
                 customer_email, customer_phone, status, payment_method,
                 subtotal, shipping_charge, total, created_at`,
      [
        orderNumber,
        customerName,
        customerEmail,
        customerPhone,
        addressLine1,
        optionalText(body.shipping_address_line2, 'Shipping address line 2', 255),
        shippingCity,
        optionalText(body.shipping_state, 'Shipping state', 100),
        optionalText(body.shipping_postal_code, 'Shipping postal code', 20),
        shippingCountry,
        moneyFromCents(subtotalCents),
        moneyFromCents(shippingChargeCents),
        moneyFromCents(totalCents),
      ],
    )
    const order = orderResult.rows[0]
    const orderItems = []

    for (const item of requestedItems) {
      const pricedItem = lockedItems.get(item.variantId)
      const { rows } = await client.query(
        `INSERT INTO order_items (
           order_id, product_id, product_variant_id,
           product_title_snapshot, variant_label_snapshot, sku_snapshot,
           price, quantity
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id`,
        [
          order.id,
          pricedItem.productId,
          pricedItem.variantId,
          pricedItem.productTitle,
          pricedItem.variantLabel,
          pricedItem.variantSku,
          moneyFromCents(pricedItem.unitPriceCents),
          pricedItem.quantity,
        ],
      )

      orderItems.push({
        item_id: rows[0].id,
        product_id: pricedItem.productId,
        product_title_snapshot: pricedItem.productTitle,
        variant_label_snapshot: pricedItem.variantLabel,
        sku_snapshot: pricedItem.variantSku,
        price: moneyFromCents(pricedItem.unitPriceCents),
        quantity: pricedItem.quantity,
        subtotal: moneyFromCents(pricedItem.itemSubtotalCents),
      })
    }

    await client.query('COMMIT')
    transactionStarted = false

    return successResponse(res, {
      statusCode: 201,
      message: 'Order placed successfully',
      payload: { order, items: orderItems },
    })
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK')
    }
    next(error)
  } finally {
    client.release()
  }
}

export const handleGetOrders = async (req, res, next) => {
  try {
    const page = Number(req.query.page ?? 1)
    const requestedLimit = Number(req.query.limit ?? 10)
    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      !Number.isSafeInteger(requestedLimit) ||
      requestedLimit < 1
    ) {
      throw createHttpError(400, 'Page and limit must be positive integers')
    }

    const limit = Math.min(requestedLimit, 100)
    const offset = (page - 1) * limit
    if (!Number.isSafeInteger(offset)) {
      throw createHttpError(400, 'Page is outside the supported range')
    }

    const status = typeof req.query.status === 'string' ? req.query.status.trim() : ''
    const paymentMethod =
      typeof req.query.payment_method === 'string'
        ? req.query.payment_method.trim()
        : ''
    const search =
      typeof req.query.search === 'string' ? req.query.search.trim() : ''
    const sort = req.query.sort === 'old' ? 'old' : 'new'
    const whereConditions = []
    const queryParams = []

    if (status) {
      queryParams.push(status)
      whereConditions.push(`o.status = $${queryParams.length}`)
    }
    if (paymentMethod) {
      queryParams.push(paymentMethod)
      whereConditions.push(`o.payment_method = $${queryParams.length}`)
    }
    if (search) {
      queryParams.push(`%${search}%`)
      whereConditions.push(
        `(o.customer_name ILIKE $${queryParams.length}
          OR o.customer_email ILIKE $${queryParams.length}
          OR o.customer_phone ILIKE $${queryParams.length}
          OR o.order_number ILIKE $${queryParams.length}
          OR o.courier_tracking_id ILIKE $${queryParams.length})`,
      )
    }

    const whereClause =
      whereConditions.length > 0
        ? `WHERE ${whereConditions.join(' AND ')}`
        : ''
    const countResult = await pool.query(
      `SELECT COUNT(*)::INTEGER AS total_orders
       FROM orders o
       ${whereClause}`,
      queryParams,
    )
    const totalOrders = countResult.rows[0].total_orders
    const totalPages = Math.ceil(totalOrders / limit)

    if (totalPages > 0 && page > totalPages) {
      throw createHttpError(404, `Page ${page} not found`)
    }

    const ordersResult = await pool.query(
      `SELECT
         o.id, o.order_number, o.customer_name, o.customer_email,
         o.customer_phone, o.status, o.payment_method, o.subtotal,
         o.total, o.shipping_charge, o.stock_restored, o.created_at,
         (SELECT COUNT(DISTINCT oi.product_id)::INTEGER
          FROM order_items oi WHERE oi.order_id = o.id) AS total_items,
         (SELECT COALESCE(SUM(oi.quantity), 0)::INTEGER
          FROM order_items oi WHERE oi.order_id = o.id) AS total_quantity,
         (SELECT pi.image_url
          FROM product_images pi
          WHERE pi.product_id = (
            SELECT oi.product_id FROM order_items oi
            WHERE oi.order_id = o.id ORDER BY oi.id LIMIT 1
          )
          AND pi.is_main = TRUE LIMIT 1) AS preview_image
       FROM orders o
       ${whereClause}
       ORDER BY o.created_at ${sort === 'old' ? 'ASC' : 'DESC'}
       LIMIT $${queryParams.length + 1}
       OFFSET $${queryParams.length + 2}`,
      [...queryParams, limit, offset],
    )

    return successResponse(res, {
      statusCode: 200,
      message: 'Orders fetched successfully',
      payload: {
        pagination: {
          totalOrders,
          totalPages,
          currentPage: page,
          previousPage: page > 1 ? page - 1 : null,
          nextPage: page < totalPages ? page + 1 : null,
          limit,
        },
        filters: {
          status: status || null,
          payment_method: paymentMethod || null,
          search: search || null,
          sort,
        },
        orders: ordersResult.rows,
      },
    })
  } catch (error) {
    next(error)
  }
}

export const handleGetOrder = async (req, res, next) => {
  try {
    const { id } = req.params
    if (!isUuid(id)) {
      throw createHttpError(400, 'Invalid order ID')
    }

    const orderResult = await pool.query(
      `SELECT
         o.id, o.order_number, o.tracking_token, o.customer_name,
         o.customer_email, o.customer_phone, o.shipping_address_line1,
         o.shipping_address_line2, o.shipping_city, o.shipping_state,
         o.shipping_postal_code, o.shipping_country, o.status,
         o.payment_method, o.subtotal, o.total, o.shipping_charge,
         o.stock_restored, o.admin_note, o.courier_name,
         o.courier_tracking_id, o.created_at, o.updated_at,
         (SELECT COUNT(DISTINCT oi.product_id)::INTEGER
          FROM order_items oi WHERE oi.order_id = o.id) AS total_items,
         (SELECT COALESCE(SUM(oi.quantity), 0)::INTEGER
          FROM order_items oi WHERE oi.order_id = o.id) AS total_quantity
       FROM orders o
       WHERE o.id = $1`,
      [id],
    )

    if (orderResult.rows.length === 0) {
      throw createHttpError(404, 'Order not found')
    }

    const itemsResult = await pool.query(
      `SELECT oi.id AS item_id, oi.product_id, oi.product_variant_id,
              oi.product_title_snapshot, oi.variant_label_snapshot,
              oi.sku_snapshot, oi.price, oi.quantity,
              (oi.price * oi.quantity) AS subtotal,
              p.slug AS product_slug,
              COALESCE(oi.sku_snapshot, pv.sku) AS final_sku,
              item_image.image_url AS main_image
       FROM order_items oi
       JOIN products p ON p.id = oi.product_id
       LEFT JOIN product_variants pv
         ON pv.id = oi.product_variant_id
        AND pv.product_id = oi.product_id
       LEFT JOIN LATERAL (
         SELECT pi.image_url
         FROM product_images pi
         WHERE pi.product_id = oi.product_id
           AND (
             pi.product_variant_id = oi.product_variant_id
             OR (
               pi.option_name IS NOT NULL
               AND EXISTS (
                 SELECT 1
                 FROM variant_options vo
                 WHERE vo.product_variant_id = oi.product_variant_id
                   AND LOWER(vo.option_name) = LOWER(pi.option_name)
                   AND LOWER(vo.option_value) = LOWER(pi.option_value)
               )
             )
             OR (
               pi.product_variant_id IS NULL
               AND pi.option_name IS NULL
               AND pi.option_value IS NULL
             )
           )
         ORDER BY
           CASE
             WHEN pi.product_variant_id = oi.product_variant_id THEN 0
             WHEN pi.option_name IS NOT NULL THEN 1
             ELSE 2
           END,
           pi.is_main DESC,
           pi.sort_order,
           pi.created_at
         LIMIT 1
       ) item_image ON TRUE
       WHERE oi.order_id = $1
       ORDER BY oi.id`,
      [id],
    )

    return successResponse(res, {
      statusCode: 200,
      message: 'Order fetched successfully',
      payload: {
        order: orderResult.rows[0],
        items: itemsResult.rows,
      },
    })
  } catch (error) {
    next(error)
  }
}

export const handleTrackOrder = async (req, res, next) => {
  try {
    const token =
      typeof req.query.token === 'string' ? req.query.token.trim() : ''
    const orderNumber =
      typeof req.query.orderNumber === 'string'
        ? req.query.orderNumber.trim()
        : ''
    const phone = typeof req.query.phone === 'string' ? req.query.phone.trim() : ''

    let orderResult
    if (token) {
      if (!isUuid(token)) {
        throw createHttpError(400, 'Invalid tracking token')
      }
      orderResult = await pool.query(
        `SELECT id, order_number, status, payment_method, subtotal, total,
                shipping_charge, shipping_city, courier_name,
                courier_tracking_id, created_at, updated_at
         FROM orders
         WHERE tracking_token = $1`,
        [token],
      )
    } else {
      if (!orderNumber || !phone) {
        throw createHttpError(400, 'Tracking token or order number and phone are required')
      }
      const normalizedOrderNumber = orderNumber.toUpperCase().startsWith('ORD-')
        ? orderNumber.toUpperCase()
        : `ORD-${orderNumber.toUpperCase()}`
      const normalizedPhone = phone.replace(/\D/g, '').replace(/^88/, '')
      orderResult = await pool.query(
        `SELECT id, order_number, status, payment_method, subtotal, total,
                shipping_charge, shipping_city, courier_name,
                courier_tracking_id, created_at, updated_at
         FROM orders
         WHERE UPPER(order_number) = $1
           AND REGEXP_REPLACE(
                 REGEXP_REPLACE(customer_phone, '[^0-9]', '', 'g'),
                 '^88',
                 ''
               ) = $2`,
        [normalizedOrderNumber, normalizedPhone],
      )
    }

    if (orderResult.rows.length === 0) {
      throw createHttpError(404, 'Order not found')
    }

    const { id, ...trackingOrder } = orderResult.rows[0]
    const itemsResult = await pool.query(
      `SELECT product_title_snapshot, variant_label_snapshot, sku_snapshot,
              price, quantity
       FROM order_items
       WHERE order_id = $1
       ORDER BY id`,
      [id],
    )

    return successResponse(res, {
      statusCode: 200,
      message: 'Order tracking details fetched successfully',
      payload: {
        order: trackingOrder,
        items: itemsResult.rows,
      },
    })
  } catch (error) {
    next(error)
  }
}

export const handleUpdateOrder = async (req, res, next) => {
  const client = await pool.connect()
  let transactionStarted = false

  try {
    const { id } = req.params
    if (!isUuid(id)) {
      throw createHttpError(400, 'Invalid order ID')
    }

    const body = req.body || {}
    const hasStatus = Object.prototype.hasOwnProperty.call(body, 'status')
    const hasAdminNote = Object.prototype.hasOwnProperty.call(body, 'admin_note')
    const hasCourierName = Object.prototype.hasOwnProperty.call(body, 'courier_name')
    const hasCourierTrackingId = Object.prototype.hasOwnProperty.call(
      body,
      'courier_tracking_id',
    )
    if (!hasStatus && !hasAdminNote && !hasCourierName && !hasCourierTrackingId) {
      throw createHttpError(400, 'At least one order field is required')
    }

    let nextStatus
    if (hasStatus) {
      if (
        typeof body.status !== 'string' ||
        !allowedStatuses.includes(body.status)
      ) {
        throw createHttpError(
          400,
          `Invalid status. Allowed values: ${allowedStatuses.join(', ')}`,
        )
      }
      nextStatus = body.status
    }

    const updateFields = []
    const updateValues = []
    const addUpdate = (column, value) => {
      updateValues.push(value)
      updateFields.push(`${column} = $${updateValues.length}`)
    }

    if (hasStatus) addUpdate('status', nextStatus)
    if (hasAdminNote) {
      addUpdate('admin_note', optionalText(body.admin_note, 'Admin note', 10000))
    }
    if (hasCourierName) {
      addUpdate('courier_name', optionalText(body.courier_name, 'Courier name', 100))
    }
    if (hasCourierTrackingId) {
      addUpdate(
        'courier_tracking_id',
        optionalText(body.courier_tracking_id, 'Courier tracking ID', 120),
      )
    }

    await client.query('BEGIN')
    transactionStarted = true
    const existingResult = await client.query(
      `SELECT id, status, stock_restored
       FROM orders
       WHERE id = $1
       FOR UPDATE`,
      [id],
    )
    if (existingResult.rows.length === 0) {
      throw createHttpError(404, 'Order not found')
    }

    const existingOrder = existingResult.rows[0]
    const statusChanged = hasStatus && existingOrder.status !== nextStatus
    if (
      statusChanged &&
      !allowedTransitions[existingOrder.status]?.includes(nextStatus)
    ) {
      throw createHttpError(
        409,
        `Order cannot transition from ${existingOrder.status} to ${nextStatus}`,
      )
    }

    if (
      statusChanged &&
      nextStatus === 'cancelled' &&
      !existingOrder.stock_restored
    ) {
      const itemsResult = await client.query(
        `SELECT product_variant_id, quantity
         FROM order_items
         WHERE order_id = $1
         ORDER BY product_variant_id`,
        [id],
      )

      for (const item of itemsResult.rows) {
        const restockResult = await client.query(
          `UPDATE inventory
           SET quantity = quantity + $1
           WHERE product_variant_id = $2
           RETURNING product_variant_id`,
          [item.quantity, item.product_variant_id],
        )
        if (restockResult.rowCount !== 1) {
          throw createHttpError(409, 'Inventory is unavailable for order restock')
        }
      }
      addUpdate('stock_restored', true)
    }

    if (statusChanged && nextStatus === 'completed') {
      const itemsResult = await client.query(
        `SELECT product_id, quantity
         FROM order_items
         WHERE order_id = $1
         ORDER BY product_id, product_variant_id`,
        [id],
      )

      for (const item of itemsResult.rows) {
        await client.query(
          `UPDATE products
           SET sold_count = sold_count + $1
           WHERE id = $2`,
          [item.quantity, item.product_id],
        )
      }
    }

    updateValues.push(id)
    const updateResult = await client.query(
      `UPDATE orders
       SET ${updateFields.join(', ')}
       WHERE id = $${updateValues.length}
       RETURNING id, order_number, customer_name, customer_email,
                 customer_phone, status, payment_method, subtotal,
                 total, shipping_charge, stock_restored, admin_note,
                 courier_name, courier_tracking_id, created_at, updated_at`,
      updateValues,
    )

    await client.query('COMMIT')
    transactionStarted = false

    return successResponse(res, {
      statusCode: 200,
      message: 'Order updated successfully',
      payload: { order: updateResult.rows[0] },
    })
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK')
    }
    next(error)
  } finally {
    client.release()
  }
}
