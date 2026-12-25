import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  Clock,
  FastForward,
  Menu,
  RotateCcw,
  ShieldAlert,
  Wrench,
  X,
} from 'lucide-react';
import { MOCK_USERS } from '@/config/rules';
import { useSpaceStore } from '@/store/useSpaceStore';
import { cn } from '@/lib/cn';

const BASE_NAV_ITEMS = [
  { to: '/', label: '场地预约', end: true, adminOnly: false },
  { to: '/timeline', label: '日程总览', end: false, adminOnly: false },
  { to: '/bookings', label: '我的预约', end: false, adminOnly: false },
  { to: '/admin', label: '审批管理', end: false, adminOnly: true },
];

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [showTools, setShowTools] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const location = useLocation();
  const navigate = useNavigate();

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

  const isAdmin = currentUser.role === 'admin';
  const navItems = BASE_NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    }
    if (accountMenuOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [accountMenuOpen]);

  const handleSwitchUser = (userId: string) => {
    const next = MOCK_USERS.find((u) => u.id === userId);
    setCurrentUser(userId);
    setAccountMenuOpen(false);
    // 管理员切回普通用户时若停留在管理页，自动返回场地预约首页
    if (next && next.role !== 'admin' && location.pathname.startsWith('/admin')) {
      navigate('/', { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-zinc-900 flex flex-col">
      <header className="sticky top-0 z-40 border-b border-[#E5E5E0] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-7">
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-zinc-900 text-white">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="3" rx="1.5" fill="currentColor" />
                  <rect x="3" y="10.5" width="11" height="3" rx="1.5" fill="currentColor" />
                  <rect x="16" y="10.5" width="5" height="3" rx="1.5" fill="#10B981" />
                  <rect x="3" y="16" width="14" height="3" rx="1.5" fill="#A1A1AA" />
                </svg>
              </span>
              <span className="text-[15px] font-semibold tracking-tight text-zinc-900">
                SpaceSync
              </span>
              <span className="hidden h-3.5 w-px bg-zinc-200 sm:block" />
              <span className="hidden text-xs text-zinc-500 sm:block">校园场地预约</span>
            </Link>

            <nav className="hidden h-14 items-center gap-1 md:flex" aria-label="主导航">
              {navItems.map(({ to, label, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'relative inline-flex h-14 items-center gap-1.5 px-3 text-[13px] font-medium transition-colors',
                      isActive ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-900',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span>{label}</span>
                      {to === '/admin' && pendingCount > 0 && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-amber-800 tabular-nums">
                          {pendingCount}
                        </span>
                      )}
                      {isActive && (
                        <span className="absolute right-2 bottom-0 left-2 h-[2px] rounded-t-full bg-zinc-900" />
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            {faultInjection && (
              <span className="hidden items-center gap-1 rounded-md bg-rose-50 px-2 py-1 text-[11px] font-medium text-rose-700 ring-1 ring-rose-200 sm:inline-flex">
                <ShieldAlert className="h-3 w-3" />
                异常模拟开启
              </span>
            )}

            <span
              className="hidden items-center gap-1.5 text-xs text-zinc-500 lg:inline-flex tabular-nums"
              title="当前系统时间"
            >
              <Clock className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
              {demoDate.slice(5)} {demoTime}
            </span>

            {/* Account dropdown */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                className="inline-flex h-8 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-50"
                aria-expanded={accountMenuOpen}
                aria-label="打开账号与设置菜单"
              >
                <span
                  className={cn(
                    'flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold text-white',
                    currentUser.avatarColor,
                  )}
                >
                  {currentUser.name.slice(0, 1)}
                </span>
                <span className="hidden sm:inline">{currentUser.name}</span>
                <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
              </button>

              {accountMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-xl border border-[#E5E5E0] bg-white shadow-lg">
                  <div className="border-b border-zinc-100 px-3.5 py-2.5">
                    <p className="text-xs font-semibold text-zinc-900">{currentUser.name}</p>
                    <p className="text-[11px] text-zinc-500">
                      {currentUser.department} · {isAdmin ? '场地管理员' : '普通用户'}
                    </p>
                  </div>

                  <div className="p-1.5">
                    <p className="px-2 py-1 text-[11px] font-medium text-zinc-400">切换体验账号</p>
                    {MOCK_USERS.map((user) => {
                      const active = user.id === currentUser.id;
                      return (
                        <button
                          key={user.id}
                          type="button"
                          onClick={() => handleSwitchUser(user.id)}
                          className={cn(
                            'flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs transition-colors',
                            active ? 'bg-zinc-100 text-zinc-900' : 'text-zinc-700 hover:bg-zinc-50',
                          )}
                        >
                          <span className="flex items-center gap-2">
                            <span
                              className={cn(
                                'flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold text-white',
                                user.avatarColor,
                              )}
                            >
                              {user.name.slice(0, 1)}
                            </span>
                            <span>
                              <span className="block font-medium leading-tight">{user.name}</span>
                              <span className="text-[10px] text-zinc-400">
                                {user.role === 'admin' ? '管理员' : '学生'}
                              </span>
                            </span>
                          </span>
                          {active && <Check className="h-3.5 w-3.5 text-zinc-700" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="border-t border-zinc-100 p-1.5">
                    <button
                      type="button"
                      onClick={() => setShowTools((prev) => !prev)}
                      className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-xs text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Wrench className="h-3.5 w-3.5 text-zinc-400" />
                        时间与异常测试
                      </span>
                      <ChevronDown
                        className={cn(
                          'h-3.5 w-3.5 text-zinc-400 transition-transform',
                          showTools && 'rotate-180',
                        )}
                      />
                    </button>

                    {showTools && (
                      <div className="mt-1 space-y-1 rounded-lg bg-zinc-50 p-2 text-xs">
                        <p className="text-[11px] text-zinc-500 tabular-nums">
                          当前时间：{demoDate} {demoTime}
                        </p>
                        <button
                          type="button"
                          onClick={() => void advanceDemoTime(30)}
                          className="flex w-full items-center gap-1.5 rounded-md bg-white px-2.5 py-1.5 text-left text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-100"
                        >
                          <FastForward className="h-3.5 w-3.5 text-zinc-500" />
                          快进 30 分钟
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFaultInjection(!faultInjection)}
                          className={cn(
                            'flex w-full items-center gap-1.5 rounded-md px-2.5 py-1.5 text-left ring-1',
                            faultInjection
                              ? 'bg-rose-50 text-rose-700 ring-rose-200 hover:bg-rose-100'
                              : 'bg-white text-zinc-700 ring-zinc-200 hover:bg-zinc-100',
                          )}
                        >
                          <ShieldAlert className="h-3.5 w-3.5" />
                          {faultInjection ? '关闭网络异常模拟' : '模拟网络异常（500）'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void resetDemoData();
                            setAccountMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-1.5 rounded-md bg-white px-2.5 py-1.5 text-left text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-100"
                        >
                          <RotateCcw className="h-3.5 w-3.5 text-zinc-500" />
                          重置初始数据
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="rounded-lg p-1.5 text-zinc-600 hover:bg-zinc-100 md:hidden"
              aria-label="切换移动导航菜单"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileMenuOpen && (
          <nav
            className="border-t border-[#E5E5E0] bg-white px-4 py-2 md:hidden"
            aria-label="移动端主导航"
          >
            <div className="flex flex-col gap-0.5">
              {navItems.map(({ to, label, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium',
                      isActive ? 'bg-zinc-100 text-zinc-900' : 'text-zinc-600 hover:bg-zinc-50',
                    )
                  }
                >
                  <span>{label}</span>
                  {to === '/admin' && pendingCount > 0 && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800">
                      {pendingCount}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">{children}</main>

      <footer className="mt-10 border-t border-[#E5E5E0] bg-white/70">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-1.5 px-4 py-4 text-xs text-zinc-500 sm:flex-row sm:items-center sm:px-6">
          <p>SpaceSync · 校园场地预约</p>
          <p>开放时间 08:00–22:00 · 请在预约开始后 15 分钟内完成签到</p>
        </div>
      </footer>
    </div>
  );
}
