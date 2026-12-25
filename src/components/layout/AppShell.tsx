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
    if (next && next.role !== 'admin' && location.pathname.startsWith('/admin')) {
      navigate('/', { replace: true });
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f6f6f5] text-[#222222]">
      {/* SZU-style authoritative white header with crimson seal & subtle shadow */}
      <header className="sticky top-0 z-40 border-b border-[#e5e5e5] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.05)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#930a41] bg-[#fdf2f6] text-[#930a41]">
                <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect x="4" y="6" width="16" height="2.4" rx="1" fill="currentColor" />
                  <rect x="4" y="10.8" width="10" height="2.4" rx="1" fill="currentColor" />
                  <rect x="16" y="10.8" width="4" height="2.4" rx="1" fill="#ce9c44" />
                  <rect
                    x="4"
                    y="15.6"
                    width="13"
                    height="2.4"
                    rx="1"
                    fill="currentColor"
                    opacity="0.65"
                  />
                </svg>
              </span>
              <div className="leading-tight">
                <span className="block text-[16px] font-bold tracking-wide text-[#111111]">
                  SpaceSync
                </span>
                <span className="hidden text-[11px] tracking-wider text-[#666666] sm:block">
                  校园场地预约
                </span>
              </div>
            </Link>

            <nav className="hidden h-16 items-center gap-2 md:flex" aria-label="主导航">
              {navItems.map(({ to, label, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'relative inline-flex h-16 items-center gap-1.5 px-3 text-[14px] font-medium transition-colors',
                      isActive ? 'text-[#930a41]' : 'text-[#222222] hover:text-[#930a41]',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span>{label}</span>
                      {to === '/admin' && pendingCount > 0 && (
                        <span className="rounded-[2px] bg-[#ce9c44] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white tabular-nums">
                          {pendingCount}
                        </span>
                      )}
                      {isActive && (
                        <span className="absolute right-2 bottom-0 left-2 h-[2px] bg-[#930a41]" />
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {faultInjection && (
              <span className="hidden items-center gap-1 rounded-[2px] bg-[#fdf2f6] px-2 py-1 text-[11px] font-medium text-[#930a41] ring-1 ring-[#e7bfd0] sm:inline-flex">
                <ShieldAlert className="h-3 w-3" />
                异常模拟开启
              </span>
            )}

            <span
              className="hidden items-center gap-1.5 text-xs text-[#666666] lg:inline-flex tabular-nums"
              title="当前系统时间"
            >
              <Clock className="h-3.5 w-3.5 text-[#930a41]/70" aria-hidden="true" />
              {demoDate.slice(5)} {demoTime}
            </span>

            {/* Account menu */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                className="inline-flex h-9 items-center gap-2 rounded-[3px] border border-[#e0e0e0] bg-white px-2.5 text-xs font-medium text-[#222222] transition-colors hover:border-[#930a41]/60"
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
                <ChevronDown className="h-3.5 w-3.5 text-[#777777]" />
              </button>

              {accountMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-64 overflow-hidden rounded-[4px] border border-[#e5e5e5] border-t-2 border-t-[#930a41] bg-white shadow-[0_10px_28px_rgba(0,0,0,0.12)]">
                  <div className="border-b border-[#f0f0f0] px-3.5 py-2.5">
                    <p className="text-xs font-semibold text-[#111111]">{currentUser.name}</p>
                    <p className="text-[11px] text-[#666666]">
                      {currentUser.department} · {isAdmin ? '场地管理员' : '普通用户'}
                    </p>
                  </div>

                  <div className="p-1.5">
                    <p className="px-2 py-1 text-[11px] font-medium text-[#888888]">切换体验账号</p>
                    {MOCK_USERS.map((user) => {
                      const active = user.id === currentUser.id;
                      return (
                        <button
                          key={user.id}
                          type="button"
                          onClick={() => handleSwitchUser(user.id)}
                          className={cn(
                            'flex w-full items-center justify-between rounded-[3px] px-2 py-1.5 text-left text-xs transition-colors',
                            active
                              ? 'bg-[#fdf2f6] text-[#930a41]'
                              : 'text-[#333333] hover:bg-[#f6f6f5]',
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
                              <span className="text-[10px] text-[#888888]">
                                {user.role === 'admin' ? '管理员' : '学生'}
                              </span>
                            </span>
                          </span>
                          {active && <Check className="h-3.5 w-3.5 text-[#930a41]" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="border-t border-[#f0f0f0] p-1.5">
                    <button
                      type="button"
                      onClick={() => setShowTools((prev) => !prev)}
                      className="flex w-full items-center justify-between rounded-[3px] px-2 py-1.5 text-xs text-[#555555] hover:bg-[#f6f6f5] hover:text-[#930a41]"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Wrench className="h-3.5 w-3.5" />
                        时间与异常测试
                      </span>
                      <ChevronDown
                        className={cn(
                          'h-3.5 w-3.5 transition-transform',
                          showTools && 'rotate-180',
                        )}
                      />
                    </button>

                    {showTools && (
                      <div className="mt-1 space-y-1 rounded-[3px] bg-[#f8f8f7] p-2 text-xs">
                        <p className="text-[11px] text-[#666666] tabular-nums">
                          当前时间：{demoDate} {demoTime}
                        </p>
                        <button
                          type="button"
                          onClick={() => void advanceDemoTime(30)}
                          className="flex w-full items-center gap-1.5 rounded-[3px] bg-white px-2.5 py-1.5 text-left text-[#333333] ring-1 ring-[#e0e0e0] hover:border-[#930a41] hover:text-[#930a41]"
                        >
                          <FastForward className="h-3.5 w-3.5" />
                          快进 30 分钟
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFaultInjection(!faultInjection)}
                          className={cn(
                            'flex w-full items-center gap-1.5 rounded-[3px] px-2.5 py-1.5 text-left ring-1',
                            faultInjection
                              ? 'bg-[#fdf2f6] text-[#930a41] ring-[#e7bfd0]'
                              : 'bg-white text-[#333333] ring-[#e0e0e0] hover:text-[#930a41]',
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
                          className="flex w-full items-center gap-1.5 rounded-[3px] bg-white px-2.5 py-1.5 text-left text-[#333333] ring-1 ring-[#e0e0e0] hover:text-[#930a41]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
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
              className="rounded-[3px] p-1.5 text-[#333333] hover:bg-zinc-100 md:hidden"
              aria-label="切换移动导航菜单"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileMenuOpen && (
          <nav
            className="border-t border-[#e5e5e5] bg-white px-4 py-2 md:hidden"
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
                      'flex items-center justify-between rounded-[3px] px-3 py-2 text-sm font-medium',
                      isActive
                        ? 'bg-[#fdf2f6] text-[#930a41]'
                        : 'text-[#333333] hover:bg-[#f6f6f5]',
                    )
                  }
                >
                  <span>{label}</span>
                  {to === '/admin' && pendingCount > 0 && (
                    <span className="rounded-[2px] bg-[#ce9c44] px-1.5 py-0.5 text-[11px] font-semibold text-white">
                      {pendingCount}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6">{children}</main>

      {/* SZU-inspired deep burgundy editorial footer */}
      <footer className="mt-12 bg-[#3b0d20] text-white">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <div className="flex flex-col justify-between gap-4 border-b border-[#a03762]/70 pb-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold tracking-wide text-white">
                SpaceSync · 校园场地预约
              </p>
              <p className="mt-1 text-xs text-[#e6b2c7]">
                开放时间 08:00–22:00 · 请在预约开始后 15 分钟内完成签到
              </p>
            </div>
            <div className="flex flex-wrap gap-5 text-xs text-[#e6b2c7]">
              <Link to="/" className="transition-colors hover:text-white">
                场地预约
              </Link>
              <Link to="/timeline" className="transition-colors hover:text-white">
                日程总览
              </Link>
              <Link to="/bookings" className="transition-colors hover:text-white">
                我的预约
              </Link>
            </div>
          </div>
          <p className="pt-3 text-[11px] text-[#c89daa]">校园公共空间预约服务 · 自立、自律、自强</p>
        </div>
      </footer>
    </div>
  );
}
