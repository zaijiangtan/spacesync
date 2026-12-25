import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { calculateOverviewMetrics } from '@/lib/stats';
import { formatReadableDate, shiftDate } from '@/lib/time';
import { useSpaceStore } from '@/store/useSpaceStore';
import type { Room } from '@/types/domain';
import { RoomCard } from '@/components/rooms/RoomCard';
import { RoomFilterBar, type RoomFilterValue } from '@/components/rooms/RoomFilterBar';
import { BookingModal } from '@/components/reservations/BookingModal';
import { Button } from '@/components/ui/Button';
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
  const currentUser = useSpaceStore((s) => s.currentUser);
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
    <div className="space-y-5">
      {/* Clean, flat page header */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="flex items-center gap-2.5 text-[22px] font-semibold tracking-tight text-[#111111]">
            <span className="h-5 w-[3px] bg-[#930a41]" aria-hidden="true" />
            场地预约
          </h1>
          <p className="mt-1 text-sm text-[#666666]">
            查看各教学楼场地空闲时段，按需选择时间发起预约。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex h-9 items-center rounded-[3px] border border-[#e0e0e0] bg-white px-0.5">
            <button
              type="button"
              onClick={() => setSelectedDate(shiftDate(selectedDate, -1))}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] text-[#666666] hover:bg-[#fdf2f6] hover:text-[#930a41]"
              aria-label="前一天"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2.5 text-xs font-medium text-[#222222] tabular-nums">
              {formatReadableDate(selectedDate)}
            </span>
            <button
              type="button"
              onClick={() => setSelectedDate(shiftDate(selectedDate, 1))}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] text-[#666666] hover:bg-[#fdf2f6] hover:text-[#930a41]"
              aria-label="后一天"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <Link
            to="/timeline"
            className="inline-flex h-9 items-center rounded-[3px] border border-[#dcdcdc] bg-white px-3 text-xs font-medium text-[#333333] hover:border-[#930a41]/60 hover:text-[#930a41]"
          >
            日程总览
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

      {/* SZU-style editorial stat strip with crimson top accent & Georgia numerals */}
      <section className="grid grid-cols-2 divide-y divide-[#efefef] overflow-hidden rounded-[2px] border border-[#e5e5e5] border-t-2 border-t-[#930a41] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="px-5 py-3.5">
          <p className="text-[11px] text-[#666666]">可预约场地</p>
          <p className="font-editorial mt-1 text-2xl font-bold text-[#930a41] tabular-nums">
            {metrics.availableRooms}
            <span className="ml-1 font-sans text-xs font-normal text-[#888888]">
              / {metrics.totalRooms}
            </span>
          </p>
        </div>
        <div className="px-5 py-3.5">
          <p className="text-[11px] text-[#666666]">当日已约段数</p>
          <p className="font-editorial mt-1 text-2xl font-bold text-[#222222] tabular-nums">
            {metrics.activeDayBookings}
          </p>
        </div>
        <div className="px-5 py-3.5">
          <p className="text-[11px] text-[#666666]">平均占用率</p>
          <p className="font-editorial mt-1 text-2xl font-bold text-[#0a50a7] tabular-nums">
            {metrics.avgUtilization}%
          </p>
        </div>
        <div className="px-5 py-3.5">
          <p className="text-[11px] text-[#666666]">
            {currentUser.role === 'admin' ? '待审核申请' : '我的进行中预约'}
          </p>
          <p className="font-editorial mt-1 text-2xl font-bold text-[#ce9c44] tabular-nums">
            {currentUser.role === 'admin'
              ? metrics.pendingCount
              : reservations.filter(
                  (r) =>
                    r.userId === currentUser.id &&
                    (r.status === 'pending' ||
                      r.status === 'approved' ||
                      r.status === 'checked_in'),
                ).length}
          </p>
        </div>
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
          title="没有符合条件的场地"
          description="试试放宽搜索词、楼宇或人数限制。"
          action={
            <Button variant="secondary" size="sm" onClick={() => setFilter(INITIAL_FILTER)}>
              重置筛选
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
              viewerUserId={currentUser.id}
              viewerIsAdmin={currentUser.role === 'admin'}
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
