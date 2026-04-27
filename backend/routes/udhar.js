const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { addUdhar, getAllUdhar, recordPayment, deleteUdhar } = require('../controllers/udharController');

router.use(auth);

router.post('/', addUdhar);
router.get('/', getAllUdhar);
router.put('/:id/pay', recordPayment);
router.delete('/:id', deleteUdhar);

module.exports = router;