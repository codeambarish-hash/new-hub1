import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ListTodo,
  CheckSquare,
  Users,
  UserPlus,
  Wallet,
  Settings,
  ChevronsUpDown,
  Plus,
  LogIn,
  Menu,
  X,
  LogOut,
  Layers,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Avatar, formatCode } from './ui';

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    currentUser,
    activeTeam,
    activeMembership,
    userTeams,
    state,
    selectTeam,
    signOut,
  } = useApp();
  const navigate = useNavigate();
  const [teamMenuOpen, setTeamMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const openTodoCount = activeTeam
    ? state.todos.filter((t) => t.teamId === activeTeam.id && !t.completed).length
    : 0;
  const openTaskCount = activeTeam
    ? state.tasks.filter((t) => t.teamId === activeTeam.id && t.status !== 'done').length
    : 0;
  const pendingReqCount = activeTeam
    ? state.joinRequests.filter((r) => r.teamId === activeTeam.id && r.status === 'pending').length
    : 0;

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/todos', label: 'To-Do List', icon: ListTodo, badge: openTodoCount },
    { to: '/tasks', label: 'Tasks', icon: CheckSquare, badge: openTaskCount },
    { to: '/team', label: 'Team', icon: Users, badge: pendingReqCount || undefined },
    { to: '/team/invite', label: 'Invite', icon: UserPlus },
    { to: '/payments', label: 'Payments', icon: Wallet },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const handleSignOut = () => {
    signOut();
    navigate('/auth');
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 min-h-screen sticky top-0 h-screen justify-between p-4">
        <div className="flex flex-col gap-6 overflow-y-auto">
          {/* Brand */}
          <div className="flex items-center gap-2.5 px-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" aria-hidden="true" />
            </div>
            <span className="font-display font-bold text-base tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
              Team Hub
            </span>
          </div>

          {/* Active Team Switcher */}
          {activeTeam && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setTeamMenuOpen((v) => !v)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 px-3 py-2.5 flex items-center justify-between gap-2 text-left hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
                aria-expanded={teamMenuOpen}
                aria-label="Switch team"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {activeTeam.name}
                  </p>
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    Code {formatCode(activeTeam.code)}
                  </p>
                </div>
                <ChevronsUpDown className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              </button>

              {teamMenuOpen && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-30 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg p-1.5 flex flex-col gap-0.5">
                  <span className="px-2 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Your workspaces
                  </span>
                  {userTeams.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        selectTeam(t.id);
                        setTeamMenuOpen(false);
                      }}
                      className={`w-full px-2.5 py-2 rounded-lg text-left text-sm flex items-center justify-between gap-2 cursor-pointer ${
                        t.id === activeTeam.id
                          ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 font-medium'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="truncate">{t.name}</span>
                      <span className="font-mono text-xs opacity-70 tabular-nums">{t.code}</span>
                    </button>
                  ))}
                  <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                  <button
                    type="button"
                    onClick={() => {
                      setTeamMenuOpen(false);
                      navigate('/teams/new');
                    }}
                    className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Create new team</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTeamMenuOpen(false);
                      navigate('/teams/join');
                    }}
                    className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Join with 6-digit code</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Navigation */}
          <nav aria-label="Workspace navigation" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/team'}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                    }`
                  }
                >
                  <span className="flex items-center gap-2.5 whitespace-nowrap">
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Profile Footer */}
        {currentUser && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar name={currentUser.name} initials={currentUser.avatarInitials} size="md" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                  {currentUser.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 capitalize truncate">
                  {activeMembership?.role || 'Local profile'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              title="Sign out"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </aside>

      {/* Mobile Compact Header */}
      <header className="lg:hidden sticky top-0 z-20 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-md bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <span className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
            {activeTeam?.name || 'Team Hub'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-label="Open menu"
          className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>
      </header>

      {/* Main Content Viewport */}
      <main className="flex-1 min-w-0 pb-20 lg:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">{children}</div>
      </main>

      {/* Mobile Bottom Navigation (Dashboard, To-Do, Tasks, More) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-20 h-15 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 grid grid-cols-4"
      >
        {[
          { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { to: '/todos', label: 'To-Do', icon: ListTodo },
          { to: '/tasks', label: 'Tasks', icon: CheckSquare },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  isActive
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`
              }
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 cursor-pointer"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More Drawer */}
      {moreOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="More navigation"
          className="lg:hidden fixed inset-0 z-40 bg-slate-950/60 flex justify-end"
        >
          <div className="w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full p-5 flex flex-col justify-between shadow-xl">
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-base">Workspace Menu</span>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  aria-label="Close menu"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-col gap-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/team'}
                      onClick={() => setMoreOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                          isActive
                            ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-4 flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    navigate('/teams/new');
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Create new team</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    navigate('/teams/join');
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>Join team with code</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                handleSignOut();
              }}
              className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
