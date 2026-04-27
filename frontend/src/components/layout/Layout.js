import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard, Package, Receipt, BookOpen,
  BarChart2, Users, Mic, LogOut, Menu, X, Store, FileImage
} from 'lucide-react';

const navItems = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/inventory', icon: Package, label: 'Inventory' },
  { path: '/billing', icon: Receipt, label: 'Billing' },
  { path: '/udhar', icon: BookOpen, label: 'Udhar' },
  { path: '/reports', icon: BarChart2, label: 'Reports' },
  { path: '/customers', icon: Users, label: 'Customers' },
  { path: '/magic-mic', icon: Mic, label: 'Magic Mic' },
  { path: '/poster', icon: FileImage, label: 'Poster' },
];

export default function Layout() {
  const { shop, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <aside style={{
        width: sidebarOpen ? '220px' : '60px',
        background: '#0F6E56',
        display: 'flex',
        flexDirection: 'column',
        transition: 'width 0.2s',
        flexShrink: 0,
        position: 'sticky',
        top: 0,
        height: '100vh'
      }}>
        <div style={{
          padding: '16px 12px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          borderBottom: '1px solid rgba(255,255,255,0.1)'
        }}>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{ background: 'none', border: 'none', color: 'white', padding: 4 }}
          >
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
          {sidebarOpen && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Store size={20} color="white" />
              <span style={{ color: 'white', fontWeight: 500, fontSize: 15 }}>Dukaan-AI</span>
            </div>
          )}
        </div>

        {sidebarOpen && shop && (
          <div style={{
            padding: '12px 16px',
            borderBottom: '1px solid rgba(255,255,255,0.1)'
          }}>
            <div style={{ color: 'white', fontSize: 13, fontWeight: 500 }}>{shop.shop_name}</div>
            <div style={{ color: '#9FE1CB', fontSize: 11, marginTop: 2 }}>{shop.owner_name}</div>
          </div>
        )}

        <nav style={{ flex: 1, padding: '8px 0', overflowY: 'auto' }}>
          {navItems.map(({ path, icon: Icon, label }) => (
            <NavLink
              key={path}
              to={path}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '10px 16px',
                color: isActive ? 'white' : '#9FE1CB',
                textDecoration: 'none',
                background: isActive ? 'rgba(255,255,255,0.15)' : 'transparent',
                borderLeft: isActive ? '3px solid white' : '3px solid transparent',
                fontSize: 14,
                transition: 'all 0.15s'
              })}
            >
              <Icon size={18} />
              {sidebarOpen && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>

        <button
          onClick={handleLogout}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '12px 16px',
            background: 'none',
            border: 'none',
            color: '#9FE1CB',
            fontSize: 14,
            borderTop: '1px solid rgba(255,255,255,0.1)',
            width: '100%'
          }}
        >
          <LogOut size={18} />
          {sidebarOpen && <span>Logout</span>}
        </button>
      </aside>

      <main style={{ flex: 1, padding: '1.5rem', overflowY: 'auto' }}>
        <Outlet />
      </main>
    </div>
  );
}