import express from 'express'
import {
  handleCreateProduct,
  handleDeleteProduct,
  handleGetProduct,
  handleGetProducts,
  handleGetRelatedProducts,
  handleSyncProductVariants,
  handleUpdateInventory,
  handleUpdateProductBasicInfo,
  handleUpdateProductImages,
} from '../controllers/productController.js'
import imageUpload from '../middleware/uploadFile.js'
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js'

const router = express.Router()

/* imageUpload.fields([]) works as follow
req.files = {
    mainImage: [
        { 
            fieldname: 'mainImage',
            originalname: 'my-cover.jpg',
            buffer: <Buffer ...>,
            size: 50000
        }
    ],
    subImages: [ 
        { originalname: 'img1.jpg', buffer: <Buffer ...>, ... },
        { originalname: 'img2.jpg', buffer: <Buffer ...>, ... }
    ]
}
*/

// CREATE product → POST /api/products
router.post(
  '/',
  requireAuth,
  requireAdmin,
  imageUpload.fields([
    { name: 'mainImage', maxCount: 1 },
    { name: 'subImages', maxCount: 3 },
  ]),
  handleCreateProduct,
)

// GET all products → GET /api/products
// SEARCH products → GET /api/products?search=iphone
// (no separate route or controller needed)
router.get('/', handleGetProducts)

// GET single product + view count update (fire & forget) → GET /api/products/:slug
router.get('/:slug', handleGetProduct)

router.get('/related/:categoryId', handleGetRelatedProducts)

router.patch('/:slug/basic-info', requireAuth, requireAdmin, handleUpdateProductBasicInfo)

router.patch(
  '/:slug/images',
  requireAuth,
  requireAdmin,
  imageUpload.fields([
    { name: 'mainImage', maxCount: 1 },
    { name: 'subImages', maxCount: 3 },
  ]),
  handleUpdateProductImages,
)

router.patch('/:slug/variants', requireAuth, requireAdmin, handleSyncProductVariants)

router.patch('/:slug/inventory', requireAuth, requireAdmin, handleUpdateInventory)

// DELETE product → DELETE /api/products/:id
router.delete('/:id', requireAuth, requireAdmin, handleDeleteProduct)

export default router
