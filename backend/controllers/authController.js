const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const register = async (req, res) => {
  try {
    const { shop_name, owner_name, email, password, phone, address, gst_number } = req.body;

    if (!shop_name || !owner_name || !email || !password) {
      return res.status(400).json({ error: 'Please fill all required fields.' });
    }

    const [existing] = await pool.query('SELECT id FROM shop_profile WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Email already registered.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      'INSERT INTO shop_profile (shop_name, owner_name, email, password, phone, address, gst_number) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [shop_name, owner_name, email, hashedPassword, phone, address, gst_number]
    );

    const token = jwt.sign(
      { id: result.insertId, shop_name, owner_name, email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'Shop registered successfully!',
      token,
      shop: { id: result.insertId, shop_name, owner_name, email, phone, address, gst_number }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error during registration.' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const [rows] = await pool.query('SELECT * FROM shop_profile WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    const shop = rows[0];
    const isMatch = await bcrypt.compare(password, shop.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    const token = jwt.sign(
      { id: shop.id, shop_name: shop.shop_name, owner_name: shop.owner_name, email: shop.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful!',
      token,
      shop: {
        id: shop.id,
        shop_name: shop.shop_name,
        owner_name: shop.owner_name,
        email: shop.email,
        phone: shop.phone,
        address: shop.address,
        gst_number: shop.gst_number
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error during login.' });
  }
};

const getProfile = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, shop_name, owner_name, email, phone, address, gst_number, created_at FROM shop_profile WHERE id = ?',
      [req.shop.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Shop not found.' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { shop_name, owner_name, phone, address, gst_number } = req.body;
    await pool.query(
      'UPDATE shop_profile SET shop_name=?, owner_name=?, phone=?, address=?, gst_number=? WHERE id=?',
      [shop_name, owner_name, phone, address, gst_number, req.shop.id]
    );
    res.json({ message: 'Profile updated successfully!' });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

module.exports = { register, login, getProfile, updateProfile };