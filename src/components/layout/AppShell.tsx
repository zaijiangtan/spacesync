import { useState, type ReactNode } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  Building2,
  CalendarClock,
  CalendarRange,
  Clock,
  FastForward,
  Menu,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { MOCK_USERS } from '@/config/rules';
import { useSpaceStore } from '@/store/useSpaceStore';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/Button';

const NAV_ITEMS = [
  { to: '/', label: '场地广场', icon: Building2, end: true },
  { to: '/timeline', label: '对比时间轴', icon: CalendarRange, end: false },
  { to: '/bookings', label: '我的预约', icon: CalendarClock, end: false },
  { to: '/admin', label: '审批与看板', icon: ShieldCheck, end: false },
];

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoPanelOpen, setDemoPanelOpen] = useState(false);

  const currentUser = useSpaceStore((s) => s.currentUser);
  const setCurrentUser = useSpaceStore((s) => s.setCurrentUser);
  const demoDate = useSpaceStore((s) => s.demoDate);
  const demoTime = useSpaceStore((s) => s.demoTime);
  const faultInjection = useSpaceStore((s) => s.faultInjection);
  const toggleFaultInjection = useSpaceStore((s) => s.toggleFaultInjection);
  const advanceDemoTime = useSpaceStore((s) => s.advanceDemoTime);
  const resetDemoData = useSpaceStore((s) => s.resetDemoData);
  const pendingCount = useSpaceStore(
    (s) => s.reservations.filter((r) => r.status === 'pending').length,
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
                <CalendarRange className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="leading-tight">
                <span className="block text-sm font-bold tracking-tight text-slate-900">
                  SpaceSync
                </span>
                <span className="hidden text-[11px] text-slate-500 sm:block">
                  校园场地冲突检测预约
                </span>
              </div>
            </Link>

            <nav className="hidden items-center gap-1 md:flex" aria-label="主导航">
              {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                    )
                  }
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                  {to === '/admin' && pendingCount > 0 && (
                    <span className="ml-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 tabular-nums">
                      {pendingCount}
                    </span>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <div
              className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-600 lg:flex tabular-nums"
              title="当前演示基准时间（可在演示工具中调整）"
            >
              <Clock className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
              <span>
                {demoDate} {demoTime}
              </span>
            </div>

            {faultInjection && (
              <span className="hidden items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-medium text-rose-700 sm:inline-flex">
                <ShieldAlert className="h-3.5 w-3.5" />
                故障注入中
              </span>
            )}

            <button
              type="button"
              onClick={() => setDemoPanelOpen((prev) => !prev)}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors',
                demoPanelOpen
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
              )}
              aria-expanded={demoPanelOpen}
              aria-label="打开演示控制工具"
            >
              <span
                className={cn(
                  'flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold text-white',
                  currentUser.avatarColor,
                )}
              >
                {currentUser.name.slice(0, 1)}
              </span>
              <span className="hidden sm:inline">{currentUser.name}</span>
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
              aria-label="切换移动导航菜单"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileMenuOpen && (
          <nav
            className="border-t border-slate-200 bg-white px-4 py-3 md:hidden"
            aria-label="移动端主导航"
          >
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium',
                      isActive
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-700 hover:bg-slate-50',
                    )
                  }
                >
                  <span className="flex items-center gap-2">
                    <Icon className="h-4 w-4" />
                    {label}
                  </span>
                  {to === '/admin' && pendingCount > 0 && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                      {pendingCount} 待审
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          </nav>
        )}

        {/* Demo Control Popover Bar */}
        {demoPanelOpen && (
          <div className="border-t border-indigo-100 bg-indigo-50/60">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-700">Mock 身份视角：</span>
                {MOCK_USERS.map((user) => (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => setCurrentUser(user.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                      currentUser.id === user.id
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
                    )}
                  >
                    <span>{user.name}</span>
                    <span className="opacity-75">
                      {user.role === 'admin' ? '管理员' : '预约者'}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-600 tabular-nums">
                  演示时钟：
                  <strong className="text-slate-900">
                    {demoDate} {demoTime}
                  </strong>
                </span>
                <Button size="sm" variant="secondary" onClick={() => void advanceDemoTime(30)}>
                  <FastForward className="h-3.5 w-3.5" />
                  快进 +30分
                </Button>
                <Button
                  size="sm"
                  variant={faultInjection ? 'danger' : 'secondary'}
                  onClick={() => toggleFaultInjection(!faultInjection)}
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {faultInjection ? '关闭故障注入' : '模拟接口 500'}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    void resetDemoData();
                    setDemoPanelOpen(false);
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  重置数据
                </Button>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>

      <footer className="mt-12 border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p>SpaceSync · 校园场地冲突检测预约系统（Web 编程期末大作业 · 题目Ⅰ完整型）</p>
          <p>数据基于前端 Mock API 与 localStorage 持久化，支持故障注入与时间推进演示</p>
        </div>
      </footer>
    </div>
  );
}
