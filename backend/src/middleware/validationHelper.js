import { validationResult, param } from 'express-validator'

export const validateUuidParam = (fieldName) =>
  param(fieldName).isUUID(4).withMessage(`${fieldName} must be a valid UUID`)

export const validationErrorHandler = (req, res, next) => {
  const result = validationResult(req)
  if (result.isEmpty()) {
    next()
    return
  }

  res.status(400).json({
    success: false,
    message: 'Validation failed',
    errors: result.array().map(({ path, msg }) => ({ field: path, message: msg })),
  })
}
