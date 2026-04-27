import React, { useState, useEffect } from 'react';
import { productAPI, billAPI, whatsappAPI } from '../services/api';
import toast from 'react-hot-toast';
import { Plus, Trash2, Receipt, Send } from 'lucide-react';

export default function Billing() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [cartItems, setCartItems] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMode, setPaymentMode] = useState('cash');
  const [loading, setLoading] = useState(false);
  const [lastBill, setLastBill] = useState(null);
  const [recentBills, setRecentBills] = useState([]);

  useEffect(() => { fetchProducts(); fetchRecentBills(); }, []);
  useEffect(() => {
    const timer = setTimeout(() => fetchProducts(), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchProducts = async () => {
    try {
      const res = await productAPI.getAll({ search });
      setProducts(res.data.products);
    } catch {}
  };

  const fetchRecentBills = async () => {
    try {
      const res = await billAPI.getAll();
      setRecentBills(res.data.bills.slice(0, 5));
    } catch {}
  };

  const addToCart = (product) => {
    const existing = cartItems.find(i => i.product_id === product.id);
    if (existing) {
      if (existing.quantity >= product.stock_quantity) {
        toast.error(`Only ${product.stock_quantity} in stock.`);
        return;
      }
      setCartItems(cartItems.map(i =>
        i.product_id === product.id
          ? { ...i, quantity: i.quantity + 1, subtotal: (i.quantity + 1) * i.price }
          : i
      ));
    } else {
      if (product.stock_quantity === 0) {
        toast.error('Out of stock!');
        return;
      }
      setCartItems([...cartItems, {
        product_id: product.id,
        product_name: product.name,
        quantity: 1,
        price: parseFloat(product.price),
        subtotal: parseFloat(product.price)
      }]);
    }
  };

  const removeFromCart = (product_id) => {
    setCartItems(cartItems.filter(i => i.product_id !== product_id));
  };

  const updateQuantity = (product_id, qty) => {
    if (qty <= 0) { removeFromCart(product_id); return; }
    setCartItems(cartItems.map(i =>
      i.product_id === product_id
        ? { ...i, quantity: qty, subtotal: qty * i.price }
        : i
    ));
  };

  const subtotal = cartItems.reduce((sum, i) => sum + i.subtotal, 0);
  const gst = parseFloat((subtotal * 0.05).toFixed(2));
  const total = parseFloat((subtotal + gst).toFixed(2));

  const handleCreateBill = async () => {
    if (cartItems.length === 0) { toast.error('Add at least one item.'); return; }
    setLoading(true);
    try {
      const res = await billAPI.create({
        customer_name: customerName || 'Walk-in Customer',
        customer_phone: customerPhone || null,
        items: cartItems.map(i => ({ product_id: i.product_id, quantity: i.quantity })),
        payment_mode: paymentMode
      });
      setLastBill(res.data.bill);
      toast.success('Bill created successfully!');
      setCartItems([]);
      setCustomerName('');
      setCustomerPhone('');
      setPaymentMode('cash');
      fetchProducts();
      fetchRecentBills();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create bill.');
    } finally {
      setLoading(false);
    }
  };

  const sendBillWhatsApp = async () => {
    if (!lastBill) return;
    if (!customerPhone) { toast.error('No phone number for WhatsApp.'); return; }
    try {
      await whatsappAPI.sendBill({ bill_id: lastBill.bill_id, phone: customerPhone });
      toast.success('Bill sent on WhatsApp!');
    } catch {
      toast.error('Failed to send WhatsApp.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>New bill</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 16 }}>
        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <input placeholder="Search products to add..."
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          <div className="card">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
              {products.map(p => (
                <button key={p.id} onClick={() => addToCart(p)}
                  style={{
                    background: p.stock_quantity === 0 ? '#f9f9f9' : 'white',
                    border: '1px solid #e0e0e0', borderRadius: 10,
                    padding: '12px', cursor: p.stock_quantity === 0 ? 'not-allowed' : 'pointer',
                    textAlign: 'left', transition: 'all 0.15s'
                  }}
                  disabled={p.stock_quantity === 0}>
                  <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 4 }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: '#1D9E75', fontWeight: 500 }}>₹{parseFloat(p.price).toLocaleString('en-IN')}</div>
                  <div style={{ fontSize: 11, color: p.stock_quantity <= 5 ? '#BA7517' : '#888', marginTop: 2 }}>
                    {p.stock_quantity === 0 ? 'Out of stock' : `${p.stock_quantity} in stock`}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {recentBills.length > 0 && (
            <div className="card" style={{ marginTop: 16 }}>
              <h3 style={{ fontSize: 15, fontWeight: 500, marginBottom: 12 }}>Recent bills</h3>
              <table>
                <thead>
                  <tr>
                    <th>Bill #</th>
                    <th>Customer</th>
                    <th>Amount</th>
                    <th>Mode</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentBills.map(b => (
                    <tr key={b.id}>
                      <td style={{ fontSize: 13 }}>#{b.id}</td>
                      <td style={{ fontSize: 13 }}>{b.customer_name}</td>
                      <td style={{ fontSize: 13, fontWeight: 500 }}>₹{parseFloat(b.total_amount).toLocaleString('en-IN')}</td>
                      <td><span className={`tag ${b.payment_mode === 'cash' ? 'tag-green' : b.payment_mode === 'upi' ? 'tag-blue' : 'tag-amber'}`}>{b.payment_mode}</span></td>
                      <td style={{ fontSize: 12, color: '#888' }}>{new Date(b.created_at).toLocaleDateString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: 15, fontWeight: 500, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Receipt size={16} /> Current bill
            </h3>

            <div className="form-group">
              <label>Customer name</label>
              <input placeholder="Walk-in Customer" value={customerName}
                onChange={e => setCustomerName(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Phone (for WhatsApp)</label>
              <input placeholder="9876543210" value={customerPhone}
                onChange={e => setCustomerPhone(e.target.value)} />
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 13, fontWeight: 500, marginBottom: 8, display: 'block' }}>Payment mode</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {['cash', 'upi', 'udhar'].map(mode => (
                  <button key={mode} onClick={() => setPaymentMode(mode)}
                    style={{
                      flex: 1, padding: '8px', borderRadius: 8, border: '1px solid',
                      borderColor: paymentMode === mode ? '#1D9E75' : '#e0e0e0',
                      background: paymentMode === mode ? '#E1F5EE' : 'white',
                      color: paymentMode === mode ? '#0F6E56' : '#555',
                      fontWeight: paymentMode === mode ? 500 : 400,
                      fontSize: 13, cursor: 'pointer', textTransform: 'capitalize'
                    }}>
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {cartItems.length === 0 ? (
              <div className="empty-state" style={{ padding: '1.5rem' }}>
                <Plus size={24} color="#ccc" />
                <p>Click products to add them</p>
              </div>
            ) : (
              <>
                {cartItems.map(item => (
                  <div key={item.product_id} style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: '8px 0', borderBottom: '1px solid #f0f0f0'
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{item.product_name}</div>
                      <div style={{ fontSize: 12, color: '#888' }}>₹{item.price} each</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <button onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                        style={{ width: 26, height: 26, borderRadius: 6, border: '1px solid #e0e0e0', background: 'white', cursor: 'pointer', fontSize: 16 }}>−</button>
                      <span style={{ fontSize: 14, fontWeight: 500, minWidth: 20, textAlign: 'center' }}>{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                        style={{ width: 26, height: 26, borderRadius: 6, border: '1px solid #e0e0e0', background: 'white', cursor: 'pointer', fontSize: 16 }}>+</button>
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 500, minWidth: 60, textAlign: 'right' }}>₹{item.subtotal.toFixed(2)}</div>
                    <button onClick={() => removeFromCart(item.product_id)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                      <Trash2 size={14} color="#E24B4A" />
                    </button>
                  </div>
                ))}

                <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #e0e0e0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                    <span style={{ color: '#888' }}>Subtotal</span>
                    <span>₹{subtotal.toFixed(2)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8 }}>
                    <span style={{ color: '#888' }}>GST (5%)</span>
                    <span>₹{gst.toFixed(2)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 500 }}>
                    <span>Total</span>
                    <span style={{ color: '#1D9E75' }}>₹{total.toFixed(2)}</span>
                  </div>
                </div>

                <button className="btn btn-primary" style={{ width: '100%', marginTop: 16, padding: 12 }}
                  onClick={handleCreateBill} disabled={loading}>
                  {loading ? 'Creating bill...' : `Generate bill — ₹${total.toFixed(2)}`}
                </button>
              </>
            )}
          </div>

          {lastBill && (
            <div className="card" style={{ background: '#E1F5EE', border: '1px solid #9FE1CB' }}>
              <div style={{ fontSize: 14, fontWeight: 500, color: '#0F6E56', marginBottom: 8 }}>
                ✓ Bill #{lastBill.bill_id} created!
              </div>
              <div style={{ fontSize: 13, color: '#0F6E56', marginBottom: 12 }}>
                {lastBill.customer_name} — ₹{parseFloat(lastBill.total_amount).toFixed(2)} — {lastBill.payment_mode}
              </div>
              <button onClick={sendBillWhatsApp}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8, width: '100%',
                  padding: '10px', borderRadius: 8, border: 'none',
                  background: '#25D366', color: 'white', cursor: 'pointer',
                  fontSize: 13, fontWeight: 500, justifyContent: 'center'
                }}>
                <Send size={14} /> Send on WhatsApp
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}