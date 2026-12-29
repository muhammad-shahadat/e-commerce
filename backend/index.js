import 'dotenv/config'

import app from './src/app.js'
import pool from './config/db.js'
import { initKeepAlive } from './src/helper/keepAlive.js'

const port = process.env.PORT || 4000

;(async () => {
  app.listen(port, () => {
    console.log(`server is running at http://localhost:${port}`)

    if (process.env.NODE_ENV === 'production') {
      initKeepAlive()
    }
  })

  try {
    await pool.query('SELECT NOW()')
    console.log('Database connected successfully')
  } catch (error) {
    console.warn('Database startup check failed:', error.message)
  }
})()
