const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  getMonthlySales,
  getTopProducts,
  getWeeklySales,
  getGSTReport,
  getDashboardStats
} = require('../controllers/reportController');

router.use(auth);

router.get('/dashboard', getDashboardStats);
router.get('/monthly', getMonthlySales);
router.get('/weekly', getWeeklySales);
router.get('/top-products', getTopProducts);
router.get('/gst', getGSTReport);

module.exports = router;