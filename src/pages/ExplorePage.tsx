import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { BUSINESS_RULES } from '@/config/rules';
import { countUserActiveBookings, findConflictingReservations } from '@/lib/conflictEngine';
import { calculateOverviewMetrics } from '@/lib/stats';
import { formatReadableDate, parseTimeToMinutes, shiftDate } from '@/lib/time';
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
  slotStart: '',
  slotEnd: '',
};

export function ExplorePage() {
  const rooms = useSpaceStore((s) => s.rooms);
  const reservations = useSpaceStore((s) => s.reservations);
  const currentUser = useSpaceStore((s) => s.currentUser);
  const demoDate = useSpaceStore((s) => s.demoDate);
  const demoTime = useSpaceStore((s) => s.demoTime);
  const selectedDate = useSpaceStore((s) => s.selectedDate);
  const setSelectedDate = useSpaceStore((s) => s.setSelectedDate);
  const maxBookableDate = shiftDate(demoDate, BUSINESS_RULES.MAX_ADVANCE_DAYS - 1);
  const isLoading = useSpaceStore((s) => s.isLoading);
  const error = useSpaceStore((s) => s.error);
  const refreshData = useSpaceStore((s) => s.refreshData);

  const [filter, setFilter] = useState<RoomFilterValue>(INITIAL_FILTER);
  const [bookingRoomId, setBookingRoomId] = useState<string | null>(null);

  // 若切回今天或系统时间推进后，已选目标时段变成过去时间，则自动清除避免筛选出不可约时段
  useEffect(() => {
    if (selectedDate !== demoDate || !filter.slotStart) return;
    const chosenStart = parseTimeToMinutes(filter.slotStart);
    const nowMin = parseTimeToMinutes(demoTime);
    if (chosenStart !== null && nowMin !== null && chosenStart < nowMin) {
      setFilter((prev) => ({ ...prev, slotStart: '', slotEnd: '' }));
    }
  }, [selectedDate, demoDate, demoTime, filter.slotStart]);

  const buildings = useMemo(() => Array.from(new Set(rooms.map((r) => r.building))), [rooms]);

  const metrics = useMemo(
    () => calculateOverviewMetrics(rooms, reservations, selectedDate),
    [rooms, reservations, selectedDate],
  );

  const activeSlotFilter =
    filter.slotStart !== '' && filter.slotEnd !== '' && filter.slotStart < filter.slotEnd;

  const userActiveCount = useMemo(
    () => countUserActiveBookings(reservations, currentUser.id),
    [reservations, currentUser.id],
  );

  const filteredRooms = useMemo(() => {
    const kw = filter.keyword.trim().toLowerCase();
    return rooms.filter((room) => {
      if (filter.building !== 'all' && room.building !== filter.building) return false;
      if (filter.category !== 'all' && room.category !== filter.category) return false;
      if (filter.minCapacity > 0 && room.capacity < filter.minCapacity) return false;
      if (filter.onlyAvailable && room.status !== 'available') return false;
      if (activeSlotFilter) {
        if (room.status !== 'available') return false;
        if (filter.slotStart < room.openTime || filter.slotEnd > room.closeTime) return false;
        const conflicts = findConflictingReservations(
          reservations,
          room.id,
          selectedDate,
          filter.slotStart,
          filter.slotEnd,
        );
        if (conflicts.length > 0) return false;
      }
      if (kw) {
        const haystack = [room.code, room.name, room.building, room.description, ...room.equipment]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(kw)) return false;
      }
      return true;
    });
  }, [rooms, reservations, selectedDate, filter, activeSlotFilter]);

  const handleQuickBook = (room: Room) => {
    setBookingRoomId(room.id);
  };

  return (
    <div className="space-y-6">
      {/* Editorial SZU Lychee-Crimson Architectural Banner + Crisp Overlapping Metric Ribbon */}
      <div>
        <section className="relative overflow-hidden rounded-t-[4px] bg-gradient-to-br from-[#8f1142] via-[#a3194e] to-[#7a0e38] px-6 pt-7 pb-11 text-white sm:px-8">
          {/* Delicate architectural blueprint lines */}
          <svg
            viewBox="0 0 420 180"
            className="pointer-events-none absolute right-0 bottom-0 h-full w-[380px] opacity-[0.14]"
            fill="none"
            aria-hidden="true"
          >
            <path d="M40 180 L40 40 L180 40 L180 180" stroke="#ffffff" strokeWidth="1.2" />
            <path d="M180 90 L310 90 L310 180" stroke="#ffffff" strokeWidth="1.2" />
            <path d="M310 55 L410 55" stroke="#ce9c44" strokeWidth="1.4" />
            <circle
              cx="110"
              cy="110"
              r="42"
              stroke="#ffffff"
              strokeWidth="1.1"
              strokeDasharray="4 4"
            />
            <line x1="0" y1="140" x2="420" y2="140" stroke="#ffffff" strokeWidth="0.9" />
            <rect x="210" y="20" width="76" height="44" stroke="#ce9c44" strokeWidth="1.2" />
          </svg>

          <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-medium tracking-[0.16em] text-[#f4d7e1]">
                <span className="h-[1px] w-5 bg-[#ce9c44]" />
                荔园空间服务
              </div>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">场地预约</h1>
              <p className="mt-1 text-sm text-[#f7e3ea]">
                浏览各教学楼空闲时段，选定时间即可预约生效。
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex h-9 items-center rounded-[3px] border border-white/25 bg-white/10 px-0.5 backdrop-blur-sm">
                <button
                  type="button"
                  disabled={selectedDate <= demoDate}
                  onClick={() => setSelectedDate(shiftDate(selectedDate, -1))}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] text-white/80 hover:bg-white/15 hover:text-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
                  aria-label="前一天"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-2.5 text-xs font-medium text-white tabular-nums">
                  {formatReadableDate(selectedDate)}
                </span>
                <button
                  type="button"
                  disabled={selectedDate >= maxBookableDate}
                  onClick={() => setSelectedDate(shiftDate(selectedDate, 1))}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] text-white/80 hover:bg-white/15 hover:text-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
                  aria-label="后一天"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <Link
                to="/timeline"
                className="inline-flex h-9 items-center rounded-[3px] border border-white/30 bg-white/10 px-3 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20"
              >
                日程总览
              </Link>
              <button
                type="button"
                onClick={() => {
                  const firstAvailable = rooms.find((r) => r.status === 'available');
                  setBookingRoomId(firstAvailable?.id ?? rooms[0]?.id ?? '');
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-[3px] bg-white px-4 text-xs font-semibold text-[#83113b] shadow-sm transition-colors hover:bg-[#fcf4f7]"
              >
                <Plus className="h-3.5 w-3.5" />
                新建预约
              </button>
            </div>
          </div>
        </section>

        {/* Clean overlapping metric ribbon */}
        <section className="relative z-10 mx-3 -mt-6 grid grid-cols-2 divide-y divide-[#f0ede7] overflow-hidden rounded-[4px] border border-[#e8e5df] bg-white shadow-[0_8px_24px_rgba(31,36,45,0.06)] sm:mx-6 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="px-5 py-3.5">
            <p className="text-[11px] text-[#78716c]">可预约场地</p>
            <p className="font-editorial mt-0.5 text-2xl font-bold text-[#9a1647] tabular-nums">
              {metrics.availableRooms}
              <span className="ml-1 font-sans text-xs font-normal text-[#a8a29e]">
                / {metrics.totalRooms}
              </span>
            </p>
          </div>
          <div className="px-5 py-3.5">
            <p className="text-[11px] text-[#78716c]">当日已约段数</p>
            <p className="font-editorial mt-0.5 text-2xl font-bold text-[#1f242d] tabular-nums">
              {metrics.activeDayBookings}
            </p>
          </div>
          <div className="px-5 py-3.5">
            <p className="text-[11px] text-[#78716c]">平均占用率</p>
            <p className="font-editorial mt-0.5 text-2xl font-bold text-[#1456a8] tabular-nums">
              {metrics.avgUtilization}%
            </p>
          </div>
          <div className="px-5 py-3.5">
            <p className="text-[11px] text-[#78716c]">
              {currentUser.role === 'admin' ? '累计自动释放' : '我的进行中预约'}
            </p>
            <p className="font-editorial mt-0.5 text-2xl font-bold text-[#b58729] tabular-nums">
              {currentUser.role === 'admin' ? (
                metrics.totalReleased
              ) : (
                <>
                  {userActiveCount}
                  <span className="ml-1 font-sans text-xs font-normal text-[#a8a29e]">
                    / {BUSINESS_RULES.MAX_ACTIVE_BOOKINGS_PER_USER}
                  </span>
                </>
              )}
            </p>
          </div>
        </section>
      </div>

      <RoomFilterBar
        value={filter}
        buildings={buildings}
        selectedDate={selectedDate}
        nowDate={demoDate}
        nowTime={demoTime}
        onChange={setFilter}
        onReset={() => setFilter(INITIAL_FILTER)}
        totalMatched={filteredRooms.length}
      />

      {error ? (
        <ErrorState message={error} onRetry={() => void refreshData()} />
      ) : isLoading && rooms.length === 0 ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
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
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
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
        defaultStartTime={activeSlotFilter ? filter.slotStart : undefined}
        defaultEndTime={activeSlotFilter ? filter.slotEnd : undefined}
      />
    </div>
  );
}
