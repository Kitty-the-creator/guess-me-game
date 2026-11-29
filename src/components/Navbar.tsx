import { Menu, X } from 'lucide-react';
import { useState } from 'react';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export function Navbar({ currentPath, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  const navItems = [
    { label: 'Home', path: '/' },
    { label: 'Play a Game', path: '/play' },
    { label: 'Recent Games', path: '/#recent-games' },
    { label: 'How It Works', path: '/#how-it-works' },
  ];

  const handleLinkClick = (path: string) => {
    setMobileOpen(false);
    if (path.startsWith('/#')) {
      const targetId = path.slice(2);
      if (currentPath !== '/') {
        onNavigate('/');
        setTimeout(() => {
          document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      } else {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 w-full max-w-full bg-white/85 backdrop-blur-md border-b border-[rgba(109,74,255,0.1)]">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-8 min-w-0">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            go('/');
          }}
          className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#1F1733] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D4AFF] rounded-md"
        >
          GUESS ME!
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#584E73]">
          {navItems.map((item) => {
            const isActive = item.path === currentPath;
            return (
              <a
                key={item.label}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.path);
                }}
                className={`whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#1F1733] hover:underline underline-offset-4 ${
                  isActive ? 'text-[#6D4AFF] font-semibold' : ''
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action + mobile menu trigger */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => go('/create')}
            className="px-3 py-2 sm:px-4 text-xs sm:text-sm font-semibold text-white bg-[#6D4AFF] hover:bg-[#5A38E6] rounded-xl transition-colors duration-150 whitespace-nowrap shrink-0 shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D4AFF] focus-visible:ring-offset-2 min-h-[40px]"
          >
            Create Game
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl text-[#1F1733] hover:bg-[#F4EFFF] transition-colors cursor-pointer shrink-0"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[rgba(109,74,255,0.1)] bg-white px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleLinkClick(item.path)}
              className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-[#1F1733] hover:bg-[#F4EFFF] transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
