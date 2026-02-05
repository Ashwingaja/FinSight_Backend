const { body, param, validationResult } = require('express-validator');

// Validation error handler
exports.handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      status: 'error',
      message: 'Validation failed',
      errors: errors.array(),
    });
  }
  next();
};

// User registration validation
exports.validateRegister = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
];

// User login validation
exports.validateLogin = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

// Business info validation
exports.validateBusinessInfo = [
  body('businessName').trim().notEmpty().withMessage('Business name is required'),
  body('businessType')
    .isIn([
      'Manufacturing',
      'Retail',
      'Agriculture',
      'Services',
      'Logistics',
      'E-commerce',
      'Other',
    ])
    .withMessage('Invalid business type'),
];

// Document type validation
exports.validateDocumentType = [
  body('documentType')
    .optional()
    .isIn([
      'bank_statement',
      'sales_data',
      'expense_data',
      'invoice',
      'receipt',
      'financial_statement',
      'other',
    ])
    .withMessage('Invalid document type'),
];

// MongoDB ObjectId validation
exports.validateObjectId = (paramName) => [
  param(paramName).isMongoId().withMessage(`Invalid ${paramName}`),
];
