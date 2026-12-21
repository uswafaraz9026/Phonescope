import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Search, X } from 'lucide-react';
import { useApp } from '../context/AuthContext';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/mobiles', label: 'Mobiles' },
  { to: '/brands', label: 'Brands' },
  { to: '/compare', label: 'Compare' },
  { to: '/prices', label: 'Prices' },
  { to: '/upcoming-mobiles', label: 'Upcoming' },
  { to: '/news', label: 'News' },
  { to: '/reviews', label: 'Reviews' },
];

export function Header() {
  const { setSearchOpen, profile, compareSlugs } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#071e46] bg-[#082454] text-white shadow-sm">
      <div className="mx-auto flex h-12 max-w-[1160px] items-center justify-between gap-4 px-3 sm:px-5">
        {/* Brand Wordmark */}
        <Link
          to="/"
          className="font-display text-base font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          PHONESCOPE<span className="text-sky-300 font-medium">.pk</span>
        </Link>

        {/* Slim Desktop Directory Nav */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-4 lg:gap-5">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `text-[12.5px] font-medium whitespace-nowrap shrink-0 py-1 transition-colors ${
                  isActive
                    ? 'text-amber-300 underline decoration-amber-300 underline-offset-4'
                    : 'text-white/90 hover:text-white'
                }`
              }
            >
              {item.label}
              {item.to === '/compare' && compareSlugs.length > 0 ? (
                <span className="ml-1 font-mono text-[11px] text-amber-300 tabular-nums">
                  ({compareSlugs.length})
                </span>
              ) : null}
            </NavLink>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search smartphones"
            className="inline-flex h-8 items-center gap-1.5 rounded bg-white/15 px-2.5 text-xs font-medium text-white transition-colors hover:bg-white/25 whitespace-nowrap cursor-pointer"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Search</span>
          </button>

          <Link
            to="/account"
            className="hidden sm:inline-flex h-8 items-center rounded bg-[#c8102e] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#a50d26] whitespace-nowrap"
          >
            {profile ? 'Account' : 'Sign In'}
          </Link>

          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={drawerOpen}
            className="inline-flex h-8 w-8 items-center justify-center rounded text-white hover:bg-white/15 md:hidden cursor-pointer"
          >
            {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {drawerOpen && (
        <div className="border-t border-white/15 bg-[#0b3172] md:hidden">
          <nav aria-label="Mobile navigation" className="grid grid-cols-2 gap-1 px-3 py-3">
            {[
              ...NAV_LINKS,
              { to: '/account', label: profile ? 'My Account' : 'Sign In' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setDrawerOpen(false)}
                className="flex h-10 items-center justify-between rounded px-3 text-sm font-medium text-white hover:bg-white/10"
              >
                <span>{item.label}</span>
                {item.to === '/compare' && compareSlugs.length > 0 && (
                  <span className="font-mono text-xs text-amber-300 tabular-nums">
                    ({compareSlugs.length})
                  </span>
                )}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
