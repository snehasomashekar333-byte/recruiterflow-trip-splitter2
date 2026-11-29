import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  BarChart3,
  LayoutDashboard,
  MapPin,
  Menu,
  PlusCircle,
  ReceiptText,
  Users,
  Wallet,
  X,
} from 'lucide-react';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  // Close mobile menu when route changes
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Close mobile drawer on Escape key
  useEffect(() => {
    if (!mobileOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen]);

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/expenses', label: 'Expenses', icon: ReceiptText, end: true },
    { to: '/expenses/new', label: 'Add Expense', icon: PlusCircle, end: true },
    { to: '/members', label: 'Members', icon: Users, end: true },
    { to: '/analytics', label: 'Analytics', icon: BarChart3, end: true },
  ];

  return (
    <>
      {/* Mobile / Tablet Top Bar */}
      <header className="mobile-topbar">
        <NavLink to="/" className="navbar-brand" end>
          <span className="brand-icon" aria-hidden="true">
            <Wallet size={18} />
          </span>
          <span className="brand-name">Trip Splitter</span>
        </NavLink>

        <div className="mobile-topbar-actions">
          <button
            type="button"
            className="btn-menu-toggle"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="primary-sidebar"
            onClick={() => {
              setMobileOpen((prev) => !prev);
            }}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {/* Backdrop for mobile drawer */}
      {mobileOpen ? (
        <div
          className="sidebar-backdrop"
          aria-hidden="true"
          onClick={() => {
            setMobileOpen(false);
          }}
        />
      ) : null}

      {/* Responsive Sidebar */}
      <aside
        id="primary-sidebar"
        className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}
      >
        <div className="sidebar-header">
          <NavLink to="/" className="navbar-brand" end>
            <span className="brand-icon" aria-hidden="true">
              <Wallet size={19} />
            </span>
            <span className="brand-text-group">
              <span className="brand-name">Trip Splitter</span>
              <span className="brand-sub">Expense Workspace</span>
            </span>
          </NavLink>
          <button
            type="button"
            className="sidebar-close-btn"
            aria-label="Dismiss navigation drawer"
            onClick={() => {
              setMobileOpen(false);
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-trip-pill">
          <MapPin size={14} aria-hidden="true" />
          <span>Goa Trip</span>
          <span className="trip-pill-badge">Active</span>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`
                }
                onClick={() => {
                  setMobileOpen(false);
                }}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-footer-card">
            <span className="sidebar-footer-title">Local Storage Sync</span>
            <span className="sidebar-footer-note">
              Integer-paise ledger saved automatically in browser.
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
