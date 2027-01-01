import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import cookieParser from 'cookie-parser'
import createHttpError from 'http-errors'
import helmet from 'helmet'

import { errorResponse } from './controllers/responseController.js'
import pool from '../config/db.js'
import productRouter from './routes/productRoute.js'
import categoryRouter from './routes/categoryRoute.js'
import orderRouter from './routes/orderRoute.js'
import dashboardRouter from './routes/dashboardRoute.js'
import inventoryRouter from './routes/inventoryRoute.js'
import authRouter from './routes/authRoute.js'
import settingsRouter from './routes/settingsRoute.js'
import { handleGetAdminProducts } from './controllers/productController.js'
import { requireAuth, requireAdmin } from './middleware/authMiddleware.js'

const app = express()

app.set('trust proxy', 1)
app.disable('x-powered-by')
app.use(helmet())

const corsOptions = {
  credentials: true,
  origin(origin, callback) {
    const allowedOrigin =
      process.env.FRONTEND_BASE_URL ||
      (process.env.NODE_ENV === 'production' ? null : 'http://localhost:5173')

    if (!origin || origin === allowedOrigin) {
      callback(null, true)
      return
    }

    callback(createHttpError(403, 'Origin is not allowed'))
  },
}

app.use(cors(corsOptions))
app.use(cookieParser())
app.use(morgan('dev'))
app.use(express.urlencoded({ extended: true }))
app.use(express.json())

//home route
app.get('/', (req, res) => {
  res.status(200).send('Ecommerce Project')
})

//Health route (add this)
app.get('/health', (req, res) => {
  res.status(200).send('OK')
})

app.get('/ready', async (req, res) => {
  try {
    await pool.query('SELECT 1')
    res.status(200).json({
      success: true,
      message: 'Database is ready',
    })
  } catch (error) {
    res.status(503).json({
      success: false,
      message: 'Database is not ready',
    })
  }
})

//products route
app.use('/api/v1/products', productRouter)
app.get('/api/v1/admin/products', requireAuth, requireAdmin, handleGetAdminProducts)
app.use('/api/v1/categories', categoryRouter)
app.use('/api/v1/auth', authRouter)
app.use('/api/v1', settingsRouter)

//orders route
app.use('/api/v1/orders', orderRouter)

//dashboard route
app.use('/api/v1/admin/dashboard', dashboardRouter)

//inventory route
app.use('/api/v1/admin/inventory', inventoryRouter)

/** ============Error Handling============ **/
//bad request
app.use((req, res, next) => {
  next(createHttpError(404, 'bad request! path not found'))
})

//internal server error nad all global errors
app.use((error, req, res, next) => {
  let statusCode = error.statusCode || error.status || 500
  let message = error.message

  if (error.code === '22P02') {
    statusCode = 400
    message = 'Invalid input'
  } else if (error.code === '23505') {
    statusCode = 409
    message = 'Duplicate value'
  } else if (error.code === '23503') {
    statusCode = 409
    message = 'Resource is referenced by another record'
  } else if (error.code === '23514') {
    statusCode = 400
    message = 'Invalid value'
  }

  if (statusCode >= 500) {
    message =
      process.env.NODE_ENV === 'production'
        ? 'Internal server error'
        : message || 'Internal server error'
  }

  errorResponse(res, {
    statusCode,
    message,
  })
})

export default app
