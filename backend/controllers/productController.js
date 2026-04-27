const pool = require('../config/db');

const addProduct = async (req, res) => {
  try {
    const { name, category, price, stock_quantity, expiry_date } = req.body;
    const shop_id = req.shop.id;

    if (!name || !price) {
      return res.status(400).json({ error: 'Product name and price are required.' });
    }

    const [result] = await pool.query(
      'INSERT INTO products (shop_id, name, category, price, stock_quantity, expiry_date) VALUES (?, ?, ?, ?, ?, ?)',
      [shop_id, name, category, price, stock_quantity || 0, expiry_date || null]
    );

    res.status(201).json({
      message: 'Product added successfully!',
      product_id: result.insertId
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while adding product.' });
  }
};

const getAllProducts = async (req, res) => {
  try {
    const shop_id = req.shop.id;
    const { search, category, low_stock } = req.query;

    let query = 'SELECT * FROM products WHERE shop_id = ?';
    let params = [shop_id];

    if (search) {
      query += ' AND name LIKE ?';
      params.push(`%${search}%`);
    }

    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }

    if (low_stock === 'true') {
      query += ' AND stock_quantity <= 5';
    }

    query += ' ORDER BY created_at DESC';

    const [products] = await pool.query(query, params);

    const [lowStockCount] = await pool.query(
      'SELECT COUNT(*) as count FROM products WHERE shop_id = ? AND stock_quantity <= 5',
      [shop_id]
    );

    const [expiryCount] = await pool.query(
      'SELECT COUNT(*) as count FROM products WHERE shop_id = ? AND expiry_date IS NOT NULL AND expiry_date <= DATE_ADD(NOW(), INTERVAL 7 DAY)',
      [shop_id]
    );

    res.json({
      products,
      total: products.length,
      low_stock_count: lowStockCount[0].count,
      expiry_soon_count: expiryCount[0].count
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while fetching products.' });
  }
};

const getProductById = async (req, res) => {
  try {
    const shop_id = req.shop.id;
    const { id } = req.params;

    const [rows] = await pool.query(
      'SELECT * FROM products WHERE id = ? AND shop_id = ?',
      [id, shop_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

const updateProduct = async (req, res) => {
  try {
    const shop_id = req.shop.id;
    const { id } = req.params;
    const { name, category, price, stock_quantity, expiry_date } = req.body;

    const [existing] = await pool.query(
      'SELECT id FROM products WHERE id = ? AND shop_id = ?',
      [id, shop_id]
    );

    if (existing.length === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    await pool.query(
      'UPDATE products SET name=?, category=?, price=?, stock_quantity=?, expiry_date=? WHERE id=? AND shop_id=?',
      [name, category, price, stock_quantity, expiry_date || null, id, shop_id]
    );

    res.json({ message: 'Product updated successfully!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while updating product.' });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const shop_id = req.shop.id;
    const { id } = req.params;

    const [existing] = await pool.query(
      'SELECT id FROM products WHERE id = ? AND shop_id = ?',
      [id, shop_id]
    );

    if (existing.length === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    await pool.query('DELETE FROM products WHERE id = ? AND shop_id = ?', [id, shop_id]);

    res.json({ message: 'Product deleted successfully!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while deleting product.' });
  }
};

const getLowStockProducts = async (req, res) => {
  try {
    const shop_id = req.shop.id;

    const [products] = await pool.query(
      'SELECT * FROM products WHERE shop_id = ? AND stock_quantity <= 5 ORDER BY stock_quantity ASC',
      [shop_id]
    );

    res.json({ products, count: products.length });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

const getExpiringProducts = async (req, res) => {
  try {
    const shop_id = req.shop.id;

    const [products] = await pool.query(
      `SELECT *, DATEDIFF(expiry_date, NOW()) as days_left 
       FROM products 
       WHERE shop_id = ? 
       AND expiry_date IS NOT NULL 
       AND expiry_date <= DATE_ADD(NOW(), INTERVAL 30 DAY)
       ORDER BY expiry_date ASC`,
      [shop_id]
    );

    res.json({ products, count: products.length });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

const getCategories = async (req, res) => {
  try {
    const shop_id = req.shop.id;

    const [categories] = await pool.query(
      'SELECT DISTINCT category FROM products WHERE shop_id = ? AND category IS NOT NULL',
      [shop_id]
    );

    res.json(categories.map(c => c.category));
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

module.exports = {
  addProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getLowStockProducts,
  getExpiringProducts,
  getCategories
};