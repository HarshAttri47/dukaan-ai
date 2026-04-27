const pool = require('../config/db');
const {
  sendWhatsAppMessage,
  sendBillMessage,
  sendUdharReminder,
  sendLowStockAlert
} = require('../services/whatsappService');

const sendBillOnWhatsApp = async (req, res) => {
  try {
    const shop_id = req.shop.id;
    const { bill_id, phone } = req.body;

    if (!bill_id || !phone) {
      return res.status(400).json({ error: 'bill_id and phone are required.' });
    }

    const [bills] = await pool.query(
      'SELECT * FROM bills WHERE id = ? AND shop_id = ?',
      [bill_id, shop_id]
    );

    if (bills.length === 0) {
      return res.status(404).json({ error: 'Bill not found.' });
    }

    const [items] = await pool.query(
      'SELECT * FROM bill_items WHERE bill_id = ?',
      [bill_id]
    );

    const [shop] = await pool.query(
      'SELECT shop_name FROM shop_profile WHERE id = ?',
      [shop_id]
    );

    const bill = {
      ...bills[0],
      items,
      bill_id
    };

    const message = sendBillMessage(bill, shop[0].shop_name);
    const result = await sendWhatsAppMessage(phone, message);

    if (result.success) {
      res.json({ message: 'Bill sent on WhatsApp successfully!', sid: result.sid });
    } else {
      res.status(500).json({ error: 'Failed to send WhatsApp message.', details: result.error });
    }

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error.' });
  }
};

const sendUdharReminderWhatsApp = async (req, res) => {
  try {
    const shop_id = req.shop.id;
    const { udhar_id } = req.body;

    const [udharRows] = await pool.query(
      'SELECT * FROM udhar WHERE id = ? AND shop_id = ?',
      [udhar_id, shop_id]
    );

    if (udharRows.length === 0) {
      return res.status(404).json({ error: 'Udhar entry not found.' });
    }

    const udhar = udharRows[0];

    if (!udhar.customer_phone) {
      return res.status(400).json({ error: 'No phone number for this customer.' });
    }

    const [shop] = await pool.query(
      'SELECT shop_name FROM shop_profile WHERE id = ?',
      [shop_id]
    );

    const message = sendUdharReminder(udhar, shop[0].shop_name);
    const result = await sendWhatsAppMessage(udhar.customer_phone, message);

    if (result.success) {
      res.json({ message: 'Udhar reminder sent successfully!', sid: result.sid });
    } else {
      res.status(500).json({ error: 'Failed to send reminder.', details: result.error });
    }

  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

const sendBulkUdharReminders = async (req, res) => {
  try {
    const shop_id = req.shop.id;

    const [udharList] = await pool.query(
      `SELECT * FROM udhar 
       WHERE shop_id = ? 
       AND status != 'paid' 
       AND customer_phone IS NOT NULL`,
      [shop_id]
    );

    if (udharList.length === 0) {
      return res.json({ message: 'No pending udhar with phone numbers found.' });
    }

    const [shop] = await pool.query(
      'SELECT shop_name FROM shop_profile WHERE id = ?',
      [shop_id]
    );

    const results = [];

    for (const udhar of udharList) {
      const message = sendUdharReminder(udhar, shop[0].shop_name);
      const result = await sendWhatsAppMessage(udhar.customer_phone, message);
      results.push({
        customer: udhar.customer_name,
        phone: udhar.customer_phone,
        success: result.success
      });
    }

    const successCount = results.filter(r => r.success).length;

    res.json({
      message: `Reminders sent to ${successCount}/${udharList.length} customers.`,
      results
    });

  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

const sendLowStockAlertWhatsApp = async (req, res) => {
  try {
    const shop_id = req.shop.id;
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({ error: 'Phone number is required.' });
    }

    const [products] = await pool.query(
      'SELECT * FROM products WHERE shop_id = ? AND stock_quantity <= 5',
      [shop_id]
    );

    if (products.length === 0) {
      return res.json({ message: 'No low stock products found.' });
    }

    const [shop] = await pool.query(
      'SELECT shop_name FROM shop_profile WHERE id = ?',
      [shop_id]
    );

    const message = sendLowStockAlert(products, shop[0].shop_name);
    const result = await sendWhatsAppMessage(phone, message);

    if (result.success) {
      res.json({
        message: 'Low stock alert sent successfully!',
        products_count: products.length
      });
    } else {
      res.status(500).json({ error: 'Failed to send alert.', details: result.error });
    }

  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

module.exports = {
  sendBillOnWhatsApp,
  sendUdharReminderWhatsApp,
  sendBulkUdharReminders,
  sendLowStockAlertWhatsApp
};