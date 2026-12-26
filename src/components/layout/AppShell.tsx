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
  { to: '/admin', label: '场地管理', end: false, adminOnly: true },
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
    <div className="flex min-h-screen flex-col text-[#1f242d]">
      {/* Refined SZU-inspired white header with delicate crimson top accent */}
      <header className="sticky top-0 z-40 border-b border-[#e8e5df] bg-white/95 shadow-[0_1px_12px_rgba(31,36,45,0.04)] backdrop-blur-md">
        <div className="h-[2px] w-full bg-gradient-to-r from-[#9a1647] via-[#b8285b] to-[#c89b3c]" />
        <div className="mx-auto flex h-[60px] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#9a1647]/30 bg-[#fcf4f7] text-[#9a1647]">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect x="4" y="6" width="16" height="2.4" rx="1" fill="currentColor" />
                  <rect x="4" y="10.8" width="10" height="2.4" rx="1" fill="currentColor" />
                  <rect x="16" y="10.8" width="4" height="2.4" rx="1" fill="#c89b3c" />
                  <rect
                    x="4"
                    y="15.6"
                    width="13"
                    height="2.4"
                    rx="1"
                    fill="currentColor"
                    opacity="0.55"
                  />
                </svg>
              </span>
              <div className="leading-tight">
                <span className="block text-[15px] font-bold tracking-wide text-[#1f242d]">
                  SpaceSync
                </span>
                <span className="hidden text-[10px] tracking-[0.12em] text-[#78716c] sm:block">
                  校园场地预约
                </span>
              </div>
            </Link>

            <nav className="hidden h-[60px] items-center gap-1 md:flex" aria-label="主导航">
              {navItems.map(({ to, label, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'relative inline-flex h-[60px] items-center px-3.5 text-[13.5px] font-medium transition-colors',
                      isActive ? 'text-[#9a1647]' : 'text-[#44403c] hover:text-[#9a1647]',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span>{label}</span>
                      {isActive && (
                        <span className="absolute right-3 bottom-0 left-3 h-[2px] rounded-t-full bg-[#9a1647]" />
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {faultInjection && (
              <span className="hidden items-center gap-1 rounded-[2px] bg-[#fcf4f7] px-2 py-1 text-[11px] font-medium text-[#9a1647] ring-1 ring-[#ebd2db] sm:inline-flex">
                <ShieldAlert className="h-3 w-3" />
                异常模拟开启
              </span>
            )}

            <span
              className="hidden items-center gap-1.5 text-xs text-[#78716c] lg:inline-flex tabular-nums"
              title="当前系统时间"
            >
              <Clock className="h-3.5 w-3.5 text-[#9a1647]/65" aria-hidden="true" />
              {demoDate.slice(5)} {demoTime}
            </span>

            {/* Account menu */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                className="inline-flex h-8.5 items-center gap-2 rounded-[3px] border border-[#e5e2dc] bg-white px-2.5 text-xs font-medium text-[#1f242d] transition-colors hover:border-[#9a1647]/50"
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
                <ChevronDown className="h-3.5 w-3.5 text-[#78716c]" />
              </button>

              {accountMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-64 overflow-hidden rounded-[4px] border border-[#e8e5df] border-t-2 border-t-[#9a1647] bg-white shadow-[0_14px_32px_rgba(31,36,45,0.1)]">
                  <div className="border-b border-[#f1efeb] px-3.5 py-2.5">
                    <p className="text-xs font-semibold text-[#1f242d]">{currentUser.name}</p>
                    <p className="text-[11px] text-[#78716c]">
                      {currentUser.department} · {isAdmin ? '场地管理员' : '普通用户'}
                    </p>
                  </div>

                  <div className="p-1.5">
                    <p className="px-2 py-1 text-[11px] font-medium text-[#a8a29e]">切换体验账号</p>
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
                              ? 'bg-[#fcf4f7] text-[#9a1647]'
                              : 'text-[#44403c] hover:bg-[#faf9f7]',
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
                              <span className="text-[10px] text-[#a8a29e]">
                                {user.role === 'admin' ? '管理员' : '学生'}
                              </span>
                            </span>
                          </span>
                          {active && <Check className="h-3.5 w-3.5 text-[#9a1647]" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="border-t border-[#f1efeb] p-1.5">
                    <button
                      type="button"
                      onClick={() => setShowTools((prev) => !prev)}
                      className="flex w-full items-center justify-between rounded-[3px] px-2 py-1.5 text-xs text-[#57534e] hover:bg-[#faf9f7] hover:text-[#9a1647]"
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
                      <div className="mt-1 space-y-1.5 rounded-[3px] bg-[#faf9f7] p-2 text-xs">
                        <p className="text-[11px] text-[#78716c] tabular-nums">
                          当前时间：{demoDate} {demoTime}
                        </p>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => void advanceDemoTime(10)}
                            className="flex items-center justify-center gap-1 rounded-[3px] bg-white px-2 py-1.5 text-[#44403c] ring-1 ring-[#e5e2dc] hover:border-[#9a1647] hover:text-[#9a1647]"
                          >
                            <FastForward className="h-3 w-3" />
                            +10 分钟
                          </button>
                          <button
                            type="button"
                            onClick={() => void advanceDemoTime(30)}
                            className="flex items-center justify-center gap-1 rounded-[3px] bg-white px-2 py-1.5 text-[#44403c] ring-1 ring-[#e5e2dc] hover:border-[#9a1647] hover:text-[#9a1647]"
                          >
                            <FastForward className="h-3 w-3" />
                            +30 分钟
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleFaultInjection(!faultInjection)}
                          className={cn(
                            'flex w-full items-center gap-1.5 rounded-[3px] px-2.5 py-1.5 text-left ring-1',
                            faultInjection
                              ? 'bg-[#fcf4f7] text-[#9a1647] ring-[#ebd2db]'
                              : 'bg-white text-[#44403c] ring-[#e5e2dc] hover:text-[#9a1647]',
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
                          className="flex w-full items-center gap-1.5 rounded-[3px] bg-white px-2.5 py-1.5 text-left text-[#44403c] ring-1 ring-[#e5e2dc] hover:text-[#9a1647]"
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
              className="rounded-[3px] p-1.5 text-[#44403c] hover:bg-stone-100 md:hidden"
              aria-label="切换移动导航菜单"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileMenuOpen && (
          <nav
            className="border-t border-[#e8e5df] bg-white px-4 py-2 md:hidden"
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
                        ? 'bg-[#fcf4f7] text-[#9a1647]'
                        : 'text-[#44403c] hover:bg-[#faf9f7]',
                    )
                  }
                >
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6">{children}</main>

      {/* Light, airy architectural footer with thin crimson-gold signature rule */}
      <footer className="mt-14 border-t border-[#e8e5df] bg-white/90">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className="h-7 w-[2px] bg-gradient-to-b from-[#9a1647] to-[#c89b3c]" />
              <div>
                <p className="text-sm font-semibold tracking-wide text-[#1f242d]">
                  SpaceSync · 校园场地预约
                </p>
                <p className="mt-0.5 text-xs text-[#78716c]">
                  开放时间 08:00–22:00 · 支持预约 3 天内时段 · 开始后 15 分钟内请完成现场签到
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-5 text-xs text-[#57534e]">
              <Link to="/" className="transition-colors hover:text-[#9a1647]">
                场地预约
              </Link>
              <Link to="/timeline" className="transition-colors hover:text-[#9a1647]">
                日程总览
              </Link>
              <Link to="/bookings" className="transition-colors hover:text-[#9a1647]">
                我的预约
              </Link>
              <span className="hidden h-3 w-px bg-[#e5e2dc] sm:inline-block" />
              <span className="tracking-[0.2em] text-[#a8a29e]">自立 · 自律 · 自强</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
