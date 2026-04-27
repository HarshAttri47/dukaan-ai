const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  getAllCustomers,
  getCustomerById,
  redeemLoyaltyPoints,
  getTopCustomers
} = require('../controllers/customerController');

router.use(auth);

router.get('/', getAllCustomers);
router.get('/top', getTopCustomers);
router.get('/:id', getCustomerById);
router.post('/:id/redeem', redeemLoyaltyPoints);

module.exports = router;