import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcrypt'
import dotenv from 'dotenv'
import { Pool } from 'pg'

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) })

function ask(question) {
  const terminal = createInterface({
    input: process.stdin,
    output: process.stdout,
  })

  return new Promise((resolve) => {
    terminal.question(question, (answer) => {
      terminal.close()
      resolve(answer.trim())
    })
  })
}

function askForPassword() {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== 'function') {
    throw new Error('Run this script in an interactive terminal to enter a password.')
  }

  process.stdout.write('Password: ')
  process.stdin.setRawMode(true)
  process.stdin.resume()

  return new Promise((resolve, reject) => {
    let password = ''

    const finish = (error) => {
      process.stdin.removeListener('data', onData)
      process.stdin.setRawMode(false)
      process.stdin.pause()
      process.stdout.write('\n')
      if (error) reject(error)
      else resolve(password)
    }

    const onData = (chunk) => {
      for (const character of chunk.toString('utf8')) {
        if (character === '\u0003' || character === '\u0004') {
          finish(new Error('Password entry cancelled.'))
          return
        }
        if (character === '\r' || character === '\n') {
          finish()
          return
        }
        if (character === '\u007f' || character === '\b') {
          password = password.slice(0, -1)
        } else {
          password += character
        }
      }
    }

    process.stdin.on('data', onData)
  })
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required.')
  }

  let database
  try {
    database = new URL(databaseUrl)
  } catch {
    throw new Error('DATABASE_URL must be a valid database URL.')
  }

  const host = database.hostname.toLowerCase()
  if (host !== 'localhost' && host !== '127.0.0.1') {
    throw new Error('Admin creation is allowed only for a local database.')
  }

  const name = await ask('Name: ')
  const username = await ask('Username: ')
  const email = await ask('Email: ')
  const password = await askForPassword()

  if (!name || !username || !email || !password) {
    throw new Error('Name, username, email, and password are required.')
  }

  const hashPassword = await bcrypt.hash(password, 12)
  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: false,
  })

  try {
    await pool.query(
      `INSERT INTO users (name, username, email, hash_password, role, is_banned)
       VALUES ($1, $2, $3, $4, 'admin', FALSE)`,
      [name, username, email, hashPassword],
    )
  } catch {
    throw new Error(
      'Could not create admin. Check the database and users table, and verify the username and email are unused.',
    )
  } finally {
    await pool.end()
  }

  console.log('Admin created successfully.')
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
