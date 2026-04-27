const pool = require('../config/db');

const getAllCustomers = async (req, res) => {
  try {
    const shop_id = req.shop.id;
    const { search } = req.query;

    let query = 'SELECT * FROM customers WHERE shop_id = ?';
    let params = [shop_id];

    if (search) {
      query += ' AND (name LIKE ? OR phone LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY total_purchases DESC';

    const [customers] = await pool.query(query, params);
    res.json({ customers, total: customers.length });

  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

const getCustomerById = async (req, res) => {
  try {
    const shop_id = req.shop.id;
    const { id } = req.params;

    const [customers] = await pool.query(
      'SELECT * FROM customers WHERE id = ? AND shop_id = ?',
      [id, shop_id]
    );

    if (customers.length === 0) {
      return res.status(404).json({ error: 'Customer not found.' });
    }

    const [bills] = await pool.query(
      'SELECT * FROM bills WHERE shop_id = ? AND customer_name = ? ORDER BY created_at DESC LIMIT 10',
      [shop_id, customers[0].name]
    );

    const [udhar] = await pool.query(
      'SELECT * FROM udhar WHERE shop_id = ? AND customer_name = ? AND status != ? ORDER BY created_at DESC',
      [shop_id, customers[0].name, 'paid']
    );

    res.json({
      customer: customers[0],
      recent_bills: bills,
      pending_udhar: udhar
    });

  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

const redeemLoyaltyPoints = async (req, res) => {
  try {
    const shop_id = req.shop.id;
    const { id } = req.params;
    const { points } = req.body;

    const [customers] = await pool.query(
      'SELECT * FROM customers WHERE id = ? AND shop_id = ?',
      [id, shop_id]
    );

    if (customers.length === 0) {
      return res.status(404).json({ error: 'Customer not found.' });
    }

    const customer = customers[0];

    if (customer.loyalty_points < points) {
      return res.status(400).json({
        error: `Insufficient points. Available: ${customer.loyalty_points}`
      });
    }

    await pool.query(
      'UPDATE customers SET loyalty_points = loyalty_points - ? WHERE id = ?',
      [points, id]
    );

    const discount = points;

    res.json({
      message: `${points} points redeemed successfully!`,
      discount_amount: discount,
      remaining_points: customer.loyalty_points - points
    });

  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

const getTopCustomers = async (req, res) => {
  try {
    const shop_id = req.shop.id;

    const [customers] = await pool.query(
      `SELECT * FROM customers 
       WHERE shop_id = ? 
       ORDER BY total_purchases DESC 
       LIMIT 10`,
      [shop_id]
    );

    res.json({ customers });

  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

module.exports = {
  getAllCustomers,
  getCustomerById,
  redeemLoyaltyPoints,
  getTopCustomers
};