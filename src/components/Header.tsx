import { useEffect, useRef, useState } from 'react';
import { Bell, Menu, Moon, Plus, Search, Sun, Check } from 'lucide-react';
import type { NavView, NotificationItem } from '../types';
import { formatRelativeTime } from '../types';

interface HeaderProps {
  breadcrumb: string[];
  searchQuery: string;
  theme: 'light' | 'dark';
  notifications: NotificationItem[];
  primaryActionLabel?: string;
  showPrimaryAction: boolean;
  clientPreview: boolean;
  onSearchChange: (q: string) => void;
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
  onPrimaryAction: () => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllRead: () => void;
  onNavigateFromNotification: (view: NavView) => void;
}

export function Header({
  breadcrumb,
  searchQuery,
  theme,
  notifications,
  primaryActionLabel = 'New Task',
  showPrimaryAction,
  clientPreview,
  onSearchChange,
  onToggleTheme,
  onOpenMobileMenu,
  onPrimaryAction,
  onMarkNotificationRead,
  onMarkAllRead,
  onNavigateFromNotification,
}: HeaderProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const popRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <header className="sticky top-0 z-20 h-14 px-4 lg:px-8 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation"
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0 whitespace-nowrap overflow-hidden">
          {breadcrumb.map((crumb, idx) => {
            const isLast = idx === breadcrumb.length - 1;
            return (
              <span key={`${crumb}-${idx}`} className="inline-flex items-center gap-2 min-w-0">
                {idx > 0 && <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">/</span>}
                <span
                  className={
                    isLast
                      ? 'font-display font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[260px]'
                      : 'text-slate-500 dark:text-slate-400 hidden sm:inline truncate max-w-[160px]'
                  }
                >
                  {crumb}
                </span>
              </span>
            );
          })}
          {clientPreview && (
            <span className="ml-2 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap shrink-0">
              · Client Portal Preview
            </span>
          )}
        </nav>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Global search */}
        <div className="relative hidden md:block">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search projects, tasks..."
            aria-label="Search projects and tasks"
            className="w-48 lg:w-64 pl-9 pr-3 py-1.5 text-[13px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/25 focus:border-[#1E40AF] transition-colors"
          />
        </div>

        {/* Notifications */}
        <div className="relative" ref={popRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Notifications"
            className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#1E40AF] dark:bg-[#3B82F6] text-white font-mono text-[10px] font-semibold flex items-center justify-center tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-40 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="text-xs font-medium text-[#1E40AF] dark:text-[#60A5FA] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700/60">
                {notifications.length === 0 ? (
                  <div className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    You are all caught up. New assignments and mentions will appear here.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.notificationId}
                      type="button"
                      onClick={() => {
                        if (!n.read) onMarkNotificationRead(n.notificationId);
                        if (n.linkView) onNavigateFromNotification(n.linkView as NavView);
                        setNotifOpen(false);
                      }}
                      className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                        n.read
                          ? 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                          : 'bg-[#1E40AF]/[0.04] dark:bg-[#3B82F6]/[0.08] hover:bg-[#1E40AF]/[0.07]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-0.5">
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {n.title}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                          {formatRelativeTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {n.message}
                      </p>
                      <div className="mt-1 text-[11px] text-slate-400">
                        {n.actorName} {!n.read && '· Unread'}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Theme toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Primary Action */}
        {showPrimaryAction && (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{primaryActionLabel}</span>
          </button>
        )}
      </div>
    </header>
  );
}
