const pool = require('../config/db');

const getMonthlySales = async (req, res) => {
  try {
    const shop_id = req.shop.id;
    const { year, month } = req.query;

    const targetYear = year || new Date().getFullYear();
    const targetMonth = month || new Date().getMonth() + 1;

    const [daily] = await pool.query(
      `SELECT 
        DAY(created_at) as day,
        COUNT(*) as total_bills,
        COALESCE(SUM(total_amount), 0) as total_sales,
        COALESCE(SUM(gst_amount), 0) as total_gst
       FROM bills
       WHERE shop_id = ? 
       AND YEAR(created_at) = ? 
       AND MONTH(created_at) = ?
       GROUP BY DAY(created_at)
       ORDER BY day ASC`,
      [shop_id, targetYear, targetMonth]
    );

    const [summary] = await pool.query(
      `SELECT
        COUNT(*) as total_bills,
        COALESCE(SUM(total_amount), 0) as total_sales,
        COALESCE(SUM(gst_amount), 0) as total_gst,
        COALESCE(AVG(total_amount), 0) as avg_bill_value,
        COALESCE(SUM(CASE WHEN payment_mode='cash' THEN total_amount ELSE 0 END), 0) as cash_sales,
        COALESCE(SUM(CASE WHEN payment_mode='upi' THEN total_amount ELSE 0 END), 0) as upi_sales,
        COALESCE(SUM(CASE WHEN payment_mode='udhar' THEN total_amount ELSE 0 END), 0) as udhar_sales
       FROM bills
       WHERE shop_id = ?
       AND YEAR(created_at) = ?
       AND MONTH(created_at) = ?`,
      [shop_id, targetYear, targetMonth]
    );

    const [lastMonth] = await pool.query(
      `SELECT COALESCE(SUM(total_amount), 0) as total_sales
       FROM bills
       WHERE shop_id = ?
       AND YEAR(created_at) = YEAR(DATE_SUB(NOW(), INTERVAL 1 MONTH))
       AND MONTH(created_at) = MONTH(DATE_SUB(NOW(), INTERVAL 1 MONTH))`,
      [shop_id]
    );

    const thisMonthSales = parseFloat(summary[0].total_sales);
    const lastMonthSales = parseFloat(lastMonth[0].total_sales);
    const growth = lastMonthSales > 0
      ? parseFloat(((thisMonthSales - lastMonthSales) / lastMonthSales * 100).toFixed(1))
      : 0;

    res.json({
      daily,
      summary: {
        ...summary[0],
        last_month_sales: lastMonthSales,
        growth_percentage: growth
      },
      period: { year: targetYear, month: targetMonth }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error.' });
  }
};

const getTopProducts = async (req, res) => {
  try {
    const shop_id = req.shop.id;
    const { limit = 10, period = '30' } = req.query;

    const [products] = await pool.query(
      `SELECT 
        bi.product_name,
        SUM(bi.quantity) as total_quantity_sold,
        SUM(bi.subtotal) as total_revenue,
        COUNT(DISTINCT bi.bill_id) as times_sold
       FROM bill_items bi
       JOIN bills b ON bi.bill_id = b.id
       WHERE b.shop_id = ?
       AND b.created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
       GROUP BY bi.product_name
       ORDER BY total_revenue DESC
       LIMIT ?`,
      [shop_id, parseInt(period), parseInt(limit)]
    );

    res.json({ products, period_days: period });

  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

const getWeeklySales = async (req, res) => {
  try {
    const shop_id = req.shop.id;

    const [weekly] = await pool.query(
      `SELECT 
        DAYNAME(created_at) as day_name,
        DAYOFWEEK(created_at) as day_number,
        COUNT(*) as total_bills,
        COALESCE(SUM(total_amount), 0) as total_sales
       FROM bills
       WHERE shop_id = ?
       AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
       GROUP BY DAYOFWEEK(created_at), DAYNAME(created_at)
       ORDER BY day_number ASC`,
      [shop_id]
    );

    res.json({ weekly });

  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

const getGSTReport = async (req, res) => {
  try {
    const shop_id = req.shop.id;
    const { year, month } = req.query;

    const targetYear = year || new Date().getFullYear();
    const targetMonth = month || new Date().getMonth() + 1;

    const [shop] = await pool.query(
      'SELECT shop_name, owner_name, address, gst_number, phone FROM shop_profile WHERE id = ?',
      [shop_id]
    );

    const [bills] = await pool.query(
      `SELECT 
        id as bill_no,
        customer_name,
        total_amount,
        gst_amount,
        (total_amount - gst_amount) as taxable_amount,
        payment_mode,
        created_at
       FROM bills
       WHERE shop_id = ?
       AND YEAR(created_at) = ?
       AND MONTH(created_at) = ?
       ORDER BY created_at ASC`,
      [shop_id, targetYear, targetMonth]
    );

    const [totals] = await pool.query(
      `SELECT
        COALESCE(SUM(total_amount), 0) as gross_total,
        COALESCE(SUM(gst_amount), 0) as total_gst,
        COALESCE(SUM(total_amount - gst_amount), 0) as total_taxable,
        COUNT(*) as total_transactions
       FROM bills
       WHERE shop_id = ?
       AND YEAR(created_at) = ?
       AND MONTH(created_at) = ?`,
      [shop_id, targetYear, targetMonth]
    );

    res.json({
      shop: shop[0],
      period: { year: targetYear, month: targetMonth },
      bills,
      totals: totals[0]
    });

  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

const getDashboardStats = async (req, res) => {
  try {
    const shop_id = req.shop.id;

    const [todayStats] = await pool.query(
      `SELECT
        COUNT(*) as today_bills,
        COALESCE(SUM(total_amount), 0) as today_sales
       FROM bills WHERE shop_id = ? AND DATE(created_at) = CURDATE()`,
      [shop_id]
    );

    const [monthStats] = await pool.query(
      `SELECT
        COUNT(*) as month_bills,
        COALESCE(SUM(total_amount), 0) as month_sales
       FROM bills WHERE shop_id = ?
       AND MONTH(created_at) = MONTH(NOW())
       AND YEAR(created_at) = YEAR(NOW())`,
      [shop_id]
    );

    const [inventoryStats] = await pool.query(
      `SELECT
        COUNT(*) as total_products,
        COUNT(CASE WHEN stock_quantity <= 5 THEN 1 END) as low_stock_count,
        COUNT(CASE WHEN expiry_date IS NOT NULL AND expiry_date <= DATE_ADD(NOW(), INTERVAL 7 DAY) THEN 1 END) as expiring_soon
       FROM products WHERE shop_id = ?`,
      [shop_id]
    );

    const [udharStats] = await pool.query(
      `SELECT
        COUNT(CASE WHEN status != 'paid' THEN 1 END) as pending_count,
        COALESCE(SUM(CASE WHEN status != 'paid' THEN amount - paid_amount ELSE 0 END), 0) as total_pending
       FROM udhar WHERE shop_id = ?`,
      [shop_id]
    );

    const [customerStats] = await pool.query(
      'SELECT COUNT(*) as total_customers FROM customers WHERE shop_id = ?',
      [shop_id]
    );

    res.json({
      today: todayStats[0],
      month: monthStats[0],
      inventory: inventoryStats[0],
      udhar: udharStats[0],
      customers: customerStats[0]
    });

  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
};

module.exports = {
  getMonthlySales,
  getTopProducts,
  getWeeklySales,
  getGSTReport,
  getDashboardStats
};