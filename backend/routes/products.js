const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  addProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getLowStockProducts,
  getExpiringProducts,
  getCategories
} = require('../controllers/productController');

router.use(auth);

router.post('/', addProduct);
router.get('/', getAllProducts);
router.get('/low-stock', getLowStockProducts);
router.get('/expiring', getExpiringProducts);
router.get('/categories', getCategories);
router.get('/:id', getProductById);
router.put('/:id', updateProduct);
router.delete('/:id', deleteProduct);

module.exports = router;