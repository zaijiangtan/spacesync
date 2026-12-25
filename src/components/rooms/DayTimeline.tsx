import { useCallback, useEffect, useRef, useState } from 'react';
import { STATUS_META } from '@/config/rules';
import { BUSINESS_RULES } from '@/config/rules';
import { findConflictingReservations, isBlockingReservation } from '@/lib/conflictEngine';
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

interface DragSelection {
  room: Room;
  anchorMin: number;
  currentMin: number;
  roomOpen: number;
  roomClose: number;
}

const SLOT_WIDTH = 34;

function formatDurationLabel(minutes: number): string {
  const hours = minutes / 60;
  return Number.isInteger(hours) ? `${hours}小时` : `${hours.toFixed(1)}小时`;
}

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
  const [drag, setDrag] = useState<DragSelection | null>(null);
  const dragRef = useRef<DragSelection | null>(null);
  dragRef.current = drag;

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

  const finalizeDrag = useCallback(() => {
    const active = dragRef.current;
    if (!active) return;
    setDrag(null);
    dragRef.current = null;

    const rawStart = Math.min(active.anchorMin, active.currentMin);
    const rawEnd = Math.max(active.anchorMin, active.currentMin) + 30;
    const isSingleClick = active.anchorMin === active.currentMin;
    // 单击空白格默认预选 1 小时（不超过开放结束时间）；拖拽 2 格及以上按精确选区
    const finalEnd = isSingleClick ? Math.min(active.roomClose, rawStart + 60) : rawEnd;

    if (finalEnd > rawStart) {
      onSelectEmptySlot(active.room, formatMinutesToTime(rawStart), formatMinutesToTime(finalEnd));
    }
  }, [onSelectEmptySlot]);

  useEffect(() => {
    if (!drag) return;
    const onPointerUp = () => finalizeDrag();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrag(null);
        dragRef.current = null;
      }
    };
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drag, finalizeDrag]);

  const computeSlotFromClientX = (
    container: HTMLDivElement,
    clientX: number,
    roomOpen: number,
    roomClose: number,
  ): number => {
    const rect = container.getBoundingClientRect();
    const relativeX = clientX - rect.left;
    const rawIdx = Math.floor(relativeX / SLOT_WIDTH);
    const clampedIdx = Math.max(0, Math.min(totalSlots - 1, rawIdx));
    const slotMin = startMinutes + clampedIdx * 30;
    const minValid = Math.max(startMinutes, roomOpen);
    const maxValid = Math.min(endMinutes - 30, roomClose - 30);
    return Math.max(minValid, Math.min(maxValid, slotMin));
  };

  return (
    <div className="overflow-hidden rounded-[2px] border border-[#e5e5e5] border-t-2 border-t-[#930a41] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.03)] select-none">
      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#efefef] px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-[#555555]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[1px] border border-[#930a41]/60 bg-[#fdf2f6]" />
            已预约
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[1px] border border-[#d89f3a] bg-[#fcf7ec]" />
            待审核
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[1px] border border-[#0a50a7]/60 bg-[#eef4fc]" />
            使用中
          </span>
          <span className="hidden text-[#888888] sm:inline">
            点击或横向拖拽多个空白格即可选中时段预约
          </span>
        </div>
        {showNowLine && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#930a41] tabular-nums">
            <span className="h-1.5 w-1.5 rounded-full bg-[#930a41]" />
            当前 {nowTime}
          </span>
        )}
      </div>

      <div className="timeline-scroll overflow-x-auto">
        <div style={{ minWidth: `${164 + gridWidth}px` }}>
          <div className="flex border-b border-[#e5e5e5] bg-[#f8f8f7]">
            <div className="sticky left-0 z-20 flex w-[164px] shrink-0 items-center border-r border-[#e5e5e5] bg-[#f8f8f7] px-3 py-2 text-[11px] font-medium text-[#666666]">
              场地
            </div>
            <div className="relative flex" style={{ width: `${gridWidth}px` }}>
              {hours.map((h) => (
                <div
                  key={h}
                  className="font-editorial shrink-0 border-r border-[#e5e5e5] px-1 py-2 text-[11px] font-medium text-[#555555] tabular-nums"
                  style={{ width: `${SLOT_WIDTH * 2}px` }}
                >
                  {String(h).padStart(2, '0')}
                </div>
              ))}
            </div>
          </div>

          {rooms.map((room) => {
            const roomOpen = parseTimeToMinutes(room.openTime) ?? startMinutes;
            const roomClose = parseTimeToMinutes(room.closeTime) ?? endMinutes;
            const roomBookings = reservations.filter(
              (r) => r.roomId === room.id && r.date === date && isBlockingReservation(r),
            );

            const isDraggingThisRoom = drag?.room.id === room.id;
            const selStart = isDraggingThisRoom ? Math.min(drag.anchorMin, drag.currentMin) : null;
            const selEnd = isDraggingThisRoom
              ? Math.max(drag.anchorMin, drag.currentMin) + 30
              : null;
            const selDuration = selStart !== null && selEnd !== null ? selEnd - selStart : 0;
            const selConflicts =
              selStart !== null && selEnd !== null
                ? findConflictingReservations(
                    reservations,
                    room.id,
                    date,
                    formatMinutesToTime(selStart),
                    formatMinutesToTime(selEnd),
                  )
                : [];
            const selExceedsMax = selDuration > BUSINESS_RULES.MAX_DURATION_MINUTES;
            const selHasWarning = selConflicts.length > 0 || selExceedsMax;

            return (
              <div
                key={room.id}
                className="flex border-b border-[#efefef] last:border-b-0 hover:bg-[#fafaf9]"
              >
                <div className="sticky left-0 z-10 flex w-[164px] shrink-0 flex-col justify-center border-r border-[#e5e5e5] bg-white px-3 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-editorial text-xs font-bold text-[#930a41]">
                      {room.code}
                    </span>
                    <span className="truncate text-[11px] text-[#555555]">{room.building}</span>
                  </div>
                  <span className="mt-0.5 truncate text-[11px] text-[#888888] tabular-nums">
                    {room.capacity} 人 · {room.openTime}–{room.closeTime}
                  </span>
                </div>

                <div
                  data-room-row={room.id}
                  className="relative h-14 shrink-0"
                  style={{ width: `${gridWidth}px` }}
                  onPointerMove={(event) => {
                    if (!dragRef.current || dragRef.current.room.id !== room.id) return;
                    const nextMin = computeSlotFromClientX(
                      event.currentTarget,
                      event.clientX,
                      roomOpen,
                      roomClose,
                    );
                    if (nextMin !== dragRef.current.currentMin) {
                      setDrag({ ...dragRef.current, currentMin: nextMin });
                    }
                  }}
                >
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
                          data-slot={startLabel}
                          onPointerDown={(event) => {
                            if (isClosed || event.button !== 0) return;
                            event.preventDefault();
                            setDrag({
                              room,
                              anchorMin: slotStart,
                              currentMin: slotStart,
                              roomOpen,
                              roomClose,
                            });
                          }}
                          onKeyDown={(event) => {
                            if (isClosed) return;
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              onSelectEmptySlot(room, startLabel, endLabel);
                            }
                          }}
                          title={
                            isClosed
                              ? room.status === 'maintenance'
                                ? `${room.code} 维护中`
                                : `${room.code} 未开放`
                              : `点击或拖拽选择 ${room.code} ${startLabel} 起时段`
                          }
                          aria-label={
                            isClosed
                              ? `${room.code} ${startLabel} 不可约`
                              : `预约 ${room.name} ${startLabel} 至 ${endLabel}`
                          }
                          className={cn(
                            'h-full shrink-0 border-r transition-colors',
                            isHourBoundary ? 'border-[#e5e5e5]' : 'border-[#f3f3f3]',
                            isClosed
                              ? 'cursor-not-allowed bg-[#f2f2f0] bg-[repeating-linear-gradient(45deg,transparent,transparent_5px,rgba(147,10,65,0.05)_5px,rgba(147,10,65,0.05)_10px)]'
                              : 'cursor-crosshair hover:bg-[#fdf2f6] focus-visible:z-10 focus-visible:bg-[#fdf2f6]',
                          )}
                          style={{ width: `${SLOT_WIDTH}px` }}
                        />
                      );
                    })}
                  </div>

                  {/* Live drag range preview overlay */}
                  {isDraggingThisRoom && selStart !== null && selEnd !== null && (
                    <div
                      data-testid="drag-selection-preview"
                      style={{
                        left: `${((selStart - startMinutes) / 30) * SLOT_WIDTH + 1}px`,
                        width: `${Math.max(SLOT_WIDTH - 2, ((selEnd - selStart) / 30) * SLOT_WIDTH - 2)}px`,
                      }}
                      className={cn(
                        'pointer-events-none absolute top-1 bottom-1 z-[12] flex flex-col items-center justify-center rounded-[2px] border border-dashed px-1 text-center shadow-sm',
                        selHasWarning
                          ? 'border-[#b40048] bg-[#b40048]/15 text-[#7a0836]'
                          : 'border-[#930a41] bg-[#930a41]/12 text-[#930a41]',
                      )}
                    >
                      <span className="whitespace-nowrap text-[10px] font-semibold leading-tight tabular-nums">
                        {formatMinutesToTime(selStart)}–{formatMinutesToTime(selEnd)}
                      </span>
                      <span className="whitespace-nowrap text-[9px] leading-tight">
                        {selConflicts.length > 0
                          ? '与已有重叠'
                          : selExceedsMax
                            ? '超 4 小时上限'
                            : formatDurationLabel(selDuration)}
                      </span>
                    </div>
                  )}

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
                          'absolute top-1.5 bottom-1.5 z-[5] flex flex-col justify-center overflow-hidden rounded-[2px] border px-1.5 text-left transition-opacity hover:opacity-90',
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

                  {nowLeft !== null && (
                    <div
                      className="pointer-events-none absolute top-0 bottom-0 z-[8] w-px bg-[#930a41]"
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
