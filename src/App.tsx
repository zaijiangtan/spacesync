import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { useSpaceStore } from '@/store/useSpaceStore';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { ToastContainer } from '@/components/ui/ToastContainer';
import { ExplorePage } from '@/pages/ExplorePage';
import { RoomDetailPage } from '@/pages/RoomDetailPage';
import { TimelinePage } from '@/pages/TimelinePage';
import { MyBookingsPage } from '@/pages/MyBookingsPage';
import { EmptyState, SkeletonCard } from '@/components/ui/Feedback';

const AdminDashboardPage = lazy(() =>
  import('@/pages/AdminDashboardPage').then((mod) => ({ default: mod.AdminDashboardPage })),
);

function NotFoundPage() {
  return (
    <EmptyState
      title="页面不存在（404）"
      description="你访问的地址未匹配任何路由，请返回场地广场继续操作。"
      action={
        <Link
          to="/"
          className="inline-flex h-8 items-center rounded-[3px] bg-[#9a1647] px-3 text-xs font-medium text-white hover:bg-[#83113b]"
        >
          回到首页
        </Link>
      }
    />
  );
}

export default function App() {
  const initialize = useSpaceStore((s) => s.initialize);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  return (
    <ErrorBoundary>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <AppShell>
          <Routes>
            <Route path="/" element={<ExplorePage />} />
            <Route path="/rooms/:id" element={<RoomDetailPage />} />
            <Route path="/timeline" element={<TimelinePage />} />
            <Route path="/bookings" element={<MyBookingsPage />} />
            <Route
              path="/admin"
              element={
                <Suspense
                  fallback={
                    <div className="grid gap-4 md:grid-cols-2">
                      <SkeletonCard />
                      <SkeletonCard />
                    </div>
                  }
                >
                  <AdminDashboardPage />
                </Suspense>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AppShell>
        <ToastContainer />
      </BrowserRouter>
    </ErrorBoundary>
  );
}
