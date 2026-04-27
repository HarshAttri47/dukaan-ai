import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Store } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();
      console.log('Response data:', data);

      if (!response.ok) {
        toast.error(data.error || 'Login failed.');
        return;
      }

      login(data.token, data.shop);
      toast.success(`Welcome back, ${data.shop.owner_name}!`);
      navigate('/dashboard');

    } catch (err) {
      console.error('Fetch error:', err);
      toast.error('Cannot connect to server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #0F6E56 0%, #1D9E75 100%)'
    }}>
      <div style={{
        background: 'white',
        borderRadius: 16,
        padding: '2.5rem',
        width: '100%',
        maxWidth: 420,
        margin: '1rem'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            width: 56, height: 56, background: '#E1F5EE',
            borderRadius: 16, display: 'flex', alignItems: 'center',
            justifyContent: 'center', margin: '0 auto 12px'
          }}>
            <Store size={28} color="#1D9E75" />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 600, color: '#1a1a1a' }}>Dukaan-AI</h1>
          <p style={{ color: '#888', fontSize: 14, marginTop: 4 }}>Sign in to your shop</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              placeholder="harsh@gmail.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '12px', fontSize: 15, marginTop: 8 }}
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: 14, color: '#888' }}>
          New shop?{' '}
          <Link to="/register" style={{ color: '#1D9E75', fontWeight: 500 }}>
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
}