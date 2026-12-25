import { STATUS_META } from '@/config/rules';
import { isBlockingReservation } from '@/lib/conflictEngine';
import { formatMinutesToTime, parseTimeToMinutes } from '@/lib/time';
import type { Reservation, Room } from '@/types/domain';
import { cn } from '@/lib/cn';

interface DayTimelineProps {
  rooms: Room[];
  reservations: Reservation[];
  date: string;
  startHour?: number;
  endHour?: number;
  nowDate?: string;
  nowTime?: string;
  onSelectEmptySlot: (room: Room, startTime: string, endTime: string) => void;
  onSelectReservation?: (reservation: Reservation) => void;
}

const SLOT_WIDTH = 36; // px per 30-min slot (fits 08:00-22:00 cleanly on 1280px screens)

export function DayTimeline({
  rooms,
  reservations,
  date,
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
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm border border-emerald-300 bg-emerald-100" />
            已通过（锁定）
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm border border-amber-300 bg-amber-100" />
            待审批（占位）
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm border border-indigo-300 bg-indigo-100" />
            使用中（已签到）
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm border border-slate-200 bg-white" />
            点击空白槽预约 1 小时
          </span>
        </div>
        {showNowLine && (
          <span className="inline-flex items-center gap-1.5 font-medium text-rose-600 tabular-nums">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            当前演示时间 {nowTime}
          </span>
        )}
      </div>

      <div className="timeline-scroll overflow-x-auto">
        <div style={{ minWidth: `${180 + gridWidth}px` }}>
          {/* Time Ruler Header */}
          <div className="flex border-b border-slate-200 bg-slate-50/80">
            <div className="sticky left-0 z-20 flex w-[180px] shrink-0 items-center border-r border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600">
              场地 / 时间刻度
            </div>
            <div className="relative flex" style={{ width: `${gridWidth}px` }}>
              {hours.map((h) => (
                <div
                  key={h}
                  className="shrink-0 border-r border-slate-200/80 px-1.5 py-2.5 text-[11px] font-medium text-slate-500 tabular-nums"
                  style={{ width: `${SLOT_WIDTH * 2}px` }}
                >
                  {String(h).padStart(2, '0')}:00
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
                className="flex border-b border-slate-100 last:border-b-0 hover:bg-slate-50/40"
              >
                <div className="sticky left-0 z-10 flex w-[180px] shrink-0 flex-col justify-center border-r border-slate-200 bg-white px-3 py-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: room.accentColor }}
                    />
                    <span className="truncate text-xs font-semibold text-slate-900">
                      {room.code} · {room.building}
                    </span>
                  </div>
                  <span className="mt-0.5 truncate text-[11px] text-slate-500">
                    {room.name.replace(`${room.building} ${room.code} `, '')} · {room.capacity}人
                  </span>
                </div>

                <div className="relative h-16 shrink-0" style={{ width: `${gridWidth}px` }}>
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
                                : `${room.code} 非开放时段`
                              : `预约 ${room.code}：${startLabel}–${endLabel}`
                          }
                          aria-label={
                            isClosed
                              ? `${room.code} ${startLabel} 不可预约`
                              : `预约 ${room.name} ${startLabel} 至 ${endLabel}`
                          }
                          className={cn(
                            'h-full shrink-0 border-r transition-colors',
                            isHourBoundary ? 'border-slate-200/80' : 'border-slate-100',
                            isClosed
                              ? 'cursor-not-allowed bg-slate-100/70 bg-[repeating-linear-gradient(45deg,transparent,transparent_6px,rgba(148,163,184,0.12)_6px,rgba(148,163,184,0.12)_12px)]'
                              : 'hover:bg-indigo-50/70 focus-visible:z-10 focus-visible:bg-indigo-50',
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

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectReservation?.(item)}
                        style={{ left: `${left}px`, width: `${width}px` }}
                        title={`${item.title} · ${item.startTime}–${item.endTime} · ${meta.label} · ${item.userName}`}
                        className={cn(
                          'absolute top-2 bottom-2 z-[5] flex flex-col justify-center overflow-hidden rounded-lg border px-2 text-left shadow-xs transition-transform hover:z-10 hover:scale-[1.01]',
                          meta.blockClass,
                        )}
                      >
                        <span className="truncate text-[11px] font-semibold leading-tight">
                          {item.title}
                        </span>
                        <span className="mt-0.5 truncate text-[10px] opacity-80 tabular-nums">
                          {item.startTime}–{item.endTime} · {meta.shortLabel}
                        </span>
                      </button>
                    );
                  })}

                  {/* Current Time Indicator */}
                  {nowLeft !== null && (
                    <div
                      className="pointer-events-none absolute top-0 bottom-0 z-[8] w-0.5 bg-rose-500/80"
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
