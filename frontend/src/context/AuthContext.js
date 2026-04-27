import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [shop, setShop] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const savedToken = localStorage.getItem('token');
      const savedShop = localStorage.getItem('shop');
      if (savedToken && savedShop) {
        setToken(savedToken);
        setShop(JSON.parse(savedShop));
      }
    } catch (err) {
      console.error('Auth restore error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const login = (tokenData, shopData) => {
    console.log('login called with:', tokenData, shopData);
    localStorage.setItem('token', tokenData);
    localStorage.setItem('shop', JSON.stringify(shopData));
    setToken(tokenData);
    setShop(shopData);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('shop');
    setToken(null);
    setShop(null);
  };

  const value = {
    shop,
    token,
    login,
    logout,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};