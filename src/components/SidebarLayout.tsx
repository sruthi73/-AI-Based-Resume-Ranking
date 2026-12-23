import React, { useState } from 'react';
import {
  Bell,
  Briefcase,
  Calendar,
  ChevronRight,
  Code2,
  Compass,
  FileText,
  GitCompare,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Mic,
  Moon,
  Shield,
  Sun,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type { AppView, NotificationItem, SafeUser } from '../types';

interface NavItem {
  id: AppView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  section: string;
}

const RECRUITER_NAV: NavItem[] = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard, section: 'Workspace' },
  { id: 'upload', label: 'Upload Resumes', icon: Upload, section: 'Workspace' },
  { id: 'candidates', label: 'Candidates', icon: Users, section: 'Workspace' },
  { id: 'compare', label: 'Compare', icon: GitCompare, section: 'Workspace' },
  { id: 'jobs', label: 'Jobs', icon: Briefcase, section: 'Hiring' },
  { id: 'interviews', label: 'Interviews', icon: Calendar, section: 'Hiring' },
  { id: 'communications', label: 'Emails', icon: Mail, section: 'Hiring' },
  { id: 'chatbot', label: 'AI Assistant', icon: MessageSquare, section: 'Intelligence' },
  { id: 'architecture', label: 'AWS Blueprint', icon: Code2, section: 'Platform' },
];

const CANDIDATE_NAV: NavItem[] = [
  { id: 'overview', label: 'My Dashboard', icon: LayoutDashboard, section: 'Portal' },
  { id: 'my-resume', label: 'My Resume', icon: Upload, section: 'Portal' },
  { id: 'jobs', label: 'Job Matches', icon: Briefcase, section: 'Portal' },
  { id: 'career', label: 'Career Roadmap', icon: Compass, section: 'Growth' },
  { id: 'mock-interview', label: 'Mock Interview', icon: Mic, section: 'Growth' },
  { id: 'assessments', label: 'Skill Tests', icon: GraduationCap, section: 'Growth' },
  { id: 'resume-builder', label: 'Resume Builder', icon: FileText, section: 'Growth' },
  { id: 'chatbot', label: 'AI Coach', icon: MessageSquare, section: 'Support' },
];

const ADMIN_NAV: NavItem[] = [
  { id: 'admin', label: 'Admin Console', icon: Shield, section: 'Governance' },
  { id: 'overview', label: 'Analytics', icon: LayoutDashboard, section: 'Workspace' },
  { id: 'candidates', label: 'Candidates', icon: Users, section: 'Workspace' },
  { id: 'jobs', label: 'Jobs', icon: Briefcase, section: 'Workspace' },
  { id: 'upload', label: 'Upload History', icon: Upload, section: 'Workspace' },
  { id: 'interviews', label: 'Interviews', icon: Calendar, section: 'Workspace' },
  { id: 'chatbot', label: 'AI Assistant', icon: MessageSquare, section: 'Intelligence' },
  { id: 'architecture', label: 'AWS Blueprint', icon: Code2, section: 'Platform' },
];

interface SidebarLayoutProps {
  user: SafeUser;
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onLogout: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  notifications: NotificationItem[];
  onMarkRead: (id: string) => void;
  children: React.ReactNode;
}

export default function SidebarLayout({
  user,
  activeView,
  onSelectView,
  onLogout,
  darkMode,
  onToggleTheme,
  notifications,
  onMarkRead,
  children,
}: SidebarLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const navItems =
    user.role === 'admin'
      ? ADMIN_NAV
      : user.role === 'candidate'
      ? CANDIDATE_NAV
      : RECRUITER_NAV;

  const sections = Array.from(new Set(navItems.map((n) => n.section)));
  const currentItem = navItems.find((n) => n.id === activeView);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const renderNavContent = () => (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap dark:text-white">
            TalentCloud AI
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1 text-slate-500 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-6 px-3 py-5">
          {sections.map((section) => (
            <div key={section}>
              <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500">
                {section}
              </p>
              <div className="space-y-0.5">
                {navItems
                  .filter((item) => item.section === section)
                  .map((item) => {
                    const Icon = item.icon;
                    const active = item.id === activeView;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectView(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-slate-200 p-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="h-9 w-9 shrink-0 rounded-full border border-slate-200 object-cover dark:border-slate-700"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              {user.name
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
              {user.name}
            </p>
            <p className="truncate text-xs capitalize text-slate-500 dark:text-slate-400">
              {user.role}{user.isDemo ? ' · Demo' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            title="Sign Out"
            aria-label="Sign Out"
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-rose-400"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
        <div className="sticky top-0 h-screen overflow-y-auto">{renderNavContent()}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            {renderNavContent()}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-1.5 text-sm">
              <span className="hidden text-slate-500 capitalize sm:inline dark:text-slate-400">
                {user.role} Portal
              </span>
              <ChevronRight className="hidden h-3.5 w-3.5 text-slate-400 sm:inline" />
              <span className="truncate font-display font-semibold text-slate-900 dark:text-white">
                {currentItem?.label || 'Workspace'}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                className="relative rounded-lg border border-slate-200 p-2 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-600 px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      Notifications
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    >
                      Close
                    </button>
                  </div>
                  <div className="mt-2 max-h-72 space-y-2 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-500">
                        No notifications right now.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => onMarkRead(n.id)}
                          className={`cursor-pointer rounded-lg border p-2.5 text-xs transition-colors ${
                            n.read
                              ? 'border-slate-100 bg-white text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                              : 'border-blue-100 bg-blue-50/50 text-slate-800 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-slate-100'
                          }`}
                        >
                          <p className="font-semibold">{n.title}</p>
                          <p className="mt-0.5 leading-relaxed">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
