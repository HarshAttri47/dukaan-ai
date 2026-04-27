const pool = require('../config/db');

const createBill = async (req, res) => {
  try {
    const shop_id = req.shop.id;
    const { customer_name, customer_phone, items, payment_mode } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ error: 'At least one item is required.' });
    }

    let subtotal = 0;
    const billItems = [];
    const errors = [];

    for (const item of items) {
      const [products] = await pool.query(
        'SELECT id, name, price, stock_quantity FROM products WHERE id = ? AND shop_id = ?',
        [item.product_id, shop_id]
      );

      if (products.length === 0) {
        errors.push(`Product ID ${item.product_id} not found.`);
        continue;
      }

      const product = products[0];

      if (product.stock_quantity < item.quantity) {
        errors.push(`Insufficient stock for "${product.name}". Available: ${product.stock_quantity}`);
        continue;
      }

      const itemSubtotal = product.price * item.quantity;
      subtotal += itemSubtotal;

      billItems.push({
        product_id: product.id,
        product_name: product.name,
        quantity: item.quantity,
        price: product.price,
        subtotal: itemSubtotal
      });
    }

    if (billItems.length === 0) {
      return res.status(400).json({ error: 'No valid items to bill.', errors });
    }

    const gst_amount = parseFloat((subtotal * 0.05).toFixed(2));
    const total_amount = parseFloat((subtotal + gst_amount).toFixed(2));
    const status = payment_mode === 'udhar' ? 'pending' : 'paid';

    const [billResult] = await pool.query(
      'INSERT INTO bills (shop_id, customer_name, customer_phone, total_amount, gst_amount, payment_mode, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [shop_id, customer_name || 'Walk-in Customer', customer_phone || null, total_amount, gst_amount, payment_mode || 'cash', status]
    );

    const bill_id = billResult.insertId;

    for (const item of billItems) {
      await pool.query(
        'INSERT INTO bill_items (bill_id, product_id, product_name, quantity, price, subtotal) VALUES (?, ?, ?, ?, ?, ?)',
        [bill_id, item.product_id, item.product_name, item.quantity, item.price, item.subtotal]
      );

      await pool.query(
        'UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?',
        [item.quantity, item.product_id]
      );
    }

    if (payment_mode === 'udhar') {
      await pool.query(
        'INSERT INTO udhar (shop_id, customer_name, customer_phone, amount, due_date, status, note) VALUES (?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 30 DAY), ?, ?)',
        [shop_id, customer_name || 'Walk-in Customer', customer_phone || null, total_amount, 'pending', `Bill #${bill_id}`]
      );
    }

    if (customer_name) {
      await pool.query(
        `INSERT INTO customers (shop_id, name, phone, total_purchases, visit_count, loyalty_points)
         VALUES (?, ?, ?, ?, 1, ?)
         ON DUPLICATE KEY UPDATE
         total_purchases = total_purchases + ?,
         visit_count = visit_count + 1,
         loyalty_points = loyalty_points + ?`,
        [shop_id, customer_name, customer_phone || null, total_amount, Math.floor(total_amount / 10),
         total_amount, Math.floor(total_amount / 10)]
      );
    }

    res.status(201).json({
      message: 'Bill created successfully!',
      bill: {
        bill_id,
        customer_name: customer_name || 'Walk-in Customer',
        customer_phone: customer_phone || null,
        items: billItems,
        subtotal,
        gst_amount,
        total_amount,
        payment_mode: payment_mode || 'cash',
        status
      },
      errors: errors.length > 0 ? errors : undefined
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while creating bill.' });
  }
};

const getAllBills = async (req, res) => {
  try {
    const shop_id = req.shop.id;
    const { payment_mode, status, date } = req.query;

    let query = 'SELECT * FROM bills WHERE shop_id = ?';
    let params = [shop_id];

    if (payment_mode) {
      query += ' AND payment_mode = ?';
      params.push(payment_mode);
    }

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    if (date) {
      query += ' AND DATE(created_at) = ?';
      params.push(date);
    }

    query += ' ORDER BY created_at DESC';

    const [bills] = await pool.query(query, params);
    res.json({ bills, total: bills.length });

  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

const getBillById = async (req, res) => {
  try {
    const shop_id = req.shop.id;
    const { id } = req.params;

    const [bills] = await pool.query(
      'SELECT * FROM bills WHERE id = ? AND shop_id = ?',
      [id, shop_id]
    );

    if (bills.length === 0) {
      return res.status(404).json({ error: 'Bill not found.' });
    }

    const [items] = await pool.query(
      'SELECT * FROM bill_items WHERE bill_id = ?',
      [id]
    );

    const [shop] = await pool.query(
      'SELECT shop_name, owner_name, address, phone, gst_number FROM shop_profile WHERE id = ?',
      [shop_id]
    );

    res.json({
      bill: bills[0],
      items,
      shop: shop[0]
    });

  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

const getTodaySummary = async (req, res) => {
  try {
    const shop_id = req.shop.id;

    const [summary] = await pool.query(
      `SELECT 
        COUNT(*) as total_bills,
        COALESCE(SUM(total_amount), 0) as total_sales,
        COALESCE(SUM(CASE WHEN payment_mode = 'cash' THEN total_amount ELSE 0 END), 0) as cash_sales,
        COALESCE(SUM(CASE WHEN payment_mode = 'upi' THEN total_amount ELSE 0 END), 0) as upi_sales,
        COALESCE(SUM(CASE WHEN payment_mode = 'udhar' THEN total_amount ELSE 0 END), 0) as udhar_sales
       FROM bills 
       WHERE shop_id = ? AND DATE(created_at) = CURDATE()`,
      [shop_id]
    );

    const [yesterday] = await pool.query(
      `SELECT COALESCE(SUM(total_amount), 0) as total_sales
       FROM bills 
       WHERE shop_id = ? AND DATE(created_at) = DATE_SUB(CURDATE(), INTERVAL 1 DAY)`,
      [shop_id]
    );

    const todaySales = parseFloat(summary[0].total_sales);
    const yesterdaySales = parseFloat(yesterday[0].total_sales);
    const growth = yesterdaySales > 0
      ? parseFloat(((todaySales - yesterdaySales) / yesterdaySales * 100).toFixed(1))
      : 0;

    res.json({
      ...summary[0],
      yesterday_sales: yesterdaySales,
      growth_percentage: growth
    });

  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

module.exports = { createBill, getAllBills, getBillById, getTodaySummary };