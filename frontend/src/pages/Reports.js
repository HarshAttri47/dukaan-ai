import React, { useState, useEffect } from 'react';
import { reportAPI } from '../services/api';
import toast from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

export default function Reports() {
  const [monthly, setMonthly] = useState(null);
  const [weekly, setWeekly] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [gst, setGst] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    try {
      const [monthRes, weekRes, topRes, gstRes] = await Promise.all([
        reportAPI.getMonthly(),
        reportAPI.getWeekly(),
        reportAPI.getTopProducts(),
        reportAPI.getGST()
      ]);
      setMonthly(monthRes.data);
      setWeekly(weekRes.data.weekly);
      setTopProducts(topRes.data.products);
      setGst(gstRes.data);
    } catch { toast.error('Failed to load reports.'); }
    finally { setLoading(false); }
  };

  if (loading) return <div className="loading">Loading reports...</div>;

  const tabs = ['overview', 'weekly', 'top products', 'gst report'];

  return (
    <div>
      <div className="page-header">
        <h1>Reports</h1>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="label">Monthly sales</div>
          <div className="value green">₹{parseFloat(monthly?.summary?.total_sales || 0).toLocaleString('en-IN')}</div>
          <div className="sub" style={{ color: monthly?.summary?.growth_percentage >= 0 ? '#1D9E75' : '#E24B4A' }}>
            {monthly?.summary?.growth_percentage >= 0 ? '+' : ''}{monthly?.summary?.growth_percentage || 0}% vs last month
          </div>
        </div>
        <div className="stat-card">
          <div className="label">Total bills</div>
          <div className="value blue">{monthly?.summary?.total_bills || 0}</div>
          <div className="sub" style={{ color: '#888' }}>
            Avg ₹{parseFloat(monthly?.summary?.avg_bill_value || 0).toFixed(0)} per bill
          </div>
        </div>
        <div className="stat-card">
          <div className="label">Total GST collected</div>
          <div className="value amber">₹{parseFloat(monthly?.summary?.total_gst || 0).toLocaleString('en-IN')}</div>
        </div>
        <div className="stat-card">
          <div className="label">Cash sales</div>
          <div className="value">₹{parseFloat(monthly?.summary?.cash_sales || 0).toLocaleString('en-IN')}</div>
          <div className="sub" style={{ color: '#888' }}>
            UPI: ₹{parseFloat(monthly?.summary?.upi_sales || 0).toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {tabs.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            style={{
              padding: '6px 16px', borderRadius: 20, border: '1px solid',
              borderColor: activeTab === tab ? '#1D9E75' : '#e0e0e0',
              background: activeTab === tab ? '#E1F5EE' : 'white',
              color: activeTab === tab ? '#0F6E56' : '#555',
              fontSize: 13, cursor: 'pointer', fontWeight: activeTab === tab ? 500 : 400,
              textTransform: 'capitalize'
            }}>
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="card">
          <h3 style={{ fontSize: 15, fontWeight: 500, marginBottom: 16 }}>Daily sales this month</h3>
          {monthly?.daily?.length === 0 ? (
            <div className="empty-state"><p>No sales data for this month yet.</p></div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={monthly?.daily || []}>
                <XAxis dataKey="day" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip formatter={(v) => [`₹${parseFloat(v).toLocaleString('en-IN')}`, 'Sales']} />
                <Bar dataKey="total_sales" fill="#1D9E75" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      )}

      {activeTab === 'weekly' && (
        <div className="card">
          <h3 style={{ fontSize: 15, fontWeight: 500, marginBottom: 16 }}>Sales this week</h3>
          {weekly.length === 0 ? (
            <div className="empty-state"><p>No sales data for this week yet.</p></div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={weekly}>
                <XAxis dataKey="day_name" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip formatter={(v) => [`₹${parseFloat(v).toLocaleString('en-IN')}`, 'Sales']} />
                <Line type="monotone" dataKey="total_sales" stroke="#1D9E75" strokeWidth={2} dot={{ fill: '#1D9E75' }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      )}

      {activeTab === 'top products' && (
        <div className="card">
          <h3 style={{ fontSize: 15, fontWeight: 500, marginBottom: 16 }}>Top selling products (last 30 days)</h3>
          {topProducts.length === 0 ? (
            <div className="empty-state"><p>No sales data yet.</p></div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Product</th>
                  <th>Qty sold</th>
                  <th>Revenue</th>
                  <th>Times sold</th>
                </tr>
              </thead>
              <tbody>
                {topProducts.map((p, i) => (
                  <tr key={i}>
                    <td style={{ color: '#888', fontSize: 13 }}>{i + 1}</td>
                    <td style={{ fontWeight: 500 }}>{p.product_name}</td>
                    <td>{p.total_quantity_sold}</td>
                    <td style={{ color: '#1D9E75', fontWeight: 500 }}>₹{parseFloat(p.total_revenue).toLocaleString('en-IN')}</td>
                    <td>{p.times_sold} bills</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {activeTab === 'gst report' && gst && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
            <h3 style={{ fontSize: 15, fontWeight: 500 }}>GST report — {gst.period?.month}/{gst.period?.year}</h3>
          </div>
          <div style={{ background: '#f9f9f9', borderRadius: 10, padding: 16, marginBottom: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
              <div>
                <div style={{ fontSize: 12, color: '#888' }}>Gross total</div>
                <div style={{ fontSize: 18, fontWeight: 500 }}>₹{parseFloat(gst.totals?.gross_total || 0).toLocaleString('en-IN')}</div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: '#888' }}>Total GST (5%)</div>
                <div style={{ fontSize: 18, fontWeight: 500, color: '#BA7517' }}>₹{parseFloat(gst.totals?.total_gst || 0).toLocaleString('en-IN')}</div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: '#888' }}>Transactions</div>
                <div style={{ fontSize: 18, fontWeight: 500 }}>{gst.totals?.total_transactions || 0}</div>
              </div>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Bill #</th>
                <th>Customer</th>
                <th>Taxable amount</th>
                <th>GST</th>
                <th>Total</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {gst.bills?.map(b => (
                <tr key={b.bill_no}>
                  <td style={{ fontSize: 13 }}>#{b.bill_no}</td>
                  <td style={{ fontSize: 13 }}>{b.customer_name}</td>
                  <td>₹{parseFloat(b.taxable_amount).toLocaleString('en-IN')}</td>
                  <td style={{ color: '#BA7517' }}>₹{parseFloat(b.gst_amount).toLocaleString('en-IN')}</td>
                  <td style={{ fontWeight: 500 }}>₹{parseFloat(b.total_amount).toLocaleString('en-IN')}</td>
                  <td style={{ fontSize: 12, color: '#888' }}>{new Date(b.created_at).toLocaleDateString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}