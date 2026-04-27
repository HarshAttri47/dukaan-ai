const { routeIntent, generatePoster } = require('../services/geminiService');
const pool = require('../config/db');

const processCommand = async (req, res) => {
  try {
    const { command } = req.body;
    const shop_id = req.shop.id;

    if (!command) {
      return res.status(400).json({ error: 'Command is required.' });
    }

    const result = await routeIntent(command);
    const { intent, data } = result;

    if (intent === 'ADD') {
      const { name, category, price, stock_quantity, expiry_date } = data;

      const [existing] = await pool.query(
        'SELECT id, stock_quantity FROM products WHERE shop_id = ? AND name LIKE ?',
        [shop_id, `%${name}%`]
      );

      if (existing.length > 0) {
        await pool.query(
          'UPDATE products SET stock_quantity = stock_quantity + ?, price = ? WHERE id = ?',
          [stock_quantity || 1, price, existing[0].id]
        );
        return res.json({
          intent: 'ADD',
          action: 'updated',
          message: `Updated ${name} — added ${stock_quantity || 1} units at ₹${price}`,
          data
        });
      }

      const [insertResult] = await pool.query(
        'INSERT INTO products (shop_id, name, category, price, stock_quantity, expiry_date) VALUES (?, ?, ?, ?, ?, ?)',
        [shop_id, name, category || 'General', price, stock_quantity || 1, expiry_date || null]
      );

      return res.json({
        intent: 'ADD',
        action: 'created',
        message: `Added ${name} — ${stock_quantity || 1} units at ₹${price}`,
        product_id: insertResult.insertId,
        data
      });
    }

    if (intent === 'BILL') {
      const { items, customer_name, payment_mode } = data;
      const billItems = [];
      let subtotal = 0;
      const errors = [];

      for (const item of items) {
        const [products] = await pool.query(
          'SELECT id, name, price, stock_quantity FROM products WHERE shop_id = ? AND name LIKE ?',
          [shop_id, `%${item.name}%`]
        );

        if (products.length === 0) {
          errors.push(`Product "${item.name}" not found in inventory.`);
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

      const [billResult] = await pool.query(
        'INSERT INTO bills (shop_id, customer_name, customer_phone, total_amount, gst_amount, payment_mode, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [shop_id, customer_name || 'Walk-in Customer', null, total_amount, gst_amount, payment_mode || 'cash', payment_mode === 'udhar' ? 'pending' : 'paid']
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

      if (payment_mode === 'udhar' && customer_name) {
        await pool.query(
          'INSERT INTO udhar (shop_id, customer_name, amount, due_date, status) VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 30 DAY), ?)',
          [shop_id, customer_name, total_amount, 'pending']
        );
      }

      await pool.query(
        `INSERT INTO customers (shop_id, name, total_purchases, visit_count, loyalty_points)
         VALUES (?, ?, ?, 1, ?)
         ON DUPLICATE KEY UPDATE
         total_purchases = total_purchases + ?,
         visit_count = visit_count + 1,
         loyalty_points = loyalty_points + ?`,
        [shop_id, customer_name || 'Walk-in Customer', total_amount, Math.floor(total_amount / 10),
         total_amount, Math.floor(total_amount / 10)]
      );

      return res.json({
        intent: 'BILL',
        message: 'Bill generated successfully!',
        bill: {
          bill_id,
          customer_name: customer_name || 'Walk-in Customer',
          items: billItems,
          subtotal,
          gst_amount,
          total_amount,
          payment_mode: payment_mode || 'cash'
        },
        errors: errors.length > 0 ? errors : undefined
      });
    }

    if (intent === 'POSTER') {
      const [shop] = await pool.query('SELECT shop_name FROM shop_profile WHERE id = ?', [shop_id]);
      const posterContent = await generatePoster(
        data.title,
        data.description,
        data.discount,
        shop[0].shop_name
      );

      return res.json({
        intent: 'POSTER',
        message: 'Poster content generated!',
        poster: posterContent
      });
    }

    res.status(400).json({ error: 'Could not understand the command.' });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'AI processing error: ' + err.message });
  }
};

module.exports = { processCommand };