import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { reportAPI, productAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import {
  TrendingUp, Package, BookOpen, Users,
  AlertTriangle, Receipt, Mic, ArrowRight
} from 'lucide-react';

export default function Dashboard() {
  const { shop } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [lowStock, setLowStock] = useState([]);
  const [expiring, setExpiring] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, lowStockRes, expiringRes] = await Promise.all([
        reportAPI.getDashboard(),
        productAPI.getLowStock(),
        productAPI.getExpiring()
      ]);
      setStats(statsRes.data);
      setLowStock(lowStockRes.data.products);
      setExpiring(expiringRes.data.products);
    } catch (err) {
      toast.error('Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Good morning, {shop?.owner_name}! 👋</h1>
          <p style={{ color: '#888', fontSize: 14, marginTop: 4 }}>{shop?.shop_name}</p>
        </div>
        <button className="btn btn-primary"
          onClick={() => navigate('/magic-mic')}
          style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Mic size={16} /> Magic Mic
        </button>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="label">Today's sales</div>
          <div className="value green">₹{parseFloat(stats?.today?.today_sales || 0).toLocaleString('en-IN')}</div>
          <div className="sub" style={{ color: '#888' }}>{stats?.today?.today_bills || 0} bills today</div>
        </div>
        <div className="stat-card">
          <div className="label">Monthly sales</div>
          <div className="value blue">₹{parseFloat(stats?.month?.month_sales || 0).toLocaleString('en-IN')}</div>
          <div className="sub" style={{ color: '#888' }}>{stats?.month?.month_bills || 0} bills this month</div>
        </div>
        <div className="stat-card">
          <div className="label">Pending udhar</div>
          <div className="value red">₹{parseFloat(stats?.udhar?.total_pending || 0).toLocaleString('en-IN')}</div>
          <div className="sub" style={{ color: '#888' }}>{stats?.udhar?.pending_count || 0} customers</div>
        </div>
        <div className="stat-card">
          <div className="label">Total customers</div>
          <div className="value" style={{ color: '#534AB7' }}>{stats?.customers?.total_customers || 0}</div>
          <div className="sub" style={{ color: '#888' }}>Loyalty members</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ fontSize: 15, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={16} color="#BA7517" /> Low stock alerts
            </h3>
            <button className="btn btn-outline" style={{ padding: '4px 10px', fontSize: 12 }}
              onClick={() => navigate('/inventory')}>
              View all
            </button>
          </div>
          {lowStock.length === 0 ? (
            <div className="empty-state" style={{ padding: '1rem' }}>
              <p>All products well stocked!</p>
            </div>
          ) : (
            <table>
              <tbody>
                {lowStock.slice(0, 5).map(p => (
                  <tr key={p.id}>
                    <td style={{ fontSize: 13 }}>{p.name}</td>
                    <td>
                      <span className={`tag ${p.stock_quantity === 0 ? 'tag-red' : 'tag-amber'}`}>
                        {p.stock_quantity} left
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ fontSize: 15, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Package size={16} color="#E24B4A" /> Expiring soon
            </h3>
            <button className="btn btn-outline" style={{ padding: '4px 10px', fontSize: 12 }}
              onClick={() => navigate('/inventory')}>
              View all
            </button>
          </div>
          {expiring.length === 0 ? (
            <div className="empty-state" style={{ padding: '1rem' }}>
              <p>No products expiring soon!</p>
            </div>
          ) : (
            <table>
              <tbody>
                {expiring.slice(0, 5).map(p => (
                  <tr key={p.id}>
                    <td style={{ fontSize: 13 }}>{p.name}</td>
                    <td>
                      <span className={`tag ${p.days_left <= 3 ? 'tag-red' : 'tag-amber'}`}>
                        {p.days_left}d left
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
        {[
          { label: 'New bill', icon: Receipt, path: '/billing', color: '#1D9E75' },
          { label: 'Inventory', icon: Package, path: '/inventory', color: '#185FA5' },
          { label: 'Udhar', icon: BookOpen, path: '/udhar', color: '#BA7517' },
          { label: 'Reports', icon: TrendingUp, path: '/reports', color: '#534AB7' },
          { label: 'Customers', icon: Users, path: '/customers', color: '#D85A30' },
          { label: 'Magic Mic', icon: Mic, path: '/magic-mic', color: '#1D9E75' },
        ].map(({ label, icon: Icon, path, color }) => (
          <button key={path} onClick={() => navigate(path)}
            style={{
              background: 'white', border: '1px solid #e0e0e0',
              borderRadius: 12, padding: '1rem', cursor: 'pointer',
              display: 'flex', flexDirection: 'column', alignItems: 'flex-start',
              gap: 10, transition: 'all 0.15s', textAlign: 'left'
            }}
            onMouseOver={e => e.currentTarget.style.borderColor = color}
            onMouseOut={e => e.currentTarget.style.borderColor = '#e0e0e0'}
          >
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: color + '20', display: 'flex',
              alignItems: 'center', justifyContent: 'center'
            }}>
              <Icon size={18} color={color} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 13, fontWeight: 500 }}>{label}</span>
              <ArrowRight size={14} color="#888" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}