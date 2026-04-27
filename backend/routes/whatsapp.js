const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  sendBillOnWhatsApp,
  sendUdharReminderWhatsApp,
  sendBulkUdharReminders,
  sendLowStockAlertWhatsApp
} = require('../controllers/whatsappController');

router.use(auth);

router.post('/send-bill', sendBillOnWhatsApp);
router.post('/send-udhar-reminder', sendUdharReminderWhatsApp);
router.post('/send-bulk-reminders', sendBulkUdharReminders);
router.post('/low-stock-alert', sendLowStockAlertWhatsApp);

module.exports = router;