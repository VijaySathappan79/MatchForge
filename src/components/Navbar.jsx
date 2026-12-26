import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, Search, Sun, Moon, Feather, Wifi, WifiOff, Loader2 } from 'lucide-react';

export default function Navbar({
  onMenuClick,
  darkMode,
  onToggleDark,
  searchQuery,
  onSearchChange,
  apiStatus,
}) {
  const navigate = useNavigate();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate('/history');
    }
  };

  return (
    <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-dashed border-paper-line bg-paper-bg/90 px-4 backdrop-blur-md dark:border-paper-darkLine dark:bg-paper-darkBg/90 sm:px-6">
      {/* Left: Mobile menu + Brand */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="btn-secondary h-9 w-9 p-0 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <Link to="/" className="flex items-center gap-2.5 lg:hidden">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-terracotta text-white shadow-paper-sm">
            <Feather className="h-4 w-4" />
          </div>
          <span className="font-serif text-lg font-bold tracking-tight text-ink dark:text-ink-dark">
            Match<span className="text-terracotta">Forge</span>
          </span>
        </Link>
      </div>

      {/* Center: Debossed Search Well */}
      <form onSubmit={handleSearchSubmit} className="hidden max-w-md flex-1 md:block">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Search index cards, OCR notes, matches..."
            className="paper-input py-2 pl-10 pr-4 text-xs"
          />
        </div>
      </form>

      {/* Right: Stationery Status Pill + Theme Toggle */}
      <div className="flex items-center gap-2 sm:gap-3">
        <Link
          to="/settings"
          title={
            apiStatus?.state === 'online'
              ? `ATSEval API ready (${apiStatus.latencyMs}ms)`
              : apiStatus?.state === 'checking'
                ? 'Checking API status...'
                : 'Offline — Local OCR & Matcher active'
          }
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition active:translate-y-[1px] ${
            apiStatus?.state === 'online'
              ? 'border-sage-border bg-sage-soft text-[#3F5748] shadow-paper-sm dark:border-[#3E5245] dark:bg-[#232F27] dark:text-[#A4C5AF]'
              : apiStatus?.state === 'checking'
                ? 'border-paper-line bg-paper-card text-ink-muted dark:border-paper-darkLine dark:bg-paper-darkCard dark:text-ink-darkMuted'
                : 'border-highlighter-border bg-highlighter-soft text-highlighter-ink shadow-paper-sm dark:border-[#6A5A23] dark:bg-[#332C17] dark:text-highlighter'
          }`}
        >
          {apiStatus?.state === 'online' ? (
            <Wifi className="h-3.5 w-3.5" />
          ) : apiStatus?.state === 'checking' ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <WifiOff className="h-3.5 w-3.5" />
          )}
          <span className="hidden sm:inline">
            {apiStatus?.state === 'online'
              ? `API Online${apiStatus.latencyMs ? ` · ${apiStatus.latencyMs}ms` : ''}`
              : apiStatus?.state === 'checking'
                ? 'Checking API'
                : 'Local Studio'}
          </span>
        </Link>

        <button
          type="button"
          onClick={onToggleDark}
          className="btn-secondary h-9 w-9 p-0"
          aria-label={darkMode ? 'Switch to light paper theme' : 'Switch to dark kraft theme'}
          title={darkMode ? 'Light Cotton Paper' : 'Dark Kraft Paper'}
        >
          {darkMode ? <Sun className="h-4 w-4 text-highlighter" /> : <Moon className="h-4 w-4 text-ink-muted" />}
        </button>
      </div>
    </header>
  );
}
