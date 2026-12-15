import { Menu, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { QuorumLogo } from '../components/QuorumLogo';
import { useAuth } from '../context/AuthContext';

export function MarketingLayout({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isHome = location.pathname === '/';

  const handleAnchorClick = (hash: string) => {
    setMobileMenuOpen(false);
    if (isHome) {
      const target = document.getElementById(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-700"
          >
            <QuorumLogo />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="/#features"
              onClick={(e) => {
                if (isHome) {
                  e.preventDefault();
                  handleAnchorClick('features');
                }
              }}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="/#how-it-works"
              onClick={(e) => {
                if (isHome) {
                  e.preventDefault();
                  handleAnchorClick('how-it-works');
                }
              }}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="/#about"
              onClick={(e) => {
                if (isHome) {
                  e.preventDefault();
                  handleAnchorClick('about');
                }
              }}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              About
            </a>
            <Link
              to={user ? '/dashboard' : '/login'}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              {user ? 'Dashboard' : 'Login'}
            </Link>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={user ? '/dashboard' : '/signup'}
              className="hidden sm:inline-flex items-center justify-center rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-800 transition-colors whitespace-nowrap shrink-0"
            >
              {user ? 'Open Dashboard' : 'Get Started'}
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-marketing-nav"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 md:hidden transition-colors"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Responsive Mobile Navigation */}
        {mobileMenuOpen && (
          <div
            id="mobile-marketing-nav"
            className="border-t border-slate-200 bg-white px-4 py-4 md:hidden"
          >
            <nav aria-label="Mobile navigation" className="flex flex-col space-y-1">
              <a
                href="/#features"
                onClick={(e) => {
                  if (isHome) {
                    e.preventDefault();
                    handleAnchorClick('features');
                  } else {
                    setMobileMenuOpen(false);
                  }
                }}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              >
                Features
              </a>
              <a
                href="/#how-it-works"
                onClick={(e) => {
                  if (isHome) {
                    e.preventDefault();
                    handleAnchorClick('how-it-works');
                  } else {
                    setMobileMenuOpen(false);
                  }
                }}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              >
                How It Works
              </a>
              <a
                href="/#about"
                onClick={(e) => {
                  if (isHome) {
                    e.preventDefault();
                    handleAnchorClick('about');
                  } else {
                    setMobileMenuOpen(false);
                  }
                }}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              >
                About
              </a>
              <Link
                to={user ? '/dashboard' : '/login'}
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              >
                {user ? 'Dashboard' : 'Login'}
              </Link>
              <div className="pt-2">
                <Link
                  to={user ? '/polls/new' : '/signup'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-800 transition-colors"
                >
                  {user ? 'Create Your First Poll' : 'Get Started'}
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <Link to="/" className="inline-flex">
                <QuorumLogo />
              </Link>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-600">
                Create interactive polls, share instant public voting links, and stream live
                audience decisions with real-time clarity.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wide text-slate-900">Product</h3>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
                <li>
                  <a href="/#features" className="hover:text-slate-900 transition-colors">
                    Features
                  </a>
                </li>
                <li>
                  <a href="/#how-it-works" className="hover:text-slate-900 transition-colors">
                    How It Works
                  </a>
                </li>
                <li>
                  <a href="/#about" className="hover:text-slate-900 transition-colors">
                    About Quorum
                  </a>
                </li>
                <li>
                  <Link to="/dashboard" className="hover:text-slate-900 transition-colors">
                    Dashboard
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wide text-slate-900">Account</h3>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
                <li>
                  <Link to="/login" className="hover:text-slate-900 transition-colors">
                    Login
                  </Link>
                </li>
                <li>
                  <Link to="/signup" className="hover:text-slate-900 transition-colors">
                    Create Account
                  </Link>
                </li>
                <li>
                  <Link to="/polls/new" className="hover:text-slate-900 transition-colors">
                    Create a Poll
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-2 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} Quorum. All rights reserved.</p>
            <p>Real-time live polling for teams, classrooms, and events.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
