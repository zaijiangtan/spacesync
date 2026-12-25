import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CalendarRange, Clock, Plus, ShieldCheck } from 'lucide-react';
import { calculateOverviewMetrics } from '@/lib/stats';
import { formatReadableDate, shiftDate } from '@/lib/time';
import { useSpaceStore } from '@/store/useSpaceStore';
import type { Room } from '@/types/domain';
import { RoomCard } from '@/components/rooms/RoomCard';
import { RoomFilterBar, type RoomFilterValue } from '@/components/rooms/RoomFilterBar';
import { BookingModal } from '@/components/reservations/BookingModal';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState, SkeletonCard } from '@/components/ui/Feedback';

const INITIAL_FILTER: RoomFilterValue = {
  keyword: '',
  building: 'all',
  category: 'all',
  minCapacity: 0,
  onlyAvailable: false,
};

export function ExplorePage() {
  const rooms = useSpaceStore((s) => s.rooms);
  const reservations = useSpaceStore((s) => s.reservations);
  const selectedDate = useSpaceStore((s) => s.selectedDate);
  const setSelectedDate = useSpaceStore((s) => s.setSelectedDate);
  const isLoading = useSpaceStore((s) => s.isLoading);
  const error = useSpaceStore((s) => s.error);
  const refreshData = useSpaceStore((s) => s.refreshData);

  const [filter, setFilter] = useState<RoomFilterValue>(INITIAL_FILTER);
  const [bookingRoomId, setBookingRoomId] = useState<string | null>(null);

  const buildings = useMemo(() => Array.from(new Set(rooms.map((r) => r.building))), [rooms]);

  const metrics = useMemo(
    () => calculateOverviewMetrics(rooms, reservations, selectedDate),
    [rooms, reservations, selectedDate],
  );

  const filteredRooms = useMemo(() => {
    const kw = filter.keyword.trim().toLowerCase();
    return rooms.filter((room) => {
      if (filter.building !== 'all' && room.building !== filter.building) return false;
      if (filter.category !== 'all' && room.category !== filter.category) return false;
      if (filter.minCapacity > 0 && room.capacity < filter.minCapacity) return false;
      if (filter.onlyAvailable && room.status !== 'available') return false;
      if (kw) {
        const haystack = [room.code, room.name, room.building, room.description, ...room.equipment]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(kw)) return false;
      }
      return true;
    });
  }, [rooms, filter]);

  const handleQuickBook = (room: Room) => {
    setBookingRoomId(room.id);
  };

  return (
    <div className="space-y-6">
      {/* Hero header */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
            校园空间调度台
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            场地广场与即时预约
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
            所有预约围绕「场地 ×
            半小时时间槽」执行实时冲突检测，紧邻边界不误报，冲突时自动推荐空闲时段。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setSelectedDate(shiftDate(selectedDate, -1))}
              className="rounded-lg px-2 py-1.5 text-xs text-slate-600 hover:bg-white hover:text-slate-900"
              aria-label="前一天"
            >
              ‹
            </button>
            <span className="px-2.5 text-xs font-semibold text-slate-800 tabular-nums">
              {formatReadableDate(selectedDate)}
            </span>
            <button
              type="button"
              onClick={() => setSelectedDate(shiftDate(selectedDate, 1))}
              className="rounded-lg px-2 py-1.5 text-xs text-slate-600 hover:bg-white hover:text-slate-900"
              aria-label="后一天"
            >
              ›
            </button>
          </div>
          <Link
            to="/timeline"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <CalendarRange className="h-4 w-4 text-indigo-600" />
            横向对比
          </Link>
          <Button
            onClick={() => {
              const firstAvailable = rooms.find((r) => r.status === 'available');
              setBookingRoomId(firstAvailable?.id ?? rooms[0]?.id ?? '');
            }}
          >
            <Plus className="h-4 w-4" />
            新建预约
          </Button>
        </div>
      </section>

      {/* Overview KPIs */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>开放可用场地</span>
            <Building2 className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {metrics.availableRooms}
            <span className="ml-1 text-xs font-normal text-slate-400">/ {metrics.totalRooms}</span>
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>当日有效占位</span>
            <CalendarRange className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {metrics.activeDayBookings}
            <span className="ml-1 text-xs font-normal text-slate-400">条</span>
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>待管理员审批</span>
            <ShieldCheck className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {metrics.pendingCount}
            <span className="ml-1 text-xs font-normal text-slate-400">条</span>
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>当日平均使用率</span>
            <Clock className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {metrics.avgUtilization}%
          </p>
        </Card>
      </section>

      <RoomFilterBar
        value={filter}
        buildings={buildings}
        onChange={setFilter}
        onReset={() => setFilter(INITIAL_FILTER)}
        totalMatched={filteredRooms.length}
      />

      {error ? (
        <ErrorState message={error} onRetry={() => void refreshData()} />
      ) : isLoading && rooms.length === 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : filteredRooms.length === 0 ? (
        <EmptyState
          title="没有找到匹配的场地"
          description="请放宽搜索关键词、容量或楼宇筛选条件后重试。"
          action={
            <Button variant="secondary" size="sm" onClick={() => setFilter(INITIAL_FILTER)}>
              清空筛选条件
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredRooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              dayReservations={reservations.filter(
                (res) => res.roomId === room.id && res.date === selectedDate,
              )}
              onQuickBook={handleQuickBook}
            />
          ))}
        </div>
      )}

      <BookingModal
        open={bookingRoomId !== null}
        onClose={() => setBookingRoomId(null)}
        defaultRoomId={bookingRoomId ?? undefined}
        defaultDate={selectedDate}
      />
    </div>
  );
}
