import { useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  ChevronDown,
  Download,
  Heart,
  HelpCircle,
  LayoutDashboard,
  LogIn,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Search,
  ShoppingCart,
  Store,
  User,
  X,
} from 'lucide-react';
import {
  CATEGORY_LIST,
  getWhatsAppUrl,
  HELPLINE_DISPLAY_PHONE,
} from '../data/products';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { CategoryFilter, Currency } from '../types/store';
import { PWAInstallButton } from './MobileAppModal';
import { SindhoraCrestLogo } from './SindhoraArtwork';

interface HeaderProps {
  cartCount: number;
  wishlistCount: number;
  currency: Currency;
  resellerEnabled: boolean;
  activeCategory: CategoryFilter;
  searchQuery: string;
  user?: FirebaseUser | null;
  onSearchChange: (value: string) => void;
  onToggleCurrency: (currency: Currency) => void;
  onSelectCategory: (category: CategoryFilter) => void;
  onOpenCart: (initialView?: 'bag' | 'saved' | 'orders' | 'reseller' | 'account') => void;
  onOpenHelp: () => void;
  onOpenMobileApp: () => void;
  onOpenManageApp: () => void;
  onOpenLogin?: () => void;
}

const PRIMARY_TABS: Array<{ label: string; category: CategoryFilter }> = [
  { label: 'Home', category: 'All' },
  { label: 'Electronics', category: 'Electronics' },
  { label: 'Fashion', category: 'Fashion' },
  { label: 'Beauty & Personal Care', category: 'Beauty & Personal Care' },
  { label: 'Home & Living', category: 'Home & Living' },
  { label: 'Sports', category: 'Sports & Outdoors' },
];

export function Header({
  cartCount,
  wishlistCount,
  currency,
  resellerEnabled,
  activeCategory,
  searchQuery,
  user,
  onSearchChange,
  onToggleCurrency,
  onSelectCategory,
  onOpenCart,
  onOpenHelp,
  onOpenMobileApp,
  onOpenManageApp,
  onOpenLogin,
}: HeaderProps) {
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);
  const [moreDropdownOpen, setMoreDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const handleInstallClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome !== 'accepted') {
        onOpenMobileApp();
      }
      return;
    }
    onOpenMobileApp();
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const el = document.getElementById('deals-catalog');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCategoryPick = (cat: CategoryFilter) => {
    onSelectCategory(cat);
    setCatDropdownOpen(false);
    setMoreDropdownOpen(false);
    setMobileMenuOpen(false);
    const el = document.getElementById('deals-catalog');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="bg-[#0D0D0E] text-white sticky top-0 z-40 border-b border-white/10">
      {/* Upper Utility & Search Bar */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-2.5 pb-3">
        {/* Top micro utility links (Desktop) */}
        <div className="hidden md:flex items-center justify-end gap-5 text-[11px] text-[#CFCAC0] mb-2">
          <button
            type="button"
            onClick={onOpenManageApp}
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-white/10 hover:bg-[#E5B54F] text-[#E5B54F] hover:text-[#111111] font-semibold transition-colors cursor-pointer"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Manage App</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenCart('reseller')}
            className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              resellerEnabled ? 'text-[#E5B54F] font-semibold' : 'hover:text-[#E5B54F]'
            }`}
          >
            <Store className="w-3.5 h-3.5 text-[#E5B54F]" />
            <span>{resellerEnabled ? 'Reseller Active' : 'Reseller'}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenCart('orders')}
            className="inline-flex items-center gap-1.5 hover:text-[#E5B54F] transition-colors cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-[#E5B54F]" />
            <span>Track Order</span>
          </button>
          <a
            href={getWhatsAppUrl('Hello Sindhora Helpline, I need assistance.')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-[#E5B54F] transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5 text-[#4ADE80]" />
            <span>WhatsApp Helpline</span>
          </a>
          <PWAInstallButton onOpenModal={onOpenMobileApp} />
          <button
            type="button"
            onClick={onOpenHelp}
            className="inline-flex items-center gap-1.5 hover:text-[#E5B54F] transition-colors cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#E5B54F]" />
            <span>Help</span>
          </button>
          {onOpenLogin && (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 hover:text-[#E5B54F] transition-colors cursor-pointer"
            >
              {user ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-[#4ADE80]" />
                  <span className="text-white font-medium max-w-[110px] truncate">
                    {user.displayName?.split(' ')[0] || user.email?.split('@')[0] || 'Signed In'}
                  </span>
                </>
              ) : (
                <>
                  <LogIn className="w-3.5 h-3.5 text-[#E5B54F]" />
                  <span>Login</span>
                </>
              )}
            </button>
          )}
          <div className="inline-flex items-center gap-1 border-l border-white/15 pl-4">
            <label htmlFor="currency-select" className="sr-only">
              Currency
            </label>
            <select
              id="currency-select"
              value={currency}
              onChange={(e) => onToggleCurrency(e.target.value as Currency)}
              className="bg-transparent text-[11px] font-medium text-white focus:outline-none cursor-pointer"
            >
              <option value="PKR" className="bg-[#141416] text-white">
                PKR
              </option>
              <option value="USD" className="bg-[#141416] text-white">
                USD
              </option>
            </select>
          </div>
        </div>

        {/* Main Header Row */}
        <div className="flex items-center justify-between gap-4 lg:gap-8">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="md:hidden w-10 h-10 flex items-center justify-center rounded-md text-white hover:bg-white/10"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                onSelectCategory('All');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="focus-visible:outline-2 focus-visible:outline-[#E5B54F] rounded"
            >
              <SindhoraCrestLogo />
            </a>
          </div>

          {/* Desktop Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex flex-1 max-w-2xl items-center bg-[#232326] border border-white/10 rounded-full p-1 pl-5 focus-within:border-[#E5B54F] transition-colors"
          >
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search for products, brands and more..."
              aria-label="Search for products, brands and more"
              className="flex-1 bg-transparent text-sm text-white placeholder:text-[#9A968E] focus:outline-none min-w-0"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="px-2 text-[#9A968E] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              aria-label="Search"
              className="w-9 h-9 rounded-full bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4" strokeWidth={2.2} />
            </button>
          </form>

          {/* Right Action Icons */}
          <div className="flex items-center gap-3 sm:gap-6 shrink-0">
            {!isInstalled && (
              <button
                type="button"
                onClick={() => {
                  void handleInstallClick();
                }}
                aria-label="Install Sindhora App"
                className="md:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] text-[11px] font-semibold cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Install</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => (user || !onOpenLogin ? onOpenCart('account') : onOpenLogin())}
              aria-label={user ? 'Open account' : 'Login to Sindhora'}
              className="flex flex-col items-center gap-0.5 text-[#EAE6DD] hover:text-[#E5B54F] transition-colors cursor-pointer"
            >
              {user ? (
                <div className="relative">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Account'}
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded-full object-cover border border-[#E5B54F]"
                    />
                  ) : (
                    <User className="w-5 h-5 text-[#E5B54F]" strokeWidth={1.75} />
                  )}
                  <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#4ADE80] border border-[#0D0D0E]" />
                </div>
              ) : (
                <LogIn className="w-5 h-5" strokeWidth={1.75} />
              )}
              <span className="hidden sm:block text-[11px] font-medium max-w-[68px] truncate">
                {user ? user.displayName?.split(' ')[0] || 'Account' : 'Login'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenCart('saved')}
              className="hidden sm:flex flex-col items-center gap-0.5 text-[#EAE6DD] hover:text-[#E5B54F] transition-colors relative cursor-pointer"
            >
              <div className="relative">
                <Heart className="w-5 h-5" strokeWidth={1.75} />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[17px] h-[17px] px-1 rounded-full bg-[#D93829] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {wishlistCount}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-medium">Wishlist</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenCart('bag')}
              aria-label={`Open cart with ${cartCount} items`}
              className="flex flex-col items-center gap-0.5 text-[#EAE6DD] hover:text-[#E5B54F] transition-colors relative cursor-pointer"
            >
              <div className="relative">
                <ShoppingCart className="w-5 h-5" strokeWidth={1.75} />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[17px] h-[17px] px-1 rounded-full bg-[#D93829] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {cartCount}
                  </span>
                )}
              </div>
              <span className="hidden sm:block text-[11px] font-medium">Cart</span>
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="md:hidden mt-3 flex items-center bg-[#FFFFFF] rounded-lg px-3 h-10 text-[#141413]"
        >
          <Search className="w-4 h-4 text-[#666666] mr-2 shrink-0" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search for products..."
            aria-label="Search for products"
            className="flex-1 bg-transparent text-sm text-[#141413] placeholder:text-[#666666] focus:outline-none min-w-0"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="text-[#666666] p-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </form>
      </div>

      {/* Desktop Secondary Category Bar */}
      <div className="hidden md:block border-t border-white/10 bg-[#121214]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-8 flex items-center gap-7 h-11">
          {/* All Categories Gold Trigger */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setCatDropdownOpen((v) => !v)}
              aria-expanded={catDropdownOpen}
              className="w-[236px] h-9 px-3.5 bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] rounded-t-md font-semibold text-xs flex items-center justify-between transition-colors cursor-pointer whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-2">
                <Menu className="w-4 h-4" />
                <span>All Categories</span>
              </span>
              <ChevronDown className="w-4 h-4" />
            </button>

            {catDropdownOpen && (
              <div className="absolute left-0 top-full w-[236px] bg-white text-[#141413] border border-[#E5E5E5] rounded-b-lg shadow-xl py-1.5 z-50">
                <button
                  type="button"
                  onClick={() => handleCategoryPick('All')}
                  className="w-full text-left px-4 py-2 text-xs font-semibold hover:bg-[#F7F7F7] cursor-pointer"
                >
                  All Products
                </button>
                {CATEGORY_LIST.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategoryPick(cat)}
                    className={`w-full text-left px-4 py-2 text-xs hover:bg-[#F7F7F7] cursor-pointer ${
                      activeCategory === cat ? 'font-semibold text-[#A6761E]' : 'text-[#333333]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Single-line Horizontal Nav Links */}
          <nav aria-label="Categories" className="flex items-center gap-6 text-xs font-medium">
            {PRIMARY_TABS.map((tab) => {
              const isActive = activeCategory === tab.category;
              return (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => handleCategoryPick(tab.category)}
                  className={`py-2.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-[#E5B54F] text-[#E5B54F]'
                      : 'border-transparent text-[#E5E2DC] hover:text-[#E5B54F]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}

            {/* More Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreDropdownOpen((v) => !v)}
                className="py-2.5 inline-flex items-center gap-1 text-[#E5E2DC] hover:text-[#E5B54F] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>More</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {moreDropdownOpen && (
                <div className="absolute left-0 top-full w-52 bg-white text-[#141413] border border-[#E5E5E5] rounded-lg shadow-xl py-1.5 z-50">
                  {(
                    [
                      'Toys & Games',
                      'Health & Wellness',
                      'Grocery & Essentials',
                    ] as CategoryFilter[]
                  ).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleCategoryPick(cat)}
                      className="w-full text-left px-4 py-2 text-xs hover:bg-[#F7F7F7] text-[#222222] cursor-pointer"
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </nav>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#141416] border-t border-white/10 px-4 py-4 space-y-2">
          <div className="flex items-center justify-between pb-3 border-b border-white/10 text-xs">
            <span className="text-[#CFCAC0]">Currency</span>
            <div className="flex gap-2">
              {(['PKR', 'USD'] as Currency[]).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => onToggleCurrency(curr)}
                  className={`px-3 py-1 rounded text-xs font-medium ${
                    currency === curr
                      ? 'bg-[#E5B54F] text-[#111111]'
                      : 'bg-white/10 text-white'
                  }`}
                >
                  {curr}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleCategoryPick('All')}
            className="w-full text-left py-2 text-sm font-medium text-[#E5B54F]"
          >
            All Categories
          </button>
          {CATEGORY_LIST.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryPick(cat)}
              className="w-full text-left py-1.5 text-sm text-[#EAE6DD] hover:text-[#E5B54F]"
            >
              {cat}
            </button>
          ))}
          <div className="pt-2 border-t border-white/10 space-y-1">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenCart('reseller');
              }}
              className="w-full text-left py-2 text-sm font-medium text-[#E5B54F] inline-flex items-center gap-2"
            >
              <Store className="w-4 h-4" />
              <span>{resellerEnabled ? 'Reseller Hub (Active)' : 'Reseller Program'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenCart('orders');
              }}
              className="w-full text-left py-2 text-sm font-medium text-[#E5B54F] inline-flex items-center gap-2"
            >
              <MapPin className="w-4 h-4" />
              <span>Track Order</span>
            </button>
            <a
              href={getWhatsAppUrl('Hello Sindhora Helpline, I need assistance.')}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-left py-2 text-sm font-medium text-[#4ADE80] inline-flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp Helpline ({HELPLINE_DISPLAY_PHONE})</span>
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenHelp();
              }}
              className="w-full text-left py-2 text-sm font-medium text-[#EAE6DD] hover:text-[#E5B54F] inline-flex items-center gap-2"
            >
              <Phone className="w-4 h-4 text-[#E5B54F]" />
              <span>Helpline & Support</span>
            </button>
            {!isInstalled && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void handleInstallClick();
                }}
                className="w-full text-left py-2 text-sm font-medium text-[#E5B54F] inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>Install Sindhora App</span>
              </button>
            )}
            {onOpenLogin && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenLogin();
                }}
                className="w-full text-left py-2 text-sm font-medium text-[#E5B54F] inline-flex items-center gap-2"
              >
                {user ? (
                  <>
                    <User className="w-4 h-4" />
                    <span>Account ({user.displayName || user.email})</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>Login / Sign Up with Google</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenManageApp();
              }}
              className="w-full text-left py-2 text-sm font-semibold text-white bg-white/10 rounded-md px-2.5 inline-flex items-center gap-2"
            >
              <LayoutDashboard className="w-4 h-4 text-[#E5B54F]" />
              <span>Switch to Manage App</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
