import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { BUSINESS_RULES, STATUS_META } from '@/config/rules';
import { formatReadableDate, shiftDate } from '@/lib/time';
import { useSpaceStore } from '@/store/useSpaceStore';
import type { Reservation, Room } from '@/types/domain';
import { DayTimeline } from '@/components/rooms/DayTimeline';
import { BookingModal } from '@/components/reservations/BookingModal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/Feedback';

export function TimelinePage() {
  const rooms = useSpaceStore((s) => s.rooms);
  const reservations = useSpaceStore((s) => s.reservations);
  const currentUser = useSpaceStore((s) => s.currentUser);
  const selectedDate = useSpaceStore((s) => s.selectedDate);
  const setSelectedDate = useSpaceStore((s) => s.setSelectedDate);
  const demoDate = useSpaceStore((s) => s.demoDate);
  const demoTime = useSpaceStore((s) => s.demoTime);
  const maxBookableDate = shiftDate(demoDate, BUSINESS_RULES.MAX_ADVANCE_DAYS - 1);
  const error = useSpaceStore((s) => s.error);
  const refreshData = useSpaceStore((s) => s.refreshData);

  const [slotDraft, setSlotDraft] = useState<{
    roomId: string;
    startTime: string;
    endTime: string;
  } | null>(null);
  const [focusedReservation, setFocusedReservation] = useState<Reservation | null>(null);

  const isAdmin = currentUser.role === 'admin';

  const handleSelectEmpty = (room: Room, startTime: string, endTime: string) => {
    setSlotDraft({ roomId: room.id, startTime, endTime });
  };

  const focusedRoom = focusedReservation
    ? rooms.find((r) => r.id === focusedReservation.roomId)
    : undefined;

  const canViewFocused =
    focusedReservation && (isAdmin || focusedReservation.userId === currentUser.id);

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="flex items-center gap-2.5 text-[22px] font-semibold tracking-tight text-[#111111]">
            <span className="h-5 w-[3px] bg-[#930a41]" aria-hidden="true" />
            日程总览
          </h1>
          <p className="mt-1 text-sm text-[#666666]">
            按场地查看全天占用情况，点击空白时段即可发起预约。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex h-9 items-center rounded-lg border border-zinc-200 bg-white px-0.5">
            <button
              type="button"
              disabled={selectedDate <= demoDate}
              onClick={() => setSelectedDate(shiftDate(selectedDate, -1))}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-35"
              aria-label="前一天"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <input
              type="date"
              aria-label="选择日期"
              min={demoDate}
              max={maxBookableDate}
              value={selectedDate}
              onChange={(e) => {
                const v = e.target.value;
                if (!v) return;
                if (v < demoDate) setSelectedDate(demoDate);
                else if (v > maxBookableDate) setSelectedDate(maxBookableDate);
                else setSelectedDate(v);
              }}
              className="bg-transparent px-1.5 text-xs font-medium text-zinc-900 focus:outline-none tabular-nums"
            />
            <button
              type="button"
              disabled={selectedDate >= maxBookableDate}
              onClick={() => setSelectedDate(shiftDate(selectedDate, 1))}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-35"
              aria-label="后一天"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          {selectedDate !== demoDate && (
            <Button variant="secondary" size="sm" onClick={() => setSelectedDate(demoDate)}>
              回到今天
            </Button>
          )}
          <Button
            size="sm"
            onClick={() =>
              setSlotDraft({
                roomId: rooms.find((r) => r.status === 'available')?.id ?? rooms[0]?.id ?? '',
                startTime: '11:00',
                endTime: '12:30',
              })
            }
          >
            <Plus className="h-3.5 w-3.5" />
            新建预约
          </Button>
        </div>
      </div>

      <p className="text-xs text-zinc-500">{formatReadableDate(selectedDate)}</p>

      {error ? (
        <ErrorState message={error} onRetry={() => void refreshData()} />
      ) : (
        <DayTimeline
          rooms={rooms}
          reservations={reservations}
          date={selectedDate}
          viewerUserId={currentUser.id}
          viewerIsAdmin={isAdmin}
          nowDate={demoDate}
          nowTime={demoTime}
          onSelectEmptySlot={handleSelectEmpty}
          onSelectReservation={setFocusedReservation}
        />
      )}

      {focusedReservation && (
        <Card className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-zinc-900">
                {canViewFocused ? focusedReservation.title : '该时段已被占用'}
              </span>
              <Badge
                className={STATUS_META[focusedReservation.status].badgeClass}
                dotClass={STATUS_META[focusedReservation.status].dotClass}
              >
                {STATUS_META[focusedReservation.status].label}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-zinc-500 tabular-nums">
              {focusedRoom?.name ?? focusedReservation.roomId} · {focusedReservation.date}{' '}
              {focusedReservation.startTime}–{focusedReservation.endTime}
              {canViewFocused
                ? ` · ${focusedReservation.userName}（${focusedReservation.attendees} 人）`
                : ''}
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setFocusedReservation(null)}>
            关闭
          </Button>
        </Card>
      )}

      <BookingModal
        open={slotDraft !== null}
        onClose={() => setSlotDraft(null)}
        defaultRoomId={slotDraft?.roomId}
        defaultDate={selectedDate}
        defaultStartTime={slotDraft?.startTime}
        defaultEndTime={slotDraft?.endTime}
      />
    </div>
  );
}
