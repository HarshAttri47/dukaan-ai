import React, { useState, useEffect } from 'react';
import { udharAPI, whatsappAPI } from '../services/api';
import toast from 'react-hot-toast';
import { Plus, Send, X, CheckCircle } from 'lucide-react';

export default function Udhar() {
  const [udharList, setUdharList] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedUdhar, setSelectedUdhar] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [filter, setFilter] = useState('');
  const [form, setForm] = useState({ customer_name: '', customer_phone: '', amount: '', due_date: '', note: '' });

  useEffect(() => { fetchUdhar(); }, [filter]);

  const fetchUdhar = async () => {
    try {
      const res = await udharAPI.getAll(filter ? { status: filter } : {});
      setUdharList(res.data.udhar);
      setSummary(res.data.summary);
    } catch { toast.error('Failed to load udhar.'); }
    finally { setLoading(false); }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await udharAPI.add(form);
      toast.success('Udhar entry added!');
      setShowModal(false);
      setForm({ customer_name: '', customer_phone: '', amount: '', due_date: '', note: '' });
      fetchUdhar();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add.');
    }
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    try {
      const res = await udharAPI.recordPayment(selectedUdhar.id, { paid_amount: parseFloat(payAmount) });
      toast.success(`Payment recorded! Remaining: ₹${res.data.remaining}`);
      setShowPayModal(false);
      setPayAmount('');
      fetchUdhar();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to record payment.');
    }
  };

  const sendReminder = async (udhar) => {
    if (!udhar.customer_phone) { toast.error('No phone number saved.'); return; }
    try {
      await whatsappAPI.sendUdharReminder({ udhar_id: udhar.id });
      toast.success('Reminder sent on WhatsApp!');
    } catch { toast.error('Failed to send reminder.'); }
  };

  const sendBulkReminders = async () => {
    try {
      const res = await whatsappAPI.sendBulkReminders();
      toast.success(res.data.message);
    } catch { toast.error('Failed to send reminders.'); }
  };

  const getStatusTag = (udhar) => {
    const remaining = udhar.amount - udhar.paid_amount;
    const isOverdue = udhar.due_date && new Date(udhar.due_date) < new Date() && udhar.status !== 'paid';
    if (udhar.status === 'paid') return <span className="tag tag-green">Paid</span>;
    if (isOverdue) return <span className="tag tag-red">Overdue</span>;
    if (udhar.status === 'partial') return <span className="tag tag-amber">Partial</span>;
    return <span className="tag tag-amber">Pending</span>;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Udhar khata</h1>
          {summary.total_pending > 0 && (
            <p style={{ color: '#E24B4A', fontSize: 14, marginTop: 4 }}>
              Total pending: ₹{parseFloat(summary.total_pending).toLocaleString('en-IN')}
            </p>
          )}
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: 8 }}
            onClick={sendBulkReminders}>
            <Send size={15} /> Send all reminders
          </button>
          <button className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 8 }}
            onClick={() => setShowModal(true)}>
            <Plus size={15} /> Add udhar
          </button>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="label">Total pending</div>
          <div className="value red">₹{parseFloat(summary.total_pending || 0).toLocaleString('en-IN')}</div>
        </div>
        <div className="stat-card">
          <div className="label">Pending customers</div>
          <div className="value amber">{summary.pending_count || 0}</div>
        </div>
        <div className="stat-card">
          <div className="label">Partial paid</div>
          <div className="value blue">{summary.partial_count || 0}</div>
        </div>
        <div className="stat-card">
          <div className="label">Overdue</div>
          <div className="value red">{summary.overdue_count || 0}</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          {['', 'pending', 'partial', 'paid'].map(s => (
            <button key={s} onClick={() => setFilter(s)}
              style={{
                padding: '6px 16px', borderRadius: 20, border: '1px solid',
                borderColor: filter === s ? '#1D9E75' : '#e0e0e0',
                background: filter === s ? '#E1F5EE' : 'white',
                color: filter === s ? '#0F6E56' : '#555',
                fontSize: 13, cursor: 'pointer', fontWeight: filter === s ? 500 : 400
              }}>
              {s === '' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        {loading ? <div className="loading">Loading...</div> :
          udharList.length === 0 ? (
            <div className="empty-state">
              <CheckCircle size={32} color="#ccc" />
              <p>No udhar entries found!</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th>Total</th>
                  <th>Paid</th>
                  <th>Remaining</th>
                  <th>Due date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {udharList.map(u => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 500 }}>{u.customer_name}</td>
                    <td style={{ fontSize: 13, color: '#888' }}>{u.customer_phone || '—'}</td>
                    <td>₹{parseFloat(u.amount).toLocaleString('en-IN')}</td>
                    <td style={{ color: '#1D9E75' }}>₹{parseFloat(u.paid_amount).toLocaleString('en-IN')}</td>
                    <td style={{ fontWeight: 500, color: '#E24B4A' }}>₹{parseFloat(u.remaining).toLocaleString('en-IN')}</td>
                    <td style={{ fontSize: 13, color: '#888' }}>
                      {u.due_date ? new Date(u.due_date).toLocaleDateString('en-IN') : '—'}
                    </td>
                    <td>{getStatusTag(u)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {u.status !== 'paid' && (
                          <button onClick={() => { setSelectedUdhar(u); setShowPayModal(true); }}
                            style={{ background: '#E1F5EE', border: 'none', borderRadius: 6, padding: '5px 10px', cursor: 'pointer', fontSize: 12, color: '#0F6E56', fontWeight: 500 }}>
                            Record payment
                          </button>
                        )}
                        <button onClick={() => sendReminder(u)}
                          style={{ background: '#E6F1FB', border: 'none', borderRadius: 6, padding: '5px 8px', cursor: 'pointer' }}>
                          <Send size={12} color="#185FA5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
      </div>

      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', borderRadius: 16, padding: '2rem', width: '100%', maxWidth: 440, margin: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: 18, fontWeight: 500 }}>Add udhar entry</h2>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} color="#888" /></button>
            </div>
            <form onSubmit={handleAdd}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label>Customer name *</label>
                  <input placeholder="Rajesh Kumar" value={form.customer_name}
                    onChange={e => setForm({ ...form, customer_name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <input placeholder="9876543210" value={form.customer_phone}
                    onChange={e => setForm({ ...form, customer_phone: e.target.value })} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label>Amount (₹) *</label>
                  <input type="number" placeholder="500" value={form.amount}
                    onChange={e => setForm({ ...form, amount: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>Due date</label>
                  <input type="date" value={form.due_date}
                    onChange={e => setForm({ ...form, due_date: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label>Note</label>
                <input placeholder="Bought atta and rice" value={form.note}
                  onChange={e => setForm({ ...form, note: e.target.value })} />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Add entry</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showPayModal && selectedUdhar && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', borderRadius: 16, padding: '2rem', width: '100%', maxWidth: 380, margin: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: 18, fontWeight: 500 }}>Record payment</h2>
              <button onClick={() => setShowPayModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} color="#888" /></button>
            </div>
            <div style={{ background: '#f9f9f9', borderRadius: 10, padding: '12px', marginBottom: 16 }}>
              <div style={{ fontSize: 14, fontWeight: 500 }}>{selectedUdhar.customer_name}</div>
              <div style={{ fontSize: 13, color: '#E24B4A', marginTop: 4 }}>
                Remaining: ₹{parseFloat(selectedUdhar.amount - selectedUdhar.paid_amount).toLocaleString('en-IN')}
              </div>
            </div>
            <form onSubmit={handlePayment}>
              <div className="form-group">
                <label>Amount received (₹)</label>
                <input type="number" placeholder="Enter amount" value={payAmount}
                  onChange={e => setPayAmount(e.target.value)} required />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowPayModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Record payment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}