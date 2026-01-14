const { body, param, query, validationResult } = require('express-validator');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      message: 'Error de validación', 
      errors: errors.array() 
    });
  }
  next();
};

const validateProduct = [
  body('name')
    .trim()
    .isLength({ min: 3, max: 200 })
    .withMessage('El nombre debe tener entre 3 y 200 caracteres')
    .escape(),
  body('sku')
    .trim()
    .isLength({ min: 3, max: 50 })
    .matches(/^[A-Z0-9-]+$/)
    .withMessage('El SKU debe ser alfanumérico (A-Z, 0-9, -)'),
  body('price')
    .isFloat({ min: 0 })
    .withMessage('El precio debe ser un número positivo'),
  body('cost')
    .isFloat({ min: 0 })
    .withMessage('El costo debe ser un número positivo'),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('La categoría es obligatoria'),
  body('minStock')
    .optional()
    .isInt({ min: 0 })
    .withMessage('El stock mínimo debe ser un número entero positivo'),
  handleValidationErrors
];

const validateSale = [
  body('items')
    .isArray({ min: 1 })
    .withMessage('La venta debe tener al menos un producto'),
  body('items.*.productId')
    .isMongoId()
    .withMessage('ID de producto inválido'),
  body('items.*.qty')
    .isInt({ min: 1 })
    .withMessage('La cantidad debe ser mayor a 0'),
  body('paymentMethod')
    .isIn(['EFECTIVO', 'DEBITO', 'CREDITO', 'TRANSFERENCIA'])
    .withMessage('Método de pago inválido'),
  body('amountPaid')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('El monto pagado debe ser positivo'),
  handleValidationErrors
];

const validateSupplier = [
  body('name')
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage('El nombre debe tener entre 3 y 100 caracteres')
    .escape(),
  body('email')
    .optional({ checkFalsy: true })
    .isEmail()
    .normalizeEmail()
    .withMessage('Email inválido'),
  body('phone')
    .optional({ checkFalsy: true })
    .trim()
    .matches(/^[0-9+\-\s()]+$/)
    .withMessage('Teléfono inválido'),
  handleValidationErrors
];

const validatePurchase = [
  body('supplierId')
    .isMongoId()
    .withMessage('ID de proveedor inválido'),
  body('items')
    .isArray({ min: 1 })
    .withMessage('La compra debe tener al menos un producto'),
  body('items.*.productId')
    .isMongoId()
    .withMessage('ID de producto inválido'),
  body('items.*.quantity')
    .isInt({ min: 1 })
    .withMessage('La cantidad debe ser mayor a 0'),
  body('items.*.unitCost')
    .isFloat({ min: 0 })
    .withMessage('El costo unitario debe ser positivo'),
  handleValidationErrors
];

const validateExpense = [
  body('category')
    .isIn(['Servicios', 'Arriendo', 'Sueldos', 'Mercadería', 'Mantenimiento', 'Otros'])
    .withMessage('Categoría inválida'),
  body('amount')
    .isFloat({ min: 0.01 })
    .withMessage('El monto debe ser mayor a 0'),
  body('description')
    .trim()
    .isLength({ min: 3, max: 500 })
    .withMessage('La descripción debe tener entre 3 y 500 caracteres')
    .escape(),
  handleValidationErrors
];

const validateMongoId = [
  param('id')
    .isMongoId()
    .withMessage('ID inválido'),
  handleValidationErrors
];

const validateDateRange = [
  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('Fecha de inicio inválida'),
  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('Fecha de fin inválida'),
  handleValidationErrors
];

module.exports = {
  validateProduct,
  validateSale,
  validateSupplier,
  validatePurchase,
  validateExpense,
  validateMongoId,
  validateDateRange,
  handleValidationErrors
};
