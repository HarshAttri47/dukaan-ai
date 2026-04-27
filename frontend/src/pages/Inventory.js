import React, { useState, useEffect } from 'react';
import { productAPI } from '../services/api';
import toast from 'react-hot-toast';
import { Plus, Search, Edit2, Trash2, X, AlertTriangle } from 'lucide-react';

const emptyForm = { name: '', category: '', price: '', stock_quantity: '', expiry_date: '' };

export default function Inventory() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [categories, setCategories] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchProducts(); fetchCategories(); }, []);
  useEffect(() => { fetchProducts(); }, [search, category]);

  const fetchProducts = async () => {
    try {
      const res = await productAPI.getAll({ search, category });
      setProducts(res.data.products);
      setLowStockCount(res.data.low_stock_count);
    } catch { toast.error('Failed to load products.'); }
    finally { setLoading(false); }
  };

  const fetchCategories = async () => {
    try {
      const res = await productAPI.getCategories();
      setCategories(res.data);
    } catch {}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editId) {
        await productAPI.update(editId, form);
        toast.success('Product updated!');
      } else {
        await productAPI.add(form);
        toast.success('Product added!');
      }
      setShowModal(false);
      setForm(emptyForm);
      setEditId(null);
      fetchProducts();
      fetchCategories();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save product.');
    } finally { setSaving(false); }
  };

  const handleEdit = (product) => {
    setForm({
      name: product.name,
      category: product.category || '',
      price: product.price,
      stock_quantity: product.stock_quantity,
      expiry_date: product.expiry_date ? product.expiry_date.split('T')[0] : ''
    });
    setEditId(product.id);
    setShowModal(true);
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}"?`)) return;
    try {
      await productAPI.delete(id);
      toast.success('Product deleted!');
      fetchProducts();
    } catch { toast.error('Failed to delete.'); }
  };

  const getStockTag = (qty) => {
    if (qty === 0) return <span className="tag tag-red">Out of stock</span>;
    if (qty <= 5) return <span className="tag tag-amber">{qty} left</span>;
    return <span className="tag tag-green">{qty} in stock</span>;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Inventory</h1>
          {lowStockCount > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4, color: '#BA7517', fontSize: 13 }}>
              <AlertTriangle size={14} /> {lowStockCount} products low on stock
            </div>
          )}
        </div>
        <button className="btn btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: 8 }}
          onClick={() => { setForm(emptyForm); setEditId(null); setShowModal(true); }}>
          <Plus size={16} /> Add product
        </button>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 200, position: 'relative' }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: '#888' }} />
            <input placeholder="Search products..." value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ paddingLeft: 36 }} />
          </div>
          <select value={category} onChange={e => setCategory(e.target.value)} style={{ width: 160 }}>
            <option value="">All categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div className="card">
        {loading ? <div className="loading">Loading products...</div> :
          products.length === 0 ? (
            <div className="empty-state">
              <Plus size={32} color="#ccc" />
              <p>No products found. Add your first product!</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Expiry</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map(p => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 500 }}>{p.name}</td>
                    <td>
                      <span className="tag" style={{ background: '#f5f5f5', color: '#555' }}>
                        {p.category || '—'}
                      </span>
                    </td>
                    <td>₹{parseFloat(p.price).toLocaleString('en-IN')}</td>
                    <td>{getStockTag(p.stock_quantity)}</td>
                    <td style={{ fontSize: 13, color: '#888' }}>
                      {p.expiry_date ? new Date(p.expiry_date).toLocaleDateString('en-IN') : '—'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button onClick={() => handleEdit(p)}
                          style={{ background: '#E6F1FB', border: 'none', borderRadius: 8, padding: '6px 10px', cursor: 'pointer' }}>
                          <Edit2 size={14} color="#185FA5" />
                        </button>
                        <button onClick={() => handleDelete(p.id, p.name)}
                          style={{ background: '#FCEBEB', border: 'none', borderRadius: 8, padding: '6px 10px', cursor: 'pointer' }}>
                          <Trash2 size={14} color="#E24B4A" />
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
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div style={{ background: 'white', borderRadius: 16, padding: '2rem', width: '100%', maxWidth: 480, margin: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: 18, fontWeight: 500 }}>{editId ? 'Edit product' : 'Add product'}</h2>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={20} color="#888" />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Product name *</label>
                <input placeholder="Amul Milk 500ml" value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label>Category</label>
                  <input placeholder="Dairy" value={form.category}
                    onChange={e => setForm({ ...form, category: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Price (₹) *</label>
                  <input type="number" placeholder="26" value={form.price}
                    onChange={e => setForm({ ...form, price: e.target.value })} required />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label>Stock quantity</label>
                  <input type="number" placeholder="24" value={form.stock_quantity}
                    onChange={e => setForm({ ...form, stock_quantity: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Expiry date</label>
                  <input type="date" value={form.expiry_date}
                    onChange={e => setForm({ ...form, expiry_date: e.target.value })} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }}
                  onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={saving}>
                  {saving ? 'Saving...' : editId ? 'Update' : 'Add product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}