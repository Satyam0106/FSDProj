import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { api } from '../services/api';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const [unreadCount, setUnreadCount] = useState(0);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    if (user) {
      api.notifications
        .list()
        .then((res) => {
          setUnreadCount(res.unreadCount);
          setNotifications(res.notifications);
        })
        .catch(() => {});
    }
  }, [user, location.pathname]);

  const handleMarkAllRead = async () => {
    try {
      await api.notifications.markAllAsRead();
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, status: 'READ' })));
    } catch {}
  };

  return (
    <header className="sticky top-0 z-40 bg-surface-container-lowest/95 backdrop-blur-md border-b border-outline-variant/30 shadow-sm">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 h-16 flex items-center justify-between">
        {/* Brand & Main Navigation */}
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2">
            <span className="text-2xl font-bold tracking-tight text-primary font-headline">Threadly</span>
            <span className="text-[10px] font-code font-bold uppercase tracking-wider px-2 py-0.5 bg-secondary-fixed text-on-secondary-fixed-variant rounded-full">
              x PayFlow
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-on-surface-variant">
            <Link
              to="/"
              className={`hover:text-primary transition-colors ${
                location.pathname === '/' ? 'text-primary font-semibold' : ''
              }`}
            >
              Catalog
            </Link>
            <Link
              to="/orders"
              className={`hover:text-primary transition-colors ${
                location.pathname === '/orders' ? 'text-primary font-semibold' : ''
              }`}
            >
              My Orders
            </Link>
            <Link
              to="/ledger"
              className={`hover:text-primary transition-colors ${
                location.pathname === '/ledger' ? 'text-primary font-semibold' : ''
              }`}
            >
              Ledger
            </Link>
          </nav>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Notifications Dropdown */}
          {user && (
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="w-10 h-10 rounded-lg flex items-center justify-center text-primary hover:bg-surface-container transition-colors relative"
                aria-label="Notifications"
              >
                <span className="material-symbols-outlined text-[22px]">notifications</span>
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-secondary text-on-secondary rounded-full flex items-center justify-center font-code text-[10px] font-bold">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-surface-container-lowest rounded-xl shadow-xl border border-outline-variant/40 p-4 z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-outline-variant/30">
                    <span className="font-semibold text-sm">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllRead}
                        className="text-xs text-secondary hover:underline"
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>
                  <div className="mt-3 space-y-2 max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-outline text-center py-4">No notifications yet</p>
                    ) : (
                      notifications.slice(0, 5).map((n) => (
                        <div
                          key={n.id}
                          className={`p-2.5 rounded-lg text-xs ${
                            n.status === 'UNREAD'
                              ? 'bg-surface-container-low border border-secondary/20 font-medium'
                              : 'bg-surface/50 text-on-surface-variant'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 mb-1">
                            <span
                              className={`w-2 h-2 rounded-full ${
                                n.type === 'PAYMENT_SUCCESS'
                                  ? 'bg-emerald-500'
                                  : n.type === 'PAYMENT_FAILED'
                                  ? 'bg-error'
                                  : 'bg-secondary'
                              }`}
                            />
                            <span className="font-code text-[10px] uppercase text-outline">
                              {n.type}
                            </span>
                          </div>
                          <p className="text-on-surface">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Cart Icon */}
          <Link
            to="/cart"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-primary hover:bg-surface-container transition-colors relative"
            aria-label="Shopping Bag"
          >
            <span className="material-symbols-outlined text-[22px]">shopping_bag</span>
            {totalItems > 0 && (
              <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-error text-on-error rounded-full flex items-center justify-center font-code text-[10px] font-bold">
                {totalItems}
              </span>
            )}
          </Link>

          {/* User Account / Profile */}
          {user ? (
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 p-1.5 pr-3 rounded-lg hover:bg-surface-container transition-colors text-sm font-medium"
              >
                <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-semibold text-xs">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <span className="hidden sm:inline text-on-surface font-medium truncate max-w-[120px]">
                  {user.name}
                </span>
                <span className="material-symbols-outlined text-sm text-outline">expand_more</span>
              </button>

              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-surface-container-lowest rounded-xl shadow-xl border border-outline-variant/40 py-2 z-50">
                  <div className="px-4 py-2 border-b border-outline-variant/30">
                    <p className="text-xs text-outline">Signed in as</p>
                    <p className="text-sm font-semibold truncate text-on-surface">{user.email}</p>
                  </div>
                  <Link
                    to="/orders"
                    onClick={() => setShowUserMenu(false)}
                    className="block px-4 py-2 text-sm text-on-surface hover:bg-surface-container transition-colors"
                  >
                    My Orders
                  </Link>
                  <button
                    onClick={() => {
                      logout();
                      setShowUserMenu(false);
                      navigate('/login');
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-error hover:bg-error-container/30 transition-colors"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="px-4 py-2 bg-primary text-on-primary text-xs sm:text-sm font-semibold rounded-lg hover:bg-primary/90 transition-colors"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};
