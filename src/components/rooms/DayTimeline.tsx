import { STATUS_META } from '@/config/rules';
import { isBlockingReservation } from '@/lib/conflictEngine';
import { formatMinutesToTime, parseTimeToMinutes } from '@/lib/time';
import type { Reservation, Room } from '@/types/domain';
import { cn } from '@/lib/cn';

interface DayTimelineProps {
  rooms: Room[];
  reservations: Reservation[];
  date: string;
  viewerUserId: string;
  viewerIsAdmin: boolean;
  startHour?: number;
  endHour?: number;
  nowDate?: string;
  nowTime?: string;
  onSelectEmptySlot: (room: Room, startTime: string, endTime: string) => void;
  onSelectReservation?: (reservation: Reservation) => void;
}

const SLOT_WIDTH = 34; // px per 30-min slot (fits 08:00-22:00 cleanly inside max-w-6xl)

export function DayTimeline({
  rooms,
  reservations,
  date,
  viewerUserId,
  viewerIsAdmin,
  startHour = 8,
  endHour = 22,
  nowDate,
  nowTime,
  onSelectEmptySlot,
  onSelectReservation,
}: DayTimelineProps) {
  const startMinutes = startHour * 60;
  const endMinutes = endHour * 60;
  const totalSlots = (endMinutes - startMinutes) / 30;
  const gridWidth = totalSlots * SLOT_WIDTH;

  const showNowLine = nowDate === date && nowTime;
  const nowMin = showNowLine ? parseTimeToMinutes(nowTime) : null;
  const nowLeft =
    nowMin !== null && nowMin >= startMinutes && nowMin <= endMinutes
      ? ((nowMin - startMinutes) / 30) * SLOT_WIDTH
      : null;

  const hours = Array.from({ length: endHour - startHour }, (_, idx) => startHour + idx);

  return (
    <div className="overflow-hidden rounded-xl border border-[#E5E5E0] bg-white shadow-[0_1px_2px_rgba(24,24,27,0.03)]">
      {/* Compact Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-3.5 text-zinc-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] border border-emerald-300 bg-emerald-50" />
            已预约
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] border border-amber-300 bg-amber-50" />
            待审核
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] border border-blue-300 bg-blue-50" />
            使用中
          </span>
          <span className="hidden text-zinc-400 sm:inline">点击空白时段可直接发起预约</span>
        </div>
        {showNowLine && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-rose-600 tabular-nums">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
            当前 {nowTime}
          </span>
        )}
      </div>

      <div className="timeline-scroll overflow-x-auto">
        <div style={{ minWidth: `${164 + gridWidth}px` }}>
          {/* Time Ruler Header */}
          <div className="flex border-b border-zinc-200 bg-zinc-50/90">
            <div className="sticky left-0 z-20 flex w-[164px] shrink-0 items-center border-r border-zinc-200 bg-zinc-50 px-3 py-2 text-[11px] font-medium text-zinc-500">
              场地
            </div>
            <div className="relative flex" style={{ width: `${gridWidth}px` }}>
              {hours.map((h) => (
                <div
                  key={h}
                  className="shrink-0 border-r border-zinc-200/70 px-1 py-2 text-[11px] font-medium text-zinc-500 tabular-nums"
                  style={{ width: `${SLOT_WIDTH * 2}px` }}
                >
                  {String(h).padStart(2, '0')}
                </div>
              ))}
            </div>
          </div>

          {/* Room Rows */}
          {rooms.map((room) => {
            const roomOpen = parseTimeToMinutes(room.openTime) ?? startMinutes;
            const roomClose = parseTimeToMinutes(room.closeTime) ?? endMinutes;
            const roomBookings = reservations.filter(
              (r) => r.roomId === room.id && r.date === date && isBlockingReservation(r),
            );

            return (
              <div
                key={room.id}
                className="flex border-b border-zinc-100 last:border-b-0 hover:bg-zinc-50/50"
              >
                <div className="sticky left-0 z-10 flex w-[164px] shrink-0 flex-col justify-center border-r border-zinc-200 bg-white px-3 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-semibold text-zinc-900">
                      {room.code}
                    </span>
                    <span className="truncate text-[11px] text-zinc-500">{room.building}</span>
                  </div>
                  <span className="mt-0.5 truncate text-[11px] text-zinc-400 tabular-nums">
                    {room.capacity} 人 · {room.openTime}–{room.closeTime}
                  </span>
                </div>

                <div className="relative h-14 shrink-0" style={{ width: `${gridWidth}px` }}>
                  {/* 30-min clickable background slots */}
                  <div className="absolute inset-0 flex">
                    {Array.from({ length: totalSlots }, (_, idx) => {
                      const slotStart = startMinutes + idx * 30;
                      const slotEnd = Math.min(roomClose, slotStart + 60);
                      const isClosed =
                        room.status === 'maintenance' ||
                        slotStart < roomOpen ||
                        slotStart >= roomClose;
                      const isHourBoundary = idx % 2 === 1;
                      const startLabel = formatMinutesToTime(slotStart);
                      const endLabel = formatMinutesToTime(
                        slotEnd > slotStart ? slotEnd : slotStart + 30,
                      );

                      return (
                        <button
                          key={slotStart}
                          type="button"
                          disabled={isClosed}
                          onClick={() => onSelectEmptySlot(room, startLabel, endLabel)}
                          title={
                            isClosed
                              ? room.status === 'maintenance'
                                ? `${room.code} 维护中`
                                : `${room.code} 未开放`
                              : `预约 ${room.code}：${startLabel}–${endLabel}`
                          }
                          aria-label={
                            isClosed
                              ? `${room.code} ${startLabel} 不可约`
                              : `预约 ${room.name} ${startLabel} 至 ${endLabel}`
                          }
                          className={cn(
                            'h-full shrink-0 border-r transition-colors',
                            isHourBoundary ? 'border-zinc-200/70' : 'border-zinc-100',
                            isClosed
                              ? 'cursor-not-allowed bg-zinc-100/70 bg-[repeating-linear-gradient(45deg,transparent,transparent_5px,rgba(113,113,122,0.08)_5px,rgba(113,113,122,0.08)_10px)]'
                              : 'hover:bg-zinc-900/[0.04] focus-visible:z-10 focus-visible:bg-zinc-900/[0.06]',
                          )}
                          style={{ width: `${SLOT_WIDTH}px` }}
                        />
                      );
                    })}
                  </div>

                  {/* Reservation Blocks */}
                  {roomBookings.map((item) => {
                    const s = Math.max(startMinutes, parseTimeToMinutes(item.startTime) ?? 0);
                    const e = Math.min(endMinutes, parseTimeToMinutes(item.endTime) ?? 0);
                    if (e <= s) return null;
                    const left = ((s - startMinutes) / 30) * SLOT_WIDTH + 2;
                    const width = Math.max(SLOT_WIDTH - 4, ((e - s) / 30) * SLOT_WIDTH - 4);
                    const meta = STATUS_META[item.status];
                    const canViewDetail = viewerIsAdmin || item.userId === viewerUserId;
                    const displayTitle = canViewDetail
                      ? item.title
                      : item.status === 'pending'
                        ? '待审核占用'
                        : item.status === 'checked_in'
                          ? '使用中'
                          : '已被占用';

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectReservation?.(item)}
                        style={{ left: `${left}px`, width: `${width}px` }}
                        title={`${displayTitle} · ${item.startTime}–${item.endTime}`}
                        className={cn(
                          'absolute top-1.5 bottom-1.5 z-[5] flex flex-col justify-center overflow-hidden rounded-md border px-1.5 text-left transition-opacity hover:opacity-90',
                          meta.blockClass,
                        )}
                      >
                        <span className="truncate text-[11px] font-medium leading-tight">
                          {displayTitle}
                        </span>
                        <span className="mt-0.5 truncate text-[10px] opacity-75 tabular-nums">
                          {item.startTime}–{item.endTime}
                        </span>
                      </button>
                    );
                  })}

                  {/* Current Time Indicator */}
                  {nowLeft !== null && (
                    <div
                      className="pointer-events-none absolute top-0 bottom-0 z-[8] w-px bg-rose-500"
                      style={{ left: `${nowLeft}px` }}
                      aria-hidden="true"
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
