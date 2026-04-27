const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { createBill, getAllBills, getBillById, getTodaySummary } = require('../controllers/billController');

router.use(auth);

router.post('/', createBill);
router.get('/', getAllBills);
router.get('/today', getTodaySummary);
router.get('/:id', getBillById);

module.exports = router;