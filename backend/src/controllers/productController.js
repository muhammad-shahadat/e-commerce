import createHttpError from 'http-errors'
import slugify from 'slugify'

import pool from '../../config/db.js'
import {
  cloudinaryFileDelete,
  cloudinaryFileUpload,
} from '../helper/cloudinaryHelper.js'
import { successResponse } from './responseController.js'

const generateUniqueSlug = (title) => {
  return `${slugify(title, { lower: true })}-${Date.now().toString().slice(-5)}`
}

const generateUniqueSku = (catCode, productId) => {
  const prefix = catCode ? catCode.toUpperCase() : 'GEN'
  const randomStr = Math.random().toString(36).substring(2, 5).toUpperCase()
  const shortId = productId.toString().slice(-3)

  return `${prefix}-${randomStr}-${shortId}`
}

const isUuid = (value) =>
  typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  )

const parseFormJson = (value, fieldName, fallback) => {
  if (value === undefined || value === '') return fallback
  try {
    return JSON.parse(value)
  } catch {
    throw createHttpError(400, `${fieldName} must contain valid JSON`)
  }
}

const normalizeImageMetadata = (metadata = {}, defaultSortOrder = 0) => {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    throw createHttpError(400, 'Image metadata must be an object')
  }
  if (
    (metadata.option_name !== undefined &&
      metadata.option_name !== null &&
      typeof metadata.option_name !== 'string') ||
    (metadata.option_value !== undefined &&
      metadata.option_value !== null &&
      typeof metadata.option_value !== 'string')
  ) {
    throw createHttpError(400, 'Image option metadata must be strings')
  }

  const optionName =
    metadata.option_name === undefined || metadata.option_name === null
      ? ''
      : String(metadata.option_name).trim()
  const optionValue =
    metadata.option_value === undefined || metadata.option_value === null
      ? ''
      : String(metadata.option_value).trim()

  if (
    Boolean(optionName) !== Boolean(optionValue) ||
    optionName.length > 100 ||
    optionValue.length > 100
  ) {
    throw createHttpError(
      400,
      'Image option values must be paired and no longer than 100 characters',
    )
  }

  const sortOrder =
    metadata.sort_order === undefined
      ? defaultSortOrder
      : metadata.sort_order === '' ||
          (typeof metadata.sort_order === 'string' &&
            !metadata.sort_order.trim())
        ? Number.NaN
        : Number(metadata.sort_order)
  if (!Number.isInteger(sortOrder) || sortOrder < 0) {
    throw createHttpError(400, 'sort_order must be a non-negative integer')
  }

  return {
    option_name: optionName || null,
    option_value: optionValue || null,
    sort_order: sortOrder,
  }
}

const validateVariants = (variants) => {
  if (!Array.isArray(variants)) {
    throw createHttpError(400, 'variants must be an array')
  }

  for (const variant of variants) {
    if (!variant || typeof variant !== 'object' || Array.isArray(variant)) {
      throw createHttpError(400, 'Each variant must be an object')
    }

    const priceModifier = Number(variant.price_modifier ?? 0)
    if (!Number.isFinite(priceModifier)) {
      throw createHttpError(400, 'price_modifier must be a valid number')
    }

    const quantityInput = variant.quantity
    const quantity =
      quantityInput === undefined || quantityInput === null || quantityInput === ''
        ? 0
        : Number(quantityInput)
    if (!Number.isInteger(quantity) || quantity < 0) {
      throw createHttpError(400, 'Variant quantity must be a non-negative integer')
    }

    const options = variant.options ?? []
    if (!Array.isArray(options)) {
      throw createHttpError(400, 'Variant options must be an array')
    }

    const seenOptionNames = new Set()
    for (const option of options) {
      if (
        !option ||
        typeof option !== 'object' ||
        typeof option.option_name !== 'string' ||
        typeof option.option_value !== 'string'
      ) {
        throw createHttpError(
          400,
          'Each variant option requires string option_name and option_value',
        )
      }
      const optionName = String(option?.option_name ?? '').trim()
      const optionValue = String(option?.option_value ?? '').trim()
      if (!optionName || !optionValue || optionName.length > 100 || optionValue.length > 100) {
        throw createHttpError(
          400,
          'Variant options must be paired values no longer than 100 characters',
        )
      }

      const normalizedName = optionName.toLowerCase()
      if (seenOptionNames.has(normalizedName)) {
        throw createHttpError(409, 'Duplicate option_name for variant')
      }
      seenOptionNames.add(normalizedName)
    }
  }
}

const parsePagination = (pageValue, limitValue) => {
  const page = Number(pageValue ?? 1)
  const requestedLimit = Number(limitValue ?? 10)
  if (!Number.isInteger(page) || page < 1) {
    throw createHttpError(400, 'page must be a positive integer')
  }
  if (!Number.isInteger(requestedLimit) || requestedLimit < 1) {
    throw createHttpError(400, 'limit must be a positive integer')
  }
  const limit = Math.min(requestedLimit, 100)
  return { page, limit, offset: (page - 1) * limit }
}

const cleanupCloudinaryImages = async (publicIds, context) => {
  for (const publicId of publicIds.filter(Boolean)) {
    try {
      await cloudinaryFileDelete(publicId)
    } catch (error) {
      console.error(
        `Cloudinary cleanup failed after ${context} for ${publicId}: ${error.message}`,
      )
    }
  }
}

export const handleCreateProduct = async (req, res, next) => {
  const client = await pool.connect() // postgreSQL connection
  let uploadedImages = [] //cloudinary Public IDs will be saved here for Rollback

  try {
    await client.query('BEGIN') // transaction starts
    const {
      title,
      description,
      base_price,
      discount_percent,
      category_id,
      total_quantity,
    } = req.body

    // convert json string to js object.
    const variants = parseFormJson(req.body.variants, 'variants', [])
    validateVariants(variants)

    if (
      typeof title !== 'string' ||
      !title.trim() ||
      title.trim().length > 200 ||
      base_price === undefined ||
      base_price === null ||
      base_price === ''
    ) {
      throw createHttpError(422, 'Fill in the required fields!')
    }

    const price = Number(base_price)
    const discount = Number(discount_percent ?? 0)
    if (!Number.isFinite(price) || price < 0) {
      throw createHttpError(400, 'base_price must be a non-negative number')
    }
    if (!Number.isFinite(discount) || discount < 0 || discount > 100) {
      throw createHttpError(400, 'discount_percent must be between 0 and 100')
    }

    if (!isUuid(category_id)) {
      throw createHttpError(400, 'category_id must be a valid UUID')
    }

    if (!req.files?.mainImage?.[0]) {
      throw createHttpError(422, 'A main product image is required')
    }

    const mainImageMetadata = normalizeImageMetadata(
      parseFormJson(req.body.mainImageMetadata, 'mainImageMetadata', {}),
    )
    const subFiles = req.files?.subImages || []
    const subMetadataInput = parseFormJson(
      req.body.subImagesMetadata,
      'subImagesMetadata',
      [],
    )
    if (!Array.isArray(subMetadataInput) || subMetadataInput.length !== subFiles.length) {
      throw createHttpError(
        400,
        'subImagesMetadata must have one entry per subImages file',
      )
    }
    const subImageMetadata = subMetadataInput.map((metadata, index) =>
      normalizeImageMetadata(metadata, index + 1),
    )

    const catResult = await client.query(
      'SELECT category_code, name FROM categories WHERE id = $1',
      [category_id],
    )
    if (catResult.rowCount === 0) {
      throw createHttpError(404, 'Category not found')
    }

    const catCode =
      catResult.rows[0].category_code || catResult.rows[0].name.substring(0, 3)

    const slug = generateUniqueSlug(title)

    /** form data always send data into json string format. so need to parse */
    // 1. product table insert
    const productRes = await client.query(
      `INSERT INTO products (title, slug, description, base_price, discount_percent, category_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [
        title.trim(),
        slug,
        description,
        price,
        discount,
        category_id,
      ],
    )

    const productId = productRes.rows[0].id
    const productSku = generateUniqueSku(catCode, productId)

    await client.query(`UPDATE products SET sku = $1 WHERE id = $2`, [
      productSku,
      productId,
    ])

    // 2. variants table insert
    let finalVariants = variants
    if (finalVariants.length === 0 && total_quantity === undefined) {
      throw createHttpError(422, 'enter product quantity')
    }

    if (finalVariants.length === 0) {
      const quantity = Number(total_quantity)
      if (
        total_quantity === null ||
        total_quantity === '' ||
        typeof total_quantity === 'boolean' ||
        !Number.isInteger(quantity) ||
        quantity < 0
      ) {
        throw createHttpError(400, 'total_quantity must be a non-negative integer')
      }
      finalVariants = [
        {
          price_modifier: 0,
          quantity,
          options: [],
        },
      ]
    }

    // product_variants, variant_options, and inventory table insertion inside this for of loop
    for (const variant of finalVariants) {
      //for generating variant sku like: TSH-A97B-001-RED-XL
      let variantSku = productSku
      if (variant.options?.length > 0) {
        const optSuffix = variant.options
          .map((o) => o.option_value.substring(0, 3).toUpperCase())
          .join('-')
        variantSku = `${productSku}-${optSuffix}`
      }

      // 3. product_variants table insertion
      const productVariantRes = await client.query(
        `INSERT INTO product_variants (product_id, price_modifier, sku) VALUES ($1, $2, $3) RETURNING id`,
        [productId, Number(variant.price_modifier) || 0, variantSku],
      )

      const variantId = productVariantRes.rows[0].id

      // 4. variant_options table insertion
      if (variant.options && variant.options.length > 0) {
        for (const option of variant.options) {
          if (option.option_value) {
            await client.query(
              `INSERT INTO variant_options (product_variant_id, option_name, option_value) VALUES ($1, $2, $3)`,
              [
                variantId,
                option.option_name.trim(),
                option.option_value.trim(),
              ],
            )
          }
        }
      }

      // 5. inventory table insertion
      await client.query(
        `INSERT INTO inventory (product_variant_id, quantity) VALUES ($1, $2)`,
        [variantId, Number(variant.quantity) || 0],
      )
    }

    // image handling (main and sub image)
    // here req.files is a js object not array
    const allFilesToUpload = []
    if (req.files) {
      //main image process
      if (req.files.mainImage) {
        allFilesToUpload.push({
          file: req.files.mainImage[0],
          isMain: true,
          metadata: mainImageMetadata,
        })
      }

      //sub images process
      if (req.files.subImages) {
        req.files.subImages.forEach((file) => {
          allFilesToUpload.push({
            file: file,
            isMain: false,
            metadata: subImageMetadata[req.files.subImages.indexOf(file)],
          })
        })
      }
    }

    //cloudinary upload
    //Promise.allSettled([promise1, promise2, ..]), it takes array of pending promises
    //returns array of object (i.e uploadRes = [])
    const uploadResults = await Promise.allSettled(
      allFilesToUpload.map((item) => cloudinaryFileUpload(item.file)),
    )

    uploadedImages = uploadResults
      .filter((result) => result.status === 'fulfilled')
      .map((result) => result.value.public_id)
    const failedUploadIndex = uploadResults.findIndex(
      (result) => result.status === 'rejected',
    )
    if (failedUploadIndex !== -1) {
      const reason = uploadResults[failedUploadIndex].reason
      console.error(`Image upload failed at index ${failedUploadIndex}:`, reason)
      throw createHttpError(502, 'Image upload failed')
    }

    for (let i = 0; i < uploadResults.length; i++) {
      const { secure_url, public_id } = uploadResults[i].value
      await client.query(
        `INSERT INTO product_images (
           product_id, image_url, public_id, is_main,
           option_name, option_value, sort_order
         ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          productId,
          secure_url,
          public_id,
          allFilesToUpload[i].isMain,
          allFilesToUpload[i].metadata.option_name,
          allFilesToUpload[i].metadata.option_value,
          allFilesToUpload[i].metadata.sort_order,
        ],
      )
    }

    await client.query('COMMIT')

    successResponse(res, {
      statusCode: 201,
      message: 'The product is successfully added',
      payload: {
        productId,
        title,
        productSku,
      },
    })
  } catch (error) {
    console.error('failed to create product:', error)
    if (client) {
      await client.query('ROLLBACK')
    }

    if (uploadedImages.length > 0) {
      console.warn(
        `Transaction failed. Attempting to clean up ${uploadedImages.length} images from Cloudinary.`,
      )
      await cleanupCloudinaryImages(uploadedImages, 'rolled-back product creation')
    }
    next(error)
  } finally {
    if (client) {
      client.release()
    }
  }
}

export const handleGetProducts = async (req, res, next) => {
  try {
    const {
      search = '',
      sort = '',
      category = '',
      minPrice,
      maxPrice,
      inStock,
    } = req.query
    if (
      typeof search !== 'string' ||
      typeof category !== 'string' ||
      typeof sort !== 'string'
    ) {
      throw createHttpError(400, 'search, category, and sort must be strings')
    }

    const { page: pageNumber, limit: limitNumber, offset } = parsePagination(
      req.query.page,
      req.query.limit,
    )

    let whereClauses = ['p.is_active = TRUE']
    let values = []
    let index = 1
    const effectivePrice =
      '(p.base_price * (1 - p.discount_percent / 100) + COALESCE((SELECT MIN(pv.price_modifier) FROM product_variants pv WHERE pv.product_id = p.id), 0))'

    if (search) {
      const searchWords = search.trim().split(/\s+/)
      const searchTerms = searchWords.map((word) => {
        values.push(`%${word}%`)
        return `p.title ILIKE $${index++}`
      })
      whereClauses.push(`(${searchTerms.join(' AND ')})`)
    }

    if (category) {
      whereClauses.push(`p.category_id IN (
        WITH RECURSIVE category_tree AS (
            SELECT id FROM categories WHERE slug = $${index}
            UNION ALL
            SELECT c.id FROM categories c
            INNER JOIN category_tree ct ON c.parent_id = ct.id
        )
        SELECT id FROM category_tree
      )`)
      values.push(category)
      index++
    }

    for (const [field, value] of [
      ['minPrice', minPrice],
      ['maxPrice', maxPrice],
    ]) {
      if (value !== undefined) {
        const price = Number(value)
        if (
          (typeof value === 'string' && !value.trim()) ||
          !Number.isFinite(price) ||
          price < 0
        ) {
          throw createHttpError(400, `${field} must be a non-negative number`)
        }
        whereClauses.push(`${effectivePrice} ${field === 'minPrice' ? '>=' : '<='} $${index++}`)
        values.push(price)
      }
    }

    if (
      minPrice !== undefined &&
      maxPrice !== undefined &&
      Number(minPrice) > Number(maxPrice)
    ) {
      throw createHttpError(400, 'minPrice cannot be greater than maxPrice')
    }

    if (inStock !== undefined) {
      if (inStock !== 'true' && inStock !== 'false') {
        throw createHttpError(400, 'inStock must be true or false')
      }
      if (inStock === 'true') {
        whereClauses.push(`EXISTS (
          SELECT 1
          FROM product_variants pv
          JOIN inventory i ON i.product_variant_id = pv.id
          WHERE pv.product_id = p.id AND i.quantity > 0
        )`)
      }
    }

    const whereQuery = whereClauses.length
      ? `WHERE ${whereClauses.join(' AND ')}`
      : ''

    const sortOrders = {
      popular: 'ORDER BY p.view_count DESC',
      bestseller: 'ORDER BY p.sold_count DESC',
      new: 'ORDER BY p.created_at DESC',
      price_asc: `ORDER BY ${effectivePrice} ASC`,
      price_desc: `ORDER BY ${effectivePrice} DESC`,
    }
    const orderBy = sortOrders[sort] || sortOrders.new

    const countQuery = `
      SELECT COUNT(*) 
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ${whereQuery}
    `

    const countResult = await pool.query(countQuery, values)
    const totalProducts = Number(countResult.rows[0].count)
    const totalPages = Math.ceil(totalProducts / limitNumber)

    const productQuery = `
      SELECT 
        p.id,
        p.title,
        p.slug,
        p.base_price,
        p.discount_percent,
        p.sold_count,
        p.view_count,
        p.created_at,
        ${effectivePrice} AS effective_price,
        c.name AS category_name,
        c.slug AS category_slug,

        (
          SELECT pi.image_url 
          FROM product_images pi
          WHERE pi.product_id = p.id AND pi.is_main = TRUE
          LIMIT 1
        ) AS main_image,

        (
          SELECT MIN(pv.price_modifier)
          FROM product_variants pv
          WHERE pv.product_id = p.id
        ) AS min_price_modifier

      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ${whereQuery}
      ${orderBy}
      LIMIT $${index} OFFSET $${index + 1}
    `

    const finalValues = [...values, limitNumber, offset]

    const result = await pool.query(productQuery, finalValues)

    return successResponse(res, {
      statusCode: 200,
      message: 'Products fetched successfully',
      payload: {
        pagination: {
          totalProducts,
          totalPages,
          limit: limitNumber,
          currentPage: pageNumber,
          previousPage: pageNumber > 1 ? pageNumber - 1 : null,
          nextPage: pageNumber < totalPages ? pageNumber + 1 : null,
        },
        productData: result.rows,
      },
    })
  } catch (error) {
    next(error)
  }
}

export const handleGetAdminProducts = async (req, res, next) => {
  try {
    const { page, limit, offset } = parsePagination(
      req.query.page,
      req.query.limit,
    )
    const whereClauses = []
    const values = []
    let index = 1
    if (req.query.search !== undefined && typeof req.query.search !== 'string') {
      throw createHttpError(400, 'search must be a string')
    }
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''

    if (search) {
      values.push(`%${search}%`)
      whereClauses.push(
        `(p.title ILIKE $${index} OR p.sku ILIKE $${index} OR c.name ILIKE $${index})`,
      )
      index++
    }

    if (req.query.category) {
      if (!isUuid(req.query.category)) {
        throw createHttpError(400, 'category must be a valid UUID')
      }
      whereClauses.push(`p.category_id = $${index++}`)
      values.push(req.query.category)
    }

    if (req.query.is_active !== undefined) {
      if (req.query.is_active !== 'true' && req.query.is_active !== 'false') {
        throw createHttpError(400, 'is_active must be true or false')
      }
      whereClauses.push(`p.is_active = $${index++}`)
      values.push(req.query.is_active === 'true')
    }

    if (
      req.query.inStock !== undefined &&
      req.query.inStock !== 'true' &&
      req.query.inStock !== 'false'
    ) {
      throw createHttpError(400, 'inStock must be true or false')
    }
    if (req.query.inStock === 'true') {
      whereClauses.push(`EXISTS (
        SELECT 1
        FROM product_variants pv
        JOIN inventory i ON i.product_variant_id = pv.id
        WHERE pv.product_id = p.id AND i.quantity > 0
      )`)
    } else if (req.query.inStock === 'false') {
      whereClauses.push(`NOT EXISTS (
        SELECT 1
        FROM product_variants pv
        JOIN inventory i ON i.product_variant_id = pv.id
        WHERE pv.product_id = p.id AND i.quantity > 0
      )`)
    }

    const sortOrders = {
      newest: 'p.created_at DESC',
      price_asc: 'effective_price ASC',
      price_desc: 'effective_price DESC',
      stock_asc: 'total_quantity ASC',
      stock_desc: 'total_quantity DESC',
      popular: 'p.view_count DESC',
      bestseller: 'p.sold_count DESC',
    }
    const sort = req.query.sort ?? 'newest'
    if (
      typeof sort !== 'string' ||
      !Object.prototype.hasOwnProperty.call(sortOrders, sort)
    ) {
      throw createHttpError(400, 'sort must be a supported product sort')
    }

    const whereQuery = whereClauses.length
      ? `WHERE ${whereClauses.join(' AND ')}`
      : ''
    const countResult = await pool.query(
      `SELECT COUNT(*) FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ${whereQuery}`,
      values,
    )
    const totalProducts = Number(countResult.rows[0].count)
    const productsResult = await pool.query(
      `SELECT p.id, p.title, p.slug, p.base_price, p.discount_percent, p.sku,
              p.category_id, c.name AS category_name, p.is_active, p.created_at,
              p.view_count, p.sold_count,
              p.base_price * (1 - p.discount_percent / 100.0) AS effective_price,
              (SELECT pi.image_url
               FROM product_images pi
               WHERE pi.product_id = p.id
               ORDER BY pi.is_main DESC, pi.sort_order, pi.created_at
               LIMIT 1) AS main_image,
              (SELECT MIN(pv.price_modifier)
               FROM product_variants pv
               WHERE pv.product_id = p.id) AS min_price_modifier,
              COALESCE((SELECT SUM(i.quantity)
                        FROM product_variants pv
                        JOIN inventory i ON i.product_variant_id = pv.id
                        WHERE pv.product_id = p.id), 0)::INTEGER AS total_quantity
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ${whereQuery}
       ORDER BY ${sortOrders[sort]}, p.created_at DESC
       LIMIT $${index} OFFSET $${index + 1}`,
      [...values, limit, offset],
    )

    return successResponse(res, {
      statusCode: 200,
      message: 'Admin products fetched successfully',
      payload: {
        pagination: {
          totalProducts,
          totalPages: Math.ceil(totalProducts / limit),
          currentPage: page,
          previousPage: page > 1 ? page - 1 : null,
          nextPage: page < Math.ceil(totalProducts / limit) ? page + 1 : null,
          limit,
        },
        productData: productsResult.rows,
      },
    })
  } catch (error) {
    next(error)
  }
}

export const handleGetProduct = async (req, res, next) => {
  try {
    const { slug } = req.params

    // 🔥 1. view count (fire & forget)
    const productRes = await pool.query(
      `SELECT * FROM products WHERE slug = $1 AND is_active = TRUE LIMIT 1`,
      [slug],
    )

    if (productRes.rows.length === 0) {
      throw createHttpError(404, 'Product not found')
    }

    const product = productRes.rows[0]
    const productId = product.id
    const categoryId = product.category_id

    await pool.query(
      'UPDATE products SET view_count = view_count + 1 WHERE id = $1',
      [productId],
    )

    const [imageRes, variantRes, categoryRes] = await Promise.all([
      pool.query(
        `
        SELECT id, public_id, image_url, is_main,
               option_name, option_value, sort_order
        FROM product_images
        WHERE product_id = $1
        ORDER BY is_main DESC, sort_order, created_at
        `,
        [productId],
      ),

      pool.query(
        `
        SELECT 
          pv.id AS product_variant_id,
          pv.price_modifier,
          pv.sku AS final_sku,
          i.quantity AS stock_quantity,

          COALESCE(
            json_agg(
              json_build_object(
                'option_name', vo.option_name,
                'option_value', vo.option_value
              )
            ) FILTER (WHERE vo.id IS NOT NULL),
            '[]'
          ) AS options

        FROM product_variants pv
        LEFT JOIN inventory i ON pv.id = i.product_variant_id
        LEFT JOIN variant_options vo ON pv.id = vo.product_variant_id

        WHERE pv.product_id = $1

        GROUP BY 
          pv.id, pv.price_modifier, pv.sku, i.quantity

        ORDER BY pv.id
        `,
        [productId],
      ),

      pool.query(
        `
        WITH RECURSIVE category_path AS (
          SELECT id, name, slug, parent_id
          FROM categories
          WHERE id = $1

          UNION ALL

          SELECT c.id, c.name, c.slug, c.parent_id
          FROM categories c
          JOIN category_path cp ON c.id = cp.parent_id
        )
        SELECT id, parent_id, name, slug FROM category_path
        `,
        [categoryId],
      ),
    ])

    return successResponse(res, {
      statusCode: 200,
      message: 'Product data fetched successfully',
      payload: {
        product,
        images: imageRes.rows,
        variants: variantRes.rows,
        categoryTree: categoryRes.rows.reverse(),
      },
    })
  } catch (error) {
    next(error)
  }
}

export const handleGetRelatedProducts = async (req, res, next) => {
  try {
    const { categoryId } = req.params

    const { exclude } = req.query // current product id that will be excluded

    if (!isUuid(categoryId)) {
      throw createHttpError(400, 'Category ID must be a valid UUID')
    }
    const requestedLimit = Number(req.query.limit ?? 8)
    if (!Number.isInteger(requestedLimit) || requestedLimit < 1) {
      throw createHttpError(400, 'limit must be a positive integer')
    }
    const limit = Math.min(requestedLimit, 100)

    const relatedProductsQuery = `
      SELECT 
        p.id,
        p.title,
        p.slug,
        p.base_price,
        p.discount_percent,
        p.sold_count,
        p.view_count,
        p.created_at,
        c.name AS category_name,
        c.slug AS category_slug,

        (
          SELECT image_url
          FROM product_images
          WHERE product_id = p.id
          AND is_main = TRUE
          LIMIT 1
        ) AS main_image,

        (
          SELECT MIN(price_modifier)
          FROM product_variants
          WHERE product_id = p.id
        ) AS min_price_modifier

      FROM products p

      LEFT JOIN categories c
      ON p.category_id = c.id

      WHERE p.category_id = $1
      AND p.id != $2
      AND p.is_active = TRUE

      ORDER BY
        p.sold_count DESC,
        p.view_count DESC

      LIMIT $3
    `

    const result = await pool.query(relatedProductsQuery, [
      categoryId,
      exclude || '00000000-0000-0000-0000-000000000000',
      limit,
    ])

    return successResponse(res, {
      statusCode: 200,
      message: 'Related products fetched successfully',
      payload: result.rows,
    })
  } catch (error) {
    next(error)
  }
}

// =============================================
// PRODUCT BASIC INFO UPDATE
// PATCH /api/products/:slug/basic-info
// =============================================

export const handleUpdateProductBasicInfo = async (req, res, next) => {
  const client = await pool.connect()

  try {
    const { slug: paramSlug } = req.params

    const {
      title,
      description,
      base_price,
      discount_percent,
      category_id,
      is_active,
    } = req.body

    await client.query('BEGIN')

    // =================================
    // EXISTING PRODUCT
    // =================================
    const existingProductResult = await client.query(
      `
      SELECT
        id,
        title,
        slug
      FROM products
      WHERE slug = $1
      LIMIT 1
      `,
      [paramSlug],
    )

    if (existingProductResult.rowCount === 0) {
      throw createHttpError(404, 'Product not found')
    }

    const existingProduct = existingProductResult.rows[0]

    // =================================
    // CATEGORY VALIDATION
    // =================================
    if (category_id) {
      const categoryResult = await client.query(
        `
        SELECT id
        FROM categories
        WHERE id = $1
        LIMIT 1
        `,
        [category_id],
      )

      if (categoryResult.rowCount === 0) {
        throw createHttpError(404, 'Category not found')
      }
    }

    // =================================
    // DYNAMIC UPDATE
    // ONLY CHANGED FIELDS
    // =================================
    const fields = []
    const values = []

    let index = 1

    if (title !== undefined) {
      fields.push(`title = $${index}`)
      values.push(title)
      index++

      const finalSlug =
        title !== existingProduct.title
          ? generateUniqueSlug(title)
          : existingProduct.slug

      fields.push(`slug = $${index}`)
      values.push(finalSlug)
      index++
    }

    if (description !== undefined) {
      fields.push(`description = $${index}`)
      values.push(description)
      index++
    }

    if (base_price !== undefined) {
      fields.push(`base_price = $${index}`)
      values.push(Number(base_price))
      index++
    }

    if (discount_percent !== undefined) {
      fields.push(`discount_percent = $${index}`)
      values.push(Number(discount_percent))
      index++
    }

    if (category_id !== undefined) {
      fields.push(`category_id = $${index}`)
      values.push(category_id)
      index++
    }

    if (is_active !== undefined) {
      fields.push(`is_active = $${index}`)
      values.push(is_active)
      index++
    }

    if (fields.length === 0) {
      throw createHttpError(400, 'No fields provided for update')
    }

    fields.push(`updated_at = CURRENT_TIMESTAMP`)

    values.push(existingProduct.id)

    const updateQuery = `
      UPDATE products
      SET ${fields.join(', ')}
      WHERE id = $${index}
      RETURNING *
    `

    const updatedResult = await client.query(updateQuery, values)

    await client.query('COMMIT')

    return successResponse(res, {
      statusCode: 200,
      message: 'Product basic info updated successfully',
      payload: {
        product: updatedResult.rows[0],
      },
    })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally {
    client.release()
  }
}

// =============================================
// PRODUCT IMAGE UPDATE
// PATCH /api/products/:slug/images
// =============================================

export const handleUpdateProductImages = async (req, res, next) => {
  const client = await pool.connect()
  let newlyUploadedImages = []
  let oldImagesToDelete = []
  let transactionStarted = false

  try {
    const { slug } = req.params
    const deletedSubPublicIds = parseFormJson(
      req.body.deletedSubPublicIds,
      'deletedSubPublicIds',
      [],
    )
    const imageUpdates = parseFormJson(req.body.imageUpdates, 'imageUpdates', [])
    if (
      !Array.isArray(deletedSubPublicIds) ||
      deletedSubPublicIds.some((publicId) => typeof publicId !== 'string')
    ) {
      throw createHttpError(400, 'deletedSubPublicIds must be an array of strings')
    }
    if (!Array.isArray(imageUpdates)) {
      throw createHttpError(400, 'imageUpdates must be an array')
    }

    const hasMainImage = req.files?.mainImage?.length > 0
    const hasSubImages = req.files?.subImages?.length > 0
    const subFiles = req.files?.subImages || []
    const subMetadataInput = parseFormJson(
      req.body.subImagesMetadata,
      'subImagesMetadata',
      [],
    )
    if (
      !Array.isArray(subMetadataInput) ||
      subMetadataInput.length !== subFiles.length
    ) {
      throw createHttpError(
        400,
        'subImagesMetadata must have one entry per subImages file',
      )
    }
    const mainImageMetadata = normalizeImageMetadata(
      parseFormJson(req.body.mainImageMetadata, 'mainImageMetadata', {}),
    )
    const subImageMetadata = subMetadataInput.map((metadata, index) =>
      normalizeImageMetadata(metadata, index + 1),
    )
    const normalizedUpdates = imageUpdates.map((update) => {
      if (!update || !isUuid(update.id)) {
        throw createHttpError(400, 'Each imageUpdates entry requires a valid id')
      }
      return {
        id: update.id,
        ...normalizeImageMetadata(update),
      }
    })

    if (
      !hasMainImage &&
      !hasSubImages &&
      deletedSubPublicIds.length === 0 &&
      normalizedUpdates.length === 0
    ) {
      throw createHttpError(400, 'No image changes or deletions detected.')
    }

    await client.query('BEGIN')
    transactionStarted = true

    const productResult = await client.query(
      'SELECT id FROM products WHERE slug = $1 LIMIT 1',
      [slug],
    )
    if (productResult.rowCount === 0) {
      throw createHttpError(404, 'Product not found')
    }
    const productId = productResult.rows[0].id

    if (hasMainImage) {
      const oldMainResult = await client.query(
        'SELECT public_id FROM product_images WHERE product_id = $1 AND is_main = TRUE',
        [productId],
      )
      oldImagesToDelete.push(...oldMainResult.rows.map((image) => image.public_id))
      await client.query(
        'DELETE FROM product_images WHERE product_id = $1 AND is_main = TRUE',
        [productId],
      )
    }

    if (deletedSubPublicIds.length > 0) {
      const oldSubResult = await client.query(
        `SELECT public_id FROM product_images
         WHERE product_id = $1 AND is_main = FALSE
           AND public_id = ANY($2::text[])`,
        [productId, deletedSubPublicIds],
      )
      oldImagesToDelete.push(...oldSubResult.rows.map((image) => image.public_id))
      await client.query(
        `DELETE FROM product_images
         WHERE product_id = $1 AND is_main = FALSE
           AND public_id = ANY($2::text[])`,
        [productId, deletedSubPublicIds],
      )
    }

    const filesToUpload = [
      ...(hasMainImage
        ? [
            {
              file: req.files.mainImage[0],
              isMain: true,
              metadata: mainImageMetadata,
            },
          ]
        : []),
      ...subFiles.map((file, index) => ({
        file,
        isMain: false,
        metadata: subImageMetadata[index],
      })),
    ]

    for (const item of filesToUpload) {
      const uploaded = await cloudinaryFileUpload(item.file)
      newlyUploadedImages.push(uploaded.public_id)
      await client.query(
        `INSERT INTO product_images (
           product_id, image_url, public_id, is_main,
           option_name, option_value, sort_order
         ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          productId,
          uploaded.secure_url,
          uploaded.public_id,
          item.isMain,
          item.metadata.option_name,
          item.metadata.option_value,
          item.metadata.sort_order,
        ],
      )
    }

    for (const image of normalizedUpdates) {
      const updated = await client.query(
        `UPDATE product_images
         SET option_name = $1, option_value = $2, sort_order = $3,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $4 AND product_id = $5`,
        [
          image.option_name,
          image.option_value,
          image.sort_order,
          image.id,
          productId,
        ],
      )
      if (updated.rowCount === 0) {
        throw createHttpError(404, 'Image not found for this product')
      }
    }

    await client.query('COMMIT')
    transactionStarted = false
    await cleanupCloudinaryImages(oldImagesToDelete, 'product image update')

    return successResponse(res, {
      statusCode: 200,
      message: 'Images updated successfully',
    })
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK')
    }
    await cleanupCloudinaryImages(newlyUploadedImages, 'rolled-back image update')
    next(error)
  } finally {
    client.release()
  }
}

// =============================================
// VARIANT SYNC (PRODUCTION LEVEL)
// PATCH /api/products/:slug/variants
// =============================================

export const handleSyncProductVariants = async (req, res, next) => {
  const client = await pool.connect()
  let transactionStarted = false
  try {
    const { slug } = req.params
    const { variants, total_quantity } = req.body

    validateVariants(variants)
    if (
      variants.some(
        (variant) =>
          variant.product_variant_id !== undefined &&
          variant.product_variant_id !== null &&
          !isUuid(variant.product_variant_id),
      )
    ) {
      throw createHttpError(400, 'product_variant_id must be a valid UUID')
    }

    await client.query('BEGIN')
    transactionStarted = true

    // ১. প্রোডাক্টের মূল তথ্য (id, sku) তুলে আনা
    const productResult = await client.query(
      `SELECT id, sku FROM products WHERE slug = $1 LIMIT 1`,
      [slug],
    )
    if (productResult.rowCount === 0) {
      throw createHttpError(404, 'Product not found')
    }

    const product = productResult.rows[0]

    // ২. ডাটাবেজে বর্তমানে থাকা এই প্রোডাক্টের সব ভ্যারিয়েন্ট আইডি বের করা
    const currentVariantsResult = await client.query(
      `SELECT id FROM product_variants WHERE product_id = $1`,
      [product.id],
    )
    const dbVariantIds = currentVariantsResult.rows.map((row) => row.id)

    // ============================================================
    // 💡 ৩. আর্কিটেকচারাল গার্ড: ইউজার যদি সিঙ্গেল প্রোডাক্ট বানাতে চায় (variants.length === 0)
    // ============================================================
    let finalVariants = variants

    if (finalVariants.length === 0) {
      // ৩.১ কোয়ান্টিটি চেক ভ্যালিডেশন
      if (
        total_quantity === undefined ||
        total_quantity === null ||
        total_quantity === ''
      ) {
        throw createHttpError(
          422,
          'Enter product quantity to convert into a single-item product.',
        )
      }
      const quantity = Number(total_quantity)
      if (!Number.isInteger(quantity) || quantity < 0) {
        throw createHttpError(400, 'total_quantity must be a non-negative integer')
      }

      // ৩.২ অর্ডার গার্ড চেক: এক্সিস্টিং ভ্যারিয়েন্টগুলোর সাথে কোনো অর্ডার আছে কিনা
      if (dbVariantIds.length > 0) {
        const orderCheckResult = await client.query(
          `SELECT DISTINCT product_variant_id FROM order_items WHERE product_variant_id = ANY($1::uuid[])`,
          [dbVariantIds],
        )

        if (orderCheckResult.rowCount > 0) {
          throw createHttpError(
            409,
            'Cannot convert to single product because current variants are tied to customer orders.',
          )
        }

        // ৩.৩ কোনো অর্ডার না থাকলে পুরানো সব ভ্যারিয়েন্ট একবারে ডিলিট করে ক্লিন করো
        await client.query(
          `DELETE FROM product_variants WHERE product_id = $1`,
          [product.id],
        )
      }

      // ৩.৪ ব্যাকগ্রাউন্ডে ইনসার্ট করার জন্য ডিফল্ট সিঙ্গেল ভ্যারিয়েন্ট স্ট্রাকচার তৈরি
      finalVariants = [
        {
          product_variant_id: null,
          price_modifier: 0,
          quantity,
          options: [], // সিঙ্গেল প্রোডাক্টের কোনো কালার/সাইজ অপশন থাকবে না
        },
      ]
    }

    // ৪. ফ্রন্টএন্ড থেকে আসা এক্সিস্টিং আইডি ফিল্টার করা (যখন variants.length > 0 থাকে)
    const incomingVariantIds = finalVariants
      .map((v) => v.product_variant_id)
      .filter((id) => id != null)
    if (incomingVariantIds.some((id) => !dbVariantIds.includes(id))) {
      throw createHttpError(404, 'Variant not found for this product')
    }

    // ৫. যে আইডিগুলো ডাটাবেজে আছে কিন্তু ইনকামিং লিস্টে নাই, সেগুলো ইউজার সিঙ্গেল ডিলিট করেছে
    const idsToDelete = dbVariantIds.filter(
      (id) => !incomingVariantIds.includes(id),
    )

    // ৬. পার্টশিয়াল ডিলিট এবং অর্ডার গার্ড চেক
    if (idsToDelete.length > 0) {
      const orderCheckResult = await client.query(
        `SELECT DISTINCT product_variant_id FROM order_items WHERE product_variant_id = ANY($1::uuid[])`,
        [idsToDelete],
      )

      if (orderCheckResult.rowCount > 0) {
        throw createHttpError(
          409,
          'Cannot delete variant(s) because they are associated with existing customer orders.',
        )
      }

      await client.query(
        `DELETE FROM product_variants WHERE id = ANY($1::uuid[])`,
        [idsToDelete],
      )
    }

    // ৭. লুপ চালিয়ে ডাইনামিক INSERT অথবা UPDATE (UPSERT) করা
    for (const variant of finalVariants) {
      const variantId = variant.product_variant_id

      // SKU জেনারেশন লজিক
      let variantSku = product.sku
      if (variant.options && variant.options.length > 0) {
        const suffix = variant.options
          .map((op) => op.option_value.substring(0, 3).toUpperCase())
          .join('-')
        variantSku = `${product.sku}-${suffix}`
      }

      let currentVariantId = variantId

      if (variantId) {
        // --- ক) এক্সিস্টিং ভ্যারিয়েন্ট আপডেট লজিক ---
        await client.query(
          `UPDATE product_variants
           SET price_modifier = $1, sku = $2, updated_at = CURRENT_TIMESTAMP
           WHERE id = $3 AND product_id = $4`,
          [
            Number(variant.price_modifier) || 0,
            variantSku,
            variantId,
            product.id,
          ],
        )

        // অপশন টেবিল রিসেট ও নতুন করে ইনসার্ট
        await client.query(
          `DELETE FROM variant_options WHERE product_variant_id = $1`,
          [variantId],
        )

        if (variant.options && variant.options.length > 0) {
          for (const option of variant.options) {
            await client.query(
              `INSERT INTO variant_options (product_variant_id, option_name, option_value)
               VALUES ($1, $2, $3)`,
              [
                variantId,
                option.option_name.trim(),
                option.option_value.trim(),
              ],
            )
          }
        }

        // ইনভেন্টরি স্টক আপডেট
        await client.query(
          `UPDATE inventory
           SET quantity = $1, updated_at = CURRENT_TIMESTAMP
           WHERE product_variant_id = $2`,
          [Number(variant.quantity) || 0, variantId],
        )
      } else {
        // --- খ) একদম নতুন বা ডিফল্ট সিঙ্গেল ভ্যারিয়েন্ট ইনসার্ট লজিক ---
        const variantResult = await client.query(
          `INSERT INTO product_variants (product_id, price_modifier, sku)
           VALUES ($1, $2, $3)
           RETURNING id`,
          [product.id, Number(variant.price_modifier) || 0, variantSku],
        )

        currentVariantId = variantResult.rows[0].id

        // অপশনস ইনসার্ট (যদি থাকে)
        if (variant.options && variant.options.length > 0) {
          for (const option of variant.options) {
            await client.query(
              `INSERT INTO variant_options (product_variant_id, option_name, option_value)
               VALUES ($1, $2, $3)`,
              [
                currentVariantId,
                option.option_name.trim(),
                option.option_value.trim(),
              ],
            )
          }
        }

        // ইনভেন্টরি স্টক ইনসার্ট
        await client.query(
          `INSERT INTO inventory (product_variant_id, quantity) VALUES ($1, $2)`,
          [currentVariantId, Number(variant.quantity) || 0],
        )
      }
    }

    await client.query('COMMIT')
    transactionStarted = false

    // রেসপন্স মেসেজ ডাইনামিক করা হলো UI-তে প্রপার ফিডব্যাক দেওয়ার জন্য
    const isSingleProduct = variants.length === 0
    return successResponse(res, {
      statusCode: 200,
      message: isSingleProduct
        ? 'Product successfully converted to single product with base stock.'
        : 'Product variants synced successfully.',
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

// =============================================
// FOR Single INVENTORY UPDATE
// PATCH /api/products/:slug/inventory
// =============================================

export const handleUpdateInventory = async (req, res, next) => {
  try {
    const { slug } = req.params
    const { product_variant_id, stock_quantity } = req.body

    if (!isUuid(product_variant_id)) {
      throw createHttpError(400, 'Variant id must be a valid UUID')
    }
    if (
      stock_quantity === undefined ||
      stock_quantity === null ||
      (typeof stock_quantity === 'string' && !stock_quantity.trim()) ||
      typeof stock_quantity === 'boolean' ||
      !Number.isInteger(Number(stock_quantity)) ||
      Number(stock_quantity) < 0
    ) {
      throw createHttpError(400, 'Quantity must be a non-negative integer')
    }

    const updatedResult = await pool.query(
      `
      UPDATE inventory i
      SET 
        quantity = $1,
        updated_at = CURRENT_TIMESTAMP
      FROM product_variants pv
      JOIN products p ON p.id = pv.product_id
      WHERE i.product_variant_id = $2 
        AND pv.id = $2
        AND p.slug = $3
      RETURNING i.*
      `,
      [Number(stock_quantity), product_variant_id, slug],
    )

    if (updatedResult.rowCount === 0) {
      throw createHttpError(404, 'Inventory not found for this product')
    }

    return successResponse(res, {
      statusCode: 200,
      message: 'Inventory updated successfully',
      payload: {
        inventory: updatedResult.rows[0],
      },
    })
  } catch (error) {
    next(error)
  }
}

export const handleDeleteProduct = async (req, res, next) => {
  const client = await pool.connect()
  let transactionStarted = false
  let imagePublicIds = []
  try {
    const { id } = req.params
    if (!isUuid(id)) {
      throw createHttpError(400, 'Product ID must be a valid UUID')
    }

    await client.query('BEGIN')
    transactionStarted = true
    const existingProductResult = await client.query(
      `
      SELECT
        id,
        title,
        slug,
        sku,
        created_at
      FROM products
      WHERE id = $1
      LIMIT 1
      FOR UPDATE
      `,
      [id],
    )

    if (existingProductResult.rows.length === 0) {
      throw createHttpError(404, 'Product not found')
    }

    const existingProduct = existingProductResult.rows[0]

    const orderUsageResult = await client.query(
      `
      SELECT
        COUNT(*)::INTEGER AS total_order_references
      FROM order_items
      WHERE product_id = $1
      `,
      [id],
    )

    const totalOrderReferences = orderUsageResult.rows[0].total_order_references

    if (totalOrderReferences > 0) {
      throw createHttpError(
        409,
        'This product cannot be deleted because it is used in existing orders',
      )
    }

    const imagesResult = await client.query(
      'SELECT public_id FROM product_images WHERE product_id = $1',
      [id],
    )
    imagePublicIds = imagesResult.rows.map((image) => image.public_id)

    const deleteResult = await client.query(
      `
      DELETE FROM products
      WHERE id = $1
      RETURNING
        id,
        title,
        slug,
        sku,
        created_at
      `,
      [id],
    )

    if (deleteResult.rows.length === 0) {
      throw createHttpError(404, 'Product not found')
    }

    await client.query('COMMIT')
    transactionStarted = false
    await cleanupCloudinaryImages(imagePublicIds, 'product deletion')

    return successResponse(res, {
      statusCode: 200,
      message: 'Product deleted successfully',
      payload: {
        deletedProduct: deleteResult.rows[0],
      },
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
