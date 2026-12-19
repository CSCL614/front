import React, { useState, useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  LayoutDashboard,
  ShoppingBag,
  PlusCircle,
  FileSpreadsheet,
  FileUp,
  FolderArchive,
  BarChart3,
  Users,
  ShieldCheck,
  UserCheck,
  FileText,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Glasses,
  Package,
  Truck,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

interface NavAccent {
  iconBg: string;
  iconText: string;
  glow: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen = false, onClose }) => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'ADMIN';

  // Requirement 4: Initial Admin Sidebar shows only 2 dashboards initially
  // Clicking expands the relevant submenu and collapses the other
  const [expandedDashboard, setExpandedDashboard] = useState<'product' | 'supplier' | null>(() => {
    if (location.pathname.startsWith('/admin/suppliers')) return 'supplier';
    return null; // Initially collapsed to show only the two dashboard buttons
  });

  // Keep expanded dashboard in sync when URL changes directly
  useEffect(() => {
    if (location.pathname.startsWith('/admin/suppliers')) {
      setExpandedDashboard('supplier');
    }
  }, [location.pathname]);

  const navItemClass = ({ isActive }: { isActive: boolean }) =>
    `relative flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-bold tracking-wide transition-all duration-200 group ${
      isActive
        ? 'bg-gradient-to-r from-[#2563EB] via-[#1D4ED8] to-[#0D9488] text-white shadow-lg shadow-blue-950/50 border border-white/25'
        : 'text-blue-100/80 hover:text-white hover:bg-white/10 border border-transparent hover:border-white/15 hover:translate-x-0.5'
    }`;

  const renderItem = (
    to: string,
    label: string,
    Icon: React.ElementType,
    accent: NavAccent,
    end = false
  ) => {
    // Check active manually if query params are present
    const isCurrentActive = to.includes('?')
      ? `${location.pathname}${location.search}` === to
      : location.pathname === to;

    return (
      <NavLink
        to={to}
        end={end}
        onClick={onClose}
        className={() =>
          `relative flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-bold tracking-wide transition-all duration-200 group ${
            isCurrentActive
              ? 'bg-gradient-to-r from-[#2563EB] via-[#1D4ED8] to-[#0D9488] text-white shadow-lg shadow-blue-950/50 border border-white/25'
              : 'text-blue-100/80 hover:text-white hover:bg-white/10 border border-transparent hover:border-white/15 hover:translate-x-0.5'
          }`
        }
      >
        {/* Glowing Left Active Bar */}
        {isCurrentActive && (
          <motion.span
            layoutId="sidebarActivePill"
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="absolute -left-2.5 top-1/2 -translate-y-1/2 w-1.5 h-6 rounded-r-full bg-gradient-to-b from-cyan-300 via-sky-300 to-teal-300 shadow-[0_0_12px_rgba(56,189,248,0.9)]"
          />
        )}

        <div className="flex items-center space-x-2.5 min-w-0 flex-1">
          <span
            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-all duration-200 ${
              isCurrentActive
                ? 'bg-white/20 text-white shadow-inner ring-1 ring-white/30 scale-105'
                : `${accent.iconBg} ${accent.iconText} border border-white/10 group-hover:scale-110 ${accent.glow}`
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
          </span>
          <span className="whitespace-nowrap font-bold text-xs">{label}</span>
        </div>

        {isCurrentActive ? (
          <ChevronRight className="w-3.5 h-3.5 text-cyan-200 shrink-0" />
        ) : (
          <span className="w-1.5 h-1.5 rounded-full bg-white/0 group-hover:bg-cyan-300/80 transition-colors shrink-0" />
        )}
      </NavLink>
    );
  };

  const renderSectionHeader = (title: string, dotColor: string) => (
    <div className="px-2 pt-3 pb-1 first:pt-1 flex items-center gap-2">
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor} shadow-sm`} />
      <span className="text-[10px] font-black text-sky-200/70 uppercase tracking-[0.14em]">
        {title}
      </span>
      <span className="flex-1 h-px bg-gradient-to-r from-white/15 to-transparent" />
    </div>
  );

  const sidebarContent = (
    <div className="relative flex flex-col flex-1 min-h-0 overflow-hidden">
      {/* Creative Ambient Aurora Glows */}
      <div className="pointer-events-none absolute -top-16 -left-16 w-48 h-48 rounded-full bg-blue-500/25 blur-3xl" />
      <div className="pointer-events-none absolute top-1/2 -right-20 w-44 h-44 rounded-full bg-teal-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 -left-12 w-48 h-48 rounded-full bg-indigo-500/25 blur-3xl" />

      {/* Subtle Vertical Highlight Edge */}
      <div className="pointer-events-none absolute inset-y-0 right-0 w-px bg-gradient-to-b from-cyan-400/30 via-blue-400/20 to-teal-400/30" />

      {/* Mini Portal Strip */}
      <div className="relative z-10 px-3 pt-3 pb-2">
        <div className="px-3 py-2 rounded-xl bg-white/[0.08] backdrop-blur-md border border-white/15 flex items-center justify-between shadow-inner">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-6 h-6 rounded-lg bg-gradient-to-tr from-sky-400 to-teal-300 text-[#0F172A] flex items-center justify-center shrink-0 shadow-sm">
              <Glasses className="w-3.5 h-3.5 stroke-[2.5]" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-black text-white tracking-tight truncate leading-none" title="SRI SAI SMART OPTICALS">
                SRI SAI SMART OPTICALS
              </p>
              <p className="text-[9px] font-bold text-cyan-200/85 uppercase tracking-wider mt-0.5 truncate">
                {isAdmin ? 'Admin Command' : 'Sales Executive'}
              </p>
            </div>
          </div>
          <span
            title="System Connected"
            className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse shrink-0"
          />
        </div>
      </div>

      {/* Scrollable Navigation Links */}
      <div className="relative z-10 px-3 pb-3 flex-1 space-y-1.5 overflow-y-auto sidebar-scroll">
        {isAdmin ? (
          <>
            {renderSectionHeader('Control Dashboards', 'bg-sky-400')}

            {/* DASHBOARD OPTION 1: PRODUCT DASHBOARD */}
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  if (expandedDashboard === 'product') {
                    setExpandedDashboard(null);
                  } else {
                    setExpandedDashboard('product');
                    navigate('/dashboard');
                  }
                }}
                className={`w-full flex items-center justify-between p-2.5 rounded-2xl text-xs font-black transition-all duration-200 group border text-left ${
                  location.pathname === '/dashboard' || (!location.pathname.startsWith('/admin/suppliers') && expandedDashboard === 'product')
                    ? 'bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563EB] text-white border-cyan-400/50 shadow-md shadow-blue-950/40 ring-1 ring-cyan-400/30'
                    : 'bg-white/[0.06] hover:bg-white/[0.12] text-blue-100 hover:text-white border-white/10'
                }`}
              >
                <div className="flex items-center space-x-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-sky-400/20 text-cyan-300 border border-cyan-300/30 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                    <LayoutDashboard className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <span className="block text-xs font-black tracking-tight leading-tight truncate">
                      Product Dashboard
                    </span>
                    <span className="text-[9px] font-bold text-cyan-200/75 uppercase tracking-wider block">
                      Core Operations
                    </span>
                  </div>
                </div>

                <span
                  className={`w-5 h-5 rounded-lg flex items-center justify-center transition-transform duration-200 ${
                    expandedDashboard === 'product' ? 'rotate-180 bg-white/20 text-white' : 'text-slate-400 group-hover:text-white bg-white/5'
                  }`}
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </span>
              </button>

              {/* Product Dashboard Submenu (Requirement 4) */}
              <AnimatePresence>
                {expandedDashboard === 'product' && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: 'easeInOut' }}
                    className="overflow-hidden pl-2 space-y-0.5 border-l-2 border-cyan-400/40 ml-3.5 pt-1"
                  >
                    {renderItem('/sales', 'All Optical Orders', ShoppingBag, {
                      iconBg: 'bg-indigo-500/25',
                      iconText: 'text-indigo-200',
                      glow: 'group-hover:bg-indigo-500/35',
                    }, true)}
                    {renderItem('/sales/new', 'New Order Entry', PlusCircle, {
                      iconBg: 'bg-emerald-500/20',
                      iconText: 'text-emerald-300',
                      glow: 'group-hover:bg-emerald-500/35',
                    })}
                    {renderItem('/admin/products', 'Product Details', Package, {
                      iconBg: 'bg-cyan-500/20',
                      iconText: 'text-cyan-300',
                      glow: 'group-hover:bg-cyan-500/35',
                    })}
                    {renderItem('/daily-statement', 'Daily Statement', FileText, {
                      iconBg: 'bg-amber-500/20',
                      iconText: 'text-amber-300',
                      glow: 'group-hover:bg-amber-500/35',
                    })}
                    {renderItem('/excel/import', 'Bulk Excel Import', FileUp, {
                      iconBg: 'bg-teal-500/20',
                      iconText: 'text-teal-300',
                      glow: 'group-hover:bg-teal-500/35',
                    })}
                    {renderItem('/excel/export', 'Filtered Export', FileSpreadsheet, {
                      iconBg: 'bg-cyan-500/20',
                      iconText: 'text-cyan-300',
                      glow: 'group-hover:bg-cyan-500/35',
                    })}
                    {renderItem('/admin/excel-sheets', 'Excel Sheets', FolderArchive, {
                      iconBg: 'bg-blue-500/25',
                      iconText: 'text-blue-200',
                      glow: 'group-hover:bg-blue-500/35',
                    })}
                    {renderItem('/reports', 'Business Intelligence', BarChart3, {
                      iconBg: 'bg-violet-500/25',
                      iconText: 'text-violet-200',
                      glow: 'group-hover:bg-violet-500/35',
                    })}
                    {renderItem('/admin/users', 'Admin & Accounts', Users, {
                      iconBg: 'bg-rose-500/20',
                      iconText: 'text-rose-300',
                      glow: 'group-hover:bg-rose-500/35',
                    })}
                    {renderItem('/admin/audit-logs', 'Audit Trails', ShieldCheck, {
                      iconBg: 'bg-orange-500/20',
                      iconText: 'text-orange-300',
                      glow: 'group-hover:bg-orange-500/35',
                    })}
                    {renderItem('/profile', 'Profile & Security', UserCheck, {
                      iconBg: 'bg-slate-400/20',
                      iconText: 'text-slate-200',
                      glow: 'group-hover:bg-slate-400/30',
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* DASHBOARD OPTION 2: SUPPLIER DASHBOARD */}
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  if (expandedDashboard === 'supplier') {
                    setExpandedDashboard(null);
                  } else {
                    setExpandedDashboard('supplier');
                    navigate('/admin/suppliers');
                  }
                }}
                className={`w-full flex items-center justify-between p-2.5 rounded-2xl text-xs font-black transition-all duration-200 group border text-left ${
                  location.pathname.startsWith('/admin/suppliers') || expandedDashboard === 'supplier'
                    ? 'bg-gradient-to-r from-[#064e3b] via-[#047857] to-[#0D9488] text-white border-emerald-400/50 shadow-md shadow-emerald-950/40 ring-1 ring-emerald-400/30'
                    : 'bg-white/[0.06] hover:bg-white/[0.12] text-blue-100 hover:text-white border-white/10'
                }`}
              >
                <div className="flex items-center space-x-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-emerald-400/20 text-emerald-300 border border-emerald-300/30 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                    <Truck className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <span className="block text-xs font-black tracking-tight leading-tight truncate">
                      Supplier Dashboard
                    </span>
                    <span className="text-[9px] font-bold text-emerald-200/75 uppercase tracking-wider block">
                      Vendor Intake & Pay
                    </span>
                  </div>
                </div>

                <span
                  className={`w-5 h-5 rounded-lg flex items-center justify-center transition-transform duration-200 ${
                    expandedDashboard === 'supplier' ? 'rotate-180 bg-white/20 text-white' : 'text-slate-400 group-hover:text-white bg-white/5'
                  }`}
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </span>
              </button>

              {/* Supplier Dashboard Submenu (Requirement 2 & 3: Only Supplier Purchase Entry) */}
              <AnimatePresence>
                {expandedDashboard === 'supplier' && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: 'easeInOut' }}
                    className="overflow-hidden pl-2 space-y-0.5 border-l-2 border-emerald-400/40 ml-3.5 pt-1"
                  >
                    {renderItem('/admin/suppliers?tab=purchase&action=new', 'Supplier Purchase Entry', PlusCircle, {
                      iconBg: 'bg-emerald-500/20',
                      iconText: 'text-emerald-300',
                      glow: 'group-hover:bg-emerald-500/35',
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </>
        ) : (
          /* SALES EXECUTIVE PORTAL: STRICTLY 3 SECTIONS ONLY (Requirement A.1) */
          <>
            {renderSectionHeader('Sales Executive Workspace', 'bg-sky-400')}
            {renderItem(
              '/sales',
              'My Orders',
              ShoppingBag,
              {
                iconBg: 'bg-indigo-500/25',
                iconText: 'text-indigo-200',
                glow: 'group-hover:bg-indigo-500/35 group-hover:text-white',
              },
              true
            )}
            {renderItem('/sales/new', 'New Order Entry', PlusCircle, {
              iconBg: 'bg-emerald-500/20',
              iconText: 'text-emerald-300',
              glow: 'group-hover:bg-emerald-500/35 group-hover:text-emerald-200',
            })}

            {renderSectionHeader('Account', 'bg-cyan-300')}
            {renderItem('/profile', 'Profile & Security', UserCheck, {
              iconBg: 'bg-slate-400/20',
              iconText: 'text-slate-200',
              glow: 'group-hover:bg-slate-400/30 group-hover:text-white',
            })}
          </>
        )}
      </div>

      {/* Creative Footer Glass Card */}
      <div className="relative z-10 p-3 pt-2 border-t border-white/10">
        <div className="p-2.5 rounded-xl bg-gradient-to-br from-white/12 via-blue-500/15 to-teal-500/15 backdrop-blur-md border border-white/15 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-teal-300">
              <Sparkles className="w-3 h-3 text-amber-300" />
              <span>SRI SAI SMART OPTICALS</span>
            </span>
            <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-md bg-emerald-400/20 text-emerald-200 border border-emerald-300/30">
              LIVE
            </span>
          </div>
          <p className="text-[10px] font-semibold text-blue-100/90 mt-1 leading-snug">
            A Clear Vision for Better Business
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Colored Sidebar */}
      <aside className="hidden lg:flex w-72 shrink-0 bg-gradient-to-b from-[#0F172A] via-[#172554] to-[#113054] flex-col h-[calc(100vh-4rem)] sticky top-16 select-none shadow-[6px_0_28px_-6px_rgba(15,23,42,0.35)]">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Colored Drawer */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 bg-[#0F172A]/60 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="fixed top-16 bottom-0 left-0 w-72 bg-gradient-to-b from-[#0F172A] via-[#172554] to-[#113054] border-r border-white/15 shadow-2xl flex flex-col z-50 select-none"
            >
              {sidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
