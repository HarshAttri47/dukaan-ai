import React, { useState, useEffect } from 'react';
import { customerAPI } from '../services/api';
import toast from 'react-hot-toast';
import { Search, Star, X } from 'lucide-react';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [redeemPoints, setRedeemPoints] = useState('');
  const [showRedeem, setShowRedeem] = useState(false);

  useEffect(() => { fetchCustomers(); }, [search]);

  const fetchCustomers = async () => {
    try {
      const res = await customerAPI.getAll(search ? { search } : {});
      setCustomers(res.data.customers);
    } catch { toast.error('Failed to load customers.'); }
    finally { setLoading(false); }
  };

  const fetchDetail = async (customer) => {
    try {
      const res = await customerAPI.getById(customer.id);
      setSelected(customer);
      setDetail(res.data);
    } catch { toast.error('Failed to load customer details.'); }
  };

  const handleRedeem = async (e) => {
    e.preventDefault();
    try {
      const res = await customerAPI.redeemPoints(selected.id, { points: parseInt(redeemPoints) });
      toast.success(res.data.message);
      setShowRedeem(false);
      setRedeemPoints('');
      fetchCustomers();
      fetchDetail(selected);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to redeem.');
    }
  };

  const getLoyaltyBadge = (points) => {
    if (points >= 500) return { label: 'Gold', color: '#BA7517', bg: '#FAEEDA' };
    if (points >= 200) return { label: 'Silver', color: '#555', bg: '#f0f0f0' };
    return { label: 'Bronze', color: '#993C1D', bg: '#FAECE7' };
  };

  return (
    <div>
      <div className="page-header">
        <h1>Customers</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 380px' : '1fr', gap: 16 }}>
        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <div style={{ position: 'relative' }}>
              <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: '#888' }} />
              <input placeholder="Search by name or phone..." value={search}
                onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 36 }} />
            </div>
          </div>

          <div className="card">
            {loading ? <div className="loading">Loading...</div> :
              customers.length === 0 ? (
                <div className="empty-state">
                  <p>No customers yet. They appear automatically when you create bills.</p>
                </div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Phone</th>
                      <th>Total purchases</th>
                      <th>Visits</th>
                      <th>Loyalty points</th>
                      <th>Tier</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.map(c => {
                      const badge = getLoyaltyBadge(c.loyalty_points);
                      return (
                        <tr key={c.id} onClick={() => fetchDetail(c)}
                          style={{ cursor: 'pointer' }}>
                          <td style={{ fontWeight: 500 }}>{c.name}</td>
                          <td style={{ fontSize: 13, color: '#888' }}>{c.phone || '—'}</td>
                          <td style={{ color: '#1D9E75', fontWeight: 500 }}>₹{parseFloat(c.total_purchases).toLocaleString('en-IN')}</td>
                          <td>{c.visit_count}</td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Star size={13} color="#BA7517" fill="#BA7517" />
                              <span style={{ fontWeight: 500 }}>{c.loyalty_points}</span>
                            </div>
                          </td>
                          <td>
                            <span className="tag" style={{ background: badge.bg, color: badge.color }}>
                              {badge.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
          </div>
        </div>

        {selected && detail && (
          <div>
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                <h3 style={{ fontSize: 16, fontWeight: 500 }}>{selected.name}</h3>
                <button onClick={() => { setSelected(null); setDetail(null); }}
                  style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                  <X size={18} color="#888" />
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
                <div style={{ background: '#f9f9f9', borderRadius: 10, padding: 12 }}>
                  <div style={{ fontSize: 11, color: '#888' }}>Total purchases</div>
                  <div style={{ fontSize: 18, fontWeight: 500, color: '#1D9E75' }}>₹{parseFloat(selected.total_purchases).toLocaleString('en-IN')}</div>
                </div>
                <div style={{ background: '#f9f9f9', borderRadius: 10, padding: 12 }}>
                  <div style={{ fontSize: 11, color: '#888' }}>Loyalty points</div>
                  <div style={{ fontSize: 18, fontWeight: 500, color: '#BA7517', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Star size={16} fill="#BA7517" color="#BA7517" /> {selected.loyalty_points}
                  </div>
                </div>
              </div>

              <button className="btn btn-primary" style={{ width: '100%', marginBottom: 16 }}
                onClick={() => setShowRedeem(true)}>
                Redeem loyalty points
              </button>

              {showRedeem && (
                <form onSubmit={handleRedeem} style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input type="number" placeholder="Points to redeem"
                      value={redeemPoints} onChange={e => setRedeemPoints(e.target.value)}
                      max={selected.loyalty_points} required />
                    <button type="submit" className="btn btn-primary">Redeem</button>
                    <button type="button" className="btn btn-outline" onClick={() => setShowRedeem(false)}>Cancel</button>
                  </div>
                  <p style={{ fontSize: 12, color: '#888', marginTop: 6 }}>
                    1 point = ₹1 discount. Max: {selected.loyalty_points} points
                  </p>
                </form>
              )}

              {detail.pending_udhar?.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <h4 style={{ fontSize: 13, fontWeight: 500, marginBottom: 8, color: '#E24B4A' }}>Pending udhar</h4>
                  {detail.pending_udhar.map(u => (
                    <div key={u.id} style={{ background: '#FCEBEB', borderRadius: 8, padding: '8px 12px', marginBottom: 6 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 13 }}>₹{parseFloat(u.amount - u.paid_amount).toLocaleString('en-IN')} pending</span>
                        <span style={{ fontSize: 12, color: '#E24B4A' }}>
                          {u.due_date ? new Date(u.due_date).toLocaleDateString('en-IN') : '—'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <h4 style={{ fontSize: 13, fontWeight: 500, marginBottom: 8 }}>Recent bills</h4>
              {detail.recent_bills?.length === 0 ? (
                <p style={{ fontSize: 13, color: '#888' }}>No bills yet.</p>
              ) : (
                detail.recent_bills?.map(b => (
                  <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
                    <span style={{ fontSize: 13 }}>Bill #{b.id}</span>
                    <span style={{ fontSize: 13, fontWeight: 500, color: '#1D9E75' }}>₹{parseFloat(b.total_amount).toLocaleString('en-IN')}</span>
                    <span style={{ fontSize: 12, color: '#888' }}>{new Date(b.created_at).toLocaleDateString('en-IN')}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}