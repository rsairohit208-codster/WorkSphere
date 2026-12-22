import { useState } from 'react';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Gauge,
  BarChart3,
  CopyCheck,
  Users,
  History,
  Layers,
  ChevronDown,
  Plus,
  Eye,
  LogOut,
  X,
} from 'lucide-react';
import type { NavView, Role, UserWorkspaceLink, Workspace } from '../types';
import { ROLE_LABELS } from '../types';
import { Avatar } from './Avatar';

interface SidebarProps {
  workspace: Workspace;
  workspaces: UserWorkspaceLink[];
  activeView: NavView;
  currentRole: Role;
  userDisplayName: string;
  userPhotoURL: string;
  clientPreview: boolean;
  mobileOpen: boolean;
  openTasksCount: number;
  onSelectView: (view: NavView) => void;
  onSelectWorkspace: (workspaceId: string) => void;
  onOpenNewWorkspace: () => void;
  onToggleClientPreview: () => void;
  onCloseMobile: () => void;
  onSignOut: () => void;
}

interface NavItem {
  id: NavView;
  label: string;
  icon: typeof LayoutDashboard;
  internalOnly?: boolean;
  badge?: number;
}

export function Sidebar({
  workspace,
  workspaces,
  activeView,
  currentRole,
  userDisplayName,
  userPhotoURL,
  clientPreview,
  mobileOpen,
  openTasksCount,
  onSelectView,
  onSelectWorkspace,
  onOpenNewWorkspace,
  onToggleClientPreview,
  onCloseMobile,
  onSignOut,
}: SidebarProps) {
  const [wsOpen, setWsOpen] = useState(false);
  const isClientMode = currentRole === 'client' || clientPreview;
  const canToggleClientPreview = currentRole !== 'client';

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
    { id: 'my_tasks', label: 'My Tasks', icon: CheckSquare, badge: openTasksCount },
    { id: 'workload', label: 'Workload', icon: Gauge, internalOnly: true },
    { id: 'reports', label: 'Reports', icon: BarChart3, internalOnly: true },
    { id: 'templates', label: 'Templates', icon: CopyCheck, internalOnly: true },
    { id: 'activity', label: 'Activity', icon: History, internalOnly: true },
    { id: 'team', label: 'Team & Access', icon: Users, internalOnly: true },
  ];

  const visibleItems = navItems.filter((item) => !isClientMode || !item.internalOnly);

  const handleNav = (id: NavView) => {
    onSelectView(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="h-full flex flex-col bg-white dark:bg-[#0F172A] border-r border-slate-200 dark:border-slate-800 select-none">
      {/* Brand + close on mobile */}
      <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800/80 shrink-0">
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="inline-flex items-center gap-2.5 text-slate-900 dark:text-slate-100 whitespace-nowrap cursor-pointer"
        >
          <Layers className="w-5 h-5 text-[#1E40AF] dark:text-[#3B82F6] shrink-0" />
          <span className="font-display font-semibold text-[16px] tracking-tight">WorkSphere</span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Workspace Switcher */}
      <div className="px-3 py-3 border-b border-slate-200/80 dark:border-slate-800/80 relative shrink-0">
        <button
          type="button"
          onClick={() => setWsOpen((v) => !v)}
          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer text-left"
        >
          <div className="min-w-0">
            <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
              {workspace.name}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {workspace.industry || 'Workspace'} · {ROLE_LABELS[currentRole]}
            </div>
          </div>
          <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${wsOpen ? 'rotate-180' : ''}`} />
        </button>

        {wsOpen && (
          <div className="absolute left-3 right-3 top-[66px] z-30 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg py-1.5">
            <div className="px-3 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Switch workspace
            </div>
            {workspaces.map((ws) => {
              const active = ws.workspaceId === workspace.workspaceId;
              return (
                <button
                  key={ws.workspaceId}
                  type="button"
                  onClick={() => {
                    onSelectWorkspace(ws.workspaceId);
                    setWsOpen(false);
                    onCloseMobile();
                  }}
                  className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1E40AF]/10 text-[#1E40AF] dark:text-[#60A5FA] font-semibold'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                  }`}
                >
                  <span className="truncate">{ws.workspaceName}</span>
                  <span className="text-[11px] text-slate-400 shrink-0">{ROLE_LABELS[ws.role]}</span>
                </button>
              );
            })}
            <div className="mt-1 pt-1 border-t border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => {
                  setWsOpen(false);
                  onOpenNewWorkspace();
                }}
                className="w-full px-3 py-2 text-left text-xs font-medium text-[#1E40AF] dark:text-[#60A5FA] hover:bg-slate-50 dark:hover:bg-slate-700/50 inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                New workspace
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            activeView === item.id || (item.id === 'projects' && activeView === 'project_detail');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-[13.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#1E40AF]/10 text-[#1E40AF] dark:bg-[#3B82F6]/15 dark:text-[#60A5FA]'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {canToggleClientPreview && (
          <div className="pt-4 mt-4 border-t border-slate-200/80 dark:border-slate-800/80">
            <button
              type="button"
              onClick={onToggleClientPreview}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                clientPreview
                  ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                <Eye className="w-4 h-4 shrink-0" />
                <span>{clientPreview ? 'Exit Client View' : 'Client View'}</span>
              </span>
            </button>
          </div>
        )}
      </nav>

      {/* Account Footer */}
      <div className="p-3 border-t border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <Avatar name={userDisplayName} src={userPhotoURL} size="md" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              {userDisplayName}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {isClientMode ? 'Client View' : ROLE_LABELS[currentRole]}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          title="Sign out"
          aria-label="Sign out"
          className="p-2 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 h-screen sticky top-0 z-20">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[270px] max-w-[85vw] h-full z-10 shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
