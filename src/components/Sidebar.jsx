import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  ScanText,
  GitCompareArrows,
  History,
  Settings,
  Feather,
  X,
  FileUp,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', shortLabel: 'Desk', icon: LayoutDashboard, end: true },
  { to: '/upload', label: 'Upload & OCR', shortLabel: 'OCR', icon: ScanText },
  { to: '/matches', label: 'Matches', shortLabel: 'Match', icon: GitCompareArrows },
  { to: '/history', label: 'History', shortLabel: 'Archive', icon: History },
  { to: '/settings', label: 'Settings', shortLabel: 'Prefs', icon: Settings },
];

export default function Sidebar({ mobileOpen, onClose }) {
  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-[#22201E]/35 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Collapsible Folder-Tab Index Card Drawer */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-dashed border-paper-line bg-[#F1EEE7] transition-transform duration-200 dark:border-paper-darkLine dark:bg-[#181613] lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0 shadow-paper-lifted' : '-translate-x-full'
        }`}
      >
        {/* Brand Masthead */}
        <div className="flex h-16 items-center justify-between border-b border-dashed border-paper-line px-5 dark:border-paper-darkLine">
          <Link to="/" onClick={onClose} className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-terracotta text-white shadow-paper-sm">
              <Feather className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="font-serif text-lg font-bold leading-none tracking-tight text-ink dark:text-ink-dark">
                Match<span className="text-terracotta">Forge</span>
              </p>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-ink-darkMuted">
                Paper Studio
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-paper-well dark:hover:bg-paper-darkWell lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Folder-Tab Navigation */}
        <div className="px-3 pt-4 pb-1">
          <p className="px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-soft">
            Index Tabs
          </p>
        </div>
        <nav className="flex-1 space-y-2 px-3 py-2">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-all duration-150 active:translate-y-[1px] ${
                  isActive
                    ? 'border-paper-line/90 bg-paper-card text-ink shadow-paper-sm dark:border-paper-darkLine dark:bg-paper-darkCard dark:text-ink-dark'
                    : 'border-transparent bg-transparent text-ink-muted hover:border-paper-line/60 hover:bg-paper-card/60 hover:text-ink dark:text-ink-darkMuted dark:hover:border-paper-darkLine/60 dark:hover:bg-paper-darkCard/50 dark:hover:text-ink-dark'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {/* Folder tab color strip */}
                  <span
                    className={`absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full transition-opacity ${
                      isActive ? 'bg-terracotta opacity-100' : 'opacity-0'
                    }`}
                  />
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-terracotta' : 'text-ink-soft group-hover:text-ink dark:group-hover:text-ink-dark'
                    }`}
                  />
                  <span className={isActive ? 'font-semibold' : ''}>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Stacked Index Note CTA */}
        <div className="border-t border-dashed border-paper-line p-4 dark:border-paper-darkLine">
          <div className="paper-card paper-fold p-4">
            <p className="font-serif text-sm font-semibold text-ink dark:text-ink-dark">
              Fresh Sheet
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-muted dark:text-ink-darkMuted">
              Scan a resume, PDF, or image and compare against any job description.
            </p>
            <Link to="/upload" onClick={onClose} className="btn-primary mt-3 w-full py-2 text-xs">
              <FileUp className="h-3.5 w-3.5" />
              New OCR Scan
            </Link>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Stationery Tab Bar */}
      <nav
        className="no-print fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-dashed border-paper-line bg-paper-card/95 px-2 py-1.5 backdrop-blur-md dark:border-paper-darkLine dark:bg-paper-darkCard/95 lg:hidden"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map(({ to, shortLabel, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px] font-medium transition active:translate-y-[1px] ${
                isActive
                  ? 'text-terracotta'
                  : 'text-ink-muted hover:text-ink dark:text-ink-darkMuted dark:hover:text-ink-dark'
              }`
            }
          >
            <Icon className="h-4.5 w-4.5" />
            <span>{shortLabel}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}
