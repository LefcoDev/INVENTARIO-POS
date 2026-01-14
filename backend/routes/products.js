const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const {
  getProducts,
  getProductById,
  getProductBySku,
  createProduct,
  updateProduct,
  adjustStock,
  deleteProduct,
  activateProduct,
  getLowStockProducts,
  getStockMovements,
  uploadProductImage,
  deleteProductImage,
  barcodeProductLookup,
  downloadProductImage
} = require('../controllers/productController');
const {
  importProducts,
  exportProducts,
  downloadTemplate
} = require('../controllers/importController');
const { protect } = require('../middleware/auth');
const { validateProduct, validateMongoId } = require('../middleware/validators');
const { tenantFilter } = require('../middleware/tenantFilter');

// Configurar multer para archivos en memoria (Excel)
const uploadMemory = multer({ storage: multer.memoryStorage() });

// Configurar multer para archivos de imágenes en disco
const storageImages = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/products');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'product-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const uploadImage = multer({
  storage: storageImages,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB máximo
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (extname && mimetype) {
      return cb(null, true);
    } else {
      cb(new Error('Solo se permiten imágenes (jpeg, jpg, png, gif, webp)'));
    }
  }
});

// Todas las rutas requieren autenticación y filtrado por tenant
router.use(protect);
router.use(tenantFilter);

router.route('/')
  .get(getProducts)
  .post(validateProduct, createProduct);

router.get('/low-stock', getLowStockProducts);
router.get('/search', require('../controllers/productController').searchProducts);
router.get('/barcode-lookup/:barcode', barcodeProductLookup);
router.post('/download-image', downloadProductImage);
router.get('/export', exportProducts);
router.get('/template', downloadTemplate);
router.post('/import', uploadMemory.single('file'), importProducts);
router.get('/sku/:sku', getProductBySku);

router.route('/:id')
  .get(validateMongoId, getProductById)
  .put(validateMongoId, validateProduct, updateProduct)
  .delete(validateMongoId, deleteProduct);

router.get('/:id/movements', validateMongoId, getStockMovements);
router.patch('/:id/stock', validateMongoId, adjustStock);
router.patch('/:id/activate', validateMongoId, activateProduct);
router.post('/:id/image', validateMongoId, uploadImage.single('image'), uploadProductImage);
router.delete('/:id/image', validateMongoId, deleteProductImage);

module.exports = router;
