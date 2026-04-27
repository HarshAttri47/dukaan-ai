import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';
import { Store } from 'lucide-react';

export default function Register() {
  const [form, setForm] = useState({
    shop_name: '', owner_name: '', email: '',
    password: '', phone: '', address: '', gst_number: ''
  });
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authAPI.register(form);
      login(res.data.token, res.data.shop);
      toast.success('Shop registered successfully!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const update = (field, value) => setForm({ ...form, [field]: value });

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #0F6E56 0%, #1D9E75 100%)',
      padding: '1rem'
    }}>
      <div style={{
        background: 'white',
        borderRadius: 16,
        padding: '2.5rem',
        width: '100%',
        maxWidth: 480
      }}>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div style={{
            width: 56, height: 56, background: '#E1F5EE',
            borderRadius: 16, display: 'flex', alignItems: 'center',
            justifyContent: 'center', margin: '0 auto 12px'
          }}>
            <Store size={28} color="#1D9E75" />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 600 }}>Register your shop</h1>
          <p style={{ color: '#888', fontSize: 14, marginTop: 4 }}>Start managing with AI</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label>Shop name *</label>
              <input placeholder="Sharma Kirana" value={form.shop_name}
                onChange={e => update('shop_name', e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Owner name *</label>
              <input placeholder="Harsh Attri" value={form.owner_name}
                onChange={e => update('owner_name', e.target.value)} required />
            </div>
          </div>
          <div className="form-group">
            <label>Email *</label>
            <input type="email" placeholder="harsh@gmail.com" value={form.email}
              onChange={e => update('email', e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Password *</label>
            <input type="password" placeholder="Min 6 characters" value={form.password}
              onChange={e => update('password', e.target.value)} required />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label>Phone</label>
              <input placeholder="9876543210" value={form.phone}
                onChange={e => update('phone', e.target.value)} />
            </div>
            <div className="form-group">
              <label>GST number</label>
              <input placeholder="06ABCDE1234F1Z5" value={form.gst_number}
                onChange={e => update('gst_number', e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label>Address</label>
            <input placeholder="Yamuna Nagar, Haryana" value={form.address}
              onChange={e => update('address', e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary"
            style={{ width: '100%', padding: 12, fontSize: 15, marginTop: 8 }}
            disabled={loading}>
            {loading ? 'Registering...' : 'Register shop'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: 14, color: '#888' }}>
          Already registered?{' '}
          <Link to="/login" style={{ color: '#1D9E75', fontWeight: 500 }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}