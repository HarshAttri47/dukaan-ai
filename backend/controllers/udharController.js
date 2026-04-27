const pool = require('../config/db');

const addUdhar = async (req, res) => {
  try {
    const shop_id = req.shop.id;
    const { customer_name, customer_phone, amount, due_date, note } = req.body;

    if (!customer_name || !amount) {
      return res.status(400).json({ error: 'Customer name and amount are required.' });
    }

    const [result] = await pool.query(
      'INSERT INTO udhar (shop_id, customer_name, customer_phone, amount, due_date, status, note) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [shop_id, customer_name, customer_phone || null, amount, due_date || null, 'pending', note || null]
    );

    res.status(201).json({
      message: 'Udhar entry added successfully!',
      udhar_id: result.insertId
    });

  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

const getAllUdhar = async (req, res) => {
  try {
    const shop_id = req.shop.id;
    const { status } = req.query;

    let query = `
      SELECT *, 
      (amount - paid_amount) as remaining,
      DATEDIFF(due_date, NOW()) as days_until_due
      FROM udhar WHERE shop_id = ?`;
    let params = [shop_id];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    query += ' ORDER BY created_at DESC';

    const [udhar] = await pool.query(query, params);

    const [summary] = await pool.query(
      `SELECT 
        COALESCE(SUM(amount - paid_amount), 0) as total_pending,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count,
        COUNT(CASE WHEN status = 'partial' THEN 1 END) as partial_count,
        COUNT(CASE WHEN due_date < NOW() AND status != 'paid' THEN 1 END) as overdue_count
       FROM udhar WHERE shop_id = ?`,
      [shop_id]
    );

    res.json({ udhar, summary: summary[0] });

  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

const recordPayment = async (req, res) => {
  try {
    const shop_id = req.shop.id;
    const { id } = req.params;
    const { paid_amount } = req.body;

    const [rows] = await pool.query(
      'SELECT * FROM udhar WHERE id = ? AND shop_id = ?',
      [id, shop_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Udhar entry not found.' });
    }

    const udhar = rows[0];
    const newPaidAmount = parseFloat(udhar.paid_amount) + parseFloat(paid_amount);
    const remaining = parseFloat(udhar.amount) - newPaidAmount;

    let newStatus = 'partial';
    if (remaining <= 0) newStatus = 'paid';
    if (newPaidAmount <= 0) newStatus = 'pending';

    await pool.query(
      'UPDATE udhar SET paid_amount = ?, status = ? WHERE id = ?',
      [newPaidAmount, newStatus, id]
    );

    res.json({
      message: 'Payment recorded successfully!',
      remaining: Math.max(0, remaining),
      status: newStatus
    });

  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

const deleteUdhar = async (req, res) => {
  try {
    const shop_id = req.shop.id;
    const { id } = req.params;

    await pool.query('DELETE FROM udhar WHERE id = ? AND shop_id = ?', [id, shop_id]);
    res.json({ message: 'Udhar entry deleted.' });

  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

module.exports = { addUdhar, getAllUdhar, recordPayment, deleteUdhar };