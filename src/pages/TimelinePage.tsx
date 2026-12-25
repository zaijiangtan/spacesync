import { useState } from 'react';
import { Calendar, Plus } from 'lucide-react';
import { STATUS_META } from '@/config/rules';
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
  const selectedDate = useSpaceStore((s) => s.selectedDate);
  const setSelectedDate = useSpaceStore((s) => s.setSelectedDate);
  const demoDate = useSpaceStore((s) => s.demoDate);
  const demoTime = useSpaceStore((s) => s.demoTime);
  const error = useSpaceStore((s) => s.error);
  const refreshData = useSpaceStore((s) => s.refreshData);

  const [slotDraft, setSlotDraft] = useState<{
    roomId: string;
    startTime: string;
    endTime: string;
  } | null>(null);
  const [focusedReservation, setFocusedReservation] = useState<Reservation | null>(null);

  const handleSelectEmpty = (room: Room, startTime: string, endTime: string) => {
    setSlotDraft({ roomId: room.id, startTime, endTime });
  };

  const focusedRoom = focusedReservation
    ? rooms.find((r) => r.id === focusedReservation.roomId)
    : undefined;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">多场地横向对比时间轴</h1>
          <p className="mt-1 text-sm text-slate-500">
            一屏掌握全校 6 间场地的全天占用情况，点击任意空白时间槽即可快速发起预约并自动检测冲突。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5 shadow-xs">
            <button
              type="button"
              onClick={() => setSelectedDate(shiftDate(selectedDate, -1))}
              className="rounded-lg px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
              aria-label="前一天"
            >
              ‹
            </button>
            <input
              type="date"
              aria-label="选择对比日期"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="bg-transparent px-2 text-xs font-semibold text-slate-800 focus:outline-none tabular-nums"
            />
            <button
              type="button"
              onClick={() => setSelectedDate(shiftDate(selectedDate, 1))}
              className="rounded-lg px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
              aria-label="后一天"
            >
              ›
            </button>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setSelectedDate(demoDate)}>
            <Calendar className="h-3.5 w-3.5" />
            回到演示日
          </Button>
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

      <p className="text-xs text-slate-500">
        当前查看：<strong className="text-slate-900">{formatReadableDate(selectedDate)}</strong> ·
        红色竖线代表当前演示基准时间（{demoTime}）
      </p>

      {error ? (
        <ErrorState message={error} onRetry={() => void refreshData()} />
      ) : (
        <DayTimeline
          rooms={rooms}
          reservations={reservations}
          date={selectedDate}
          nowDate={demoDate}
          nowTime={demoTime}
          onSelectEmptySlot={handleSelectEmpty}
          onSelectReservation={setFocusedReservation}
        />
      )}

      {focusedReservation && (
        <Card className="flex flex-col justify-between gap-3 border-indigo-200 bg-indigo-50/40 p-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">
                {focusedReservation.title}
              </span>
              <Badge
                className={STATUS_META[focusedReservation.status].badgeClass}
                dotClass={STATUS_META[focusedReservation.status].dotClass}
              >
                {STATUS_META[focusedReservation.status].label}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-slate-600 tabular-nums">
              {focusedRoom?.name ?? focusedReservation.roomId} · {focusedReservation.date}{' '}
              {focusedReservation.startTime}–{focusedReservation.endTime} · 申请人：
              {focusedReservation.userName}（{focusedReservation.attendees} 人）
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setFocusedReservation(null)}>
            收起详情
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
