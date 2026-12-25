import { Link } from 'react-router-dom';
import { ArrowUpRight, Clock, MapPin, Users } from 'lucide-react';
import { CATEGORY_LABELS, STATUS_META } from '@/config/rules';
import { isBlockingReservation } from '@/lib/conflictEngine';
import { parseTimeToMinutes } from '@/lib/time';
import type { Reservation, Room } from '@/types/domain';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

interface RoomCardProps {
  room: Room;
  dayReservations: Reservation[];
  viewerUserId: string;
  viewerIsAdmin: boolean;
  onQuickBook: (room: Room) => void;
}

const TICKS = [8, 12, 16, 20];

export function RoomCard({
  room,
  dayReservations,
  viewerUserId,
  viewerIsAdmin,
  onQuickBook,
}: RoomCardProps) {
  const activeReservations = dayReservations
    .filter(isBlockingReservation)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const open = parseTimeToMinutes(room.openTime) ?? 480;
  const close = parseTimeToMinutes(room.closeTime) ?? 1320;
  const totalMinutes = Math.max(1, close - open);
  const bookedMinutes = activeReservations.reduce((sum, item) => {
    const s = parseTimeToMinutes(item.startTime) ?? 0;
    const e = parseTimeToMinutes(item.endTime) ?? 0;
    return sum + Math.max(0, e - s);
  }, 0);
  const occupancyPct = Math.min(100, Math.round((bookedMinutes / totalMinutes) * 100));

  return (
    <Card className="group flex flex-col border-t-2 border-t-[#e5e5e5] p-5 transition-colors hover:border-t-[#930a41]">
      {/* Top row: Room code + status */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-editorial inline-flex h-6 items-center rounded-[2px] bg-[#fdf2f6] px-2 text-xs font-bold tracking-wide text-[#930a41] tabular-nums">
            {room.code}
          </span>
          <span className="text-xs text-[#666666]">{CATEGORY_LABELS[room.category]}</span>
        </div>

        {room.status === 'maintenance' ? (
          <Badge className="bg-[#f4f4f4] text-[#666666] ring-[#d8d8d8]">维护中</Badge>
        ) : room.requiresApproval ? (
          <span className="text-[11px] font-medium text-[#777777]">需审核</span>
        ) : (
          <span className="text-[11px] font-medium text-[#0a50a7]">免审核</span>
        )}
      </div>

      {/* Title & description */}
      <Link
        to={`/rooms/${room.id}`}
        className="mt-2.5 text-[15px] font-semibold text-[#111111] transition-colors group-hover:text-[#930a41]"
      >
        {room.name}
      </Link>
      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#666666]">{room.description}</p>

      {/* Spec line */}
      <div className="mt-3 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-[#555555]">
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5 text-[#930a41]/60" />
          {room.building} {room.floor}
        </span>
        <span className="inline-flex items-center gap-1 tabular-nums">
          <Users className="h-3.5 w-3.5 text-[#930a41]/60" />
          {room.capacity} 人
        </span>
        <span className="inline-flex items-center gap-1 tabular-nums">
          <Clock className="h-3.5 w-3.5 text-[#930a41]/60" />
          {room.openTime}–{room.closeTime}
        </span>
      </div>

      {/* Facilities */}
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {room.equipment.slice(0, 4).map((eq) => (
          <span
            key={eq}
            className="rounded-[2px] bg-[#f8f8f7] px-1.5 py-0.5 text-[11px] text-[#555555] ring-1 ring-[#e5e5e5] ring-inset"
          >
            {eq}
          </span>
        ))}
      </div>

      {/* Occupancy strip with explicit ticks, hover details, and time chips */}
      <div className="mt-4 rounded-[2px] border border-[#ededec] bg-[#fafaf9] p-3">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-[#555555]">
            当日已约{' '}
            <strong className="font-editorial font-bold text-[#930a41] tabular-nums">
              {activeReservations.length}
            </strong>{' '}
            段
          </span>
          <span className="text-[#666666] tabular-nums">占用 {occupancyPct}%</span>
        </div>

        <div className="relative mt-2 h-2.5 w-full rounded-[2px] bg-[#e6e6e4]">
          {TICKS.map((hour) => {
            const min = hour * 60;
            if (min <= open || min >= close) return null;
            const leftPct = ((min - open) / totalMinutes) * 100;
            return (
              <span
                key={hour}
                className="pointer-events-none absolute top-0 bottom-0 w-px bg-white/85"
                style={{ left: `${leftPct}%` }}
                aria-hidden="true"
              />
            );
          })}

          {activeReservations.map((res) => {
            const s = parseTimeToMinutes(res.startTime) ?? open;
            const e = parseTimeToMinutes(res.endTime) ?? open;
            const leftPct = Math.max(0, ((s - open) / totalMinutes) * 100);
            const widthPct = Math.max(2, ((e - s) / totalMinutes) * 100);
            const color =
              res.status === 'pending'
                ? 'bg-[#ce9c44]'
                : res.status === 'checked_in'
                  ? 'bg-[#0a50a7]'
                  : 'bg-[#930a41]';
            const canViewDetail = viewerIsAdmin || res.userId === viewerUserId;
            const statusText = STATUS_META[res.status].label;

            return (
              <div
                key={res.id}
                className="group/slot absolute top-0 bottom-0"
                style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
              >
                <div className={`h-full w-full rounded-[1px] ${color}`} />
                <div className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1.5 hidden -translate-x-1/2 whitespace-nowrap rounded-[3px] bg-[#2f131e] px-2 py-1 text-[10px] font-medium text-white shadow-md group-hover/slot:block tabular-nums">
                  {res.startTime}–{res.endTime} ·{' '}
                  {canViewDetail ? res.title : `已占用（${statusText}）`}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-1 flex items-center justify-between text-[10px] text-[#888888] tabular-nums">
          <span>{room.openTime}</span>
          <span>12:00</span>
          <span>16:00</span>
          <span>{room.closeTime}</span>
        </div>

        {room.status === 'maintenance' ? (
          <p className="mt-2 text-[10px] text-[#777777]">场地维护中，暂停接受新预约</p>
        ) : activeReservations.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1">
            {activeReservations.slice(0, 3).map((res) => {
              const dot =
                res.status === 'pending'
                  ? 'bg-[#ce9c44]'
                  : res.status === 'checked_in'
                    ? 'bg-[#0a50a7]'
                    : 'bg-[#930a41]';
              return (
                <span
                  key={res.id}
                  className="inline-flex items-center gap-1 rounded-[2px] bg-white px-1.5 py-0.5 text-[10px] text-[#444444] ring-1 ring-[#e2e2e0] tabular-nums"
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
                  {res.startTime}–{res.endTime}
                </span>
              );
            })}
            {activeReservations.length > 3 && (
              <span className="inline-flex items-center rounded-[2px] bg-[#ececea] px-1.5 py-0.5 text-[10px] text-[#555555] tabular-nums">
                +{activeReservations.length - 3}
              </span>
            )}
          </div>
        ) : (
          <p className="mt-2 text-[10px] text-[#0a50a7]">全天空闲，随时可约</p>
        )}
      </div>

      {/* Actions */}
      <div className="mt-4 flex items-center gap-2 pt-0.5">
        <Button
          size="sm"
          className="flex-1"
          disabled={room.status !== 'available'}
          onClick={() => onQuickBook(room)}
        >
          {room.status === 'available' ? '预约' : '暂不可约'}
        </Button>
        <Link
          to={`/rooms/${room.id}`}
          className="inline-flex h-8 items-center gap-1 rounded-[3px] border border-[#dcdcdc] bg-white px-3 text-xs font-medium text-[#333333] transition-colors hover:border-[#930a41]/60 hover:text-[#930a41]"
        >
          查看日程
          <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
        </Link>
      </div>
    </Card>
  );
}
