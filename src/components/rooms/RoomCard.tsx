import { Link } from 'react-router-dom';
import { ArrowUpRight, Clock, Users } from 'lucide-react';
import { STATUS_META } from '@/config/rules';
import { isBlockingReservation } from '@/lib/conflictEngine';
import { parseTimeToMinutes } from '@/lib/time';
import type { Reservation, Room } from '@/types/domain';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { RoomArtHeader } from '@/components/rooms/RoomArtHeader';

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
    <Card className="group flex flex-col overflow-hidden rounded-[4px] border-[#e8e5df] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#d8c4cc] hover:shadow-[0_12px_28px_rgba(154,22,71,0.07)]">
      <Link to={`/rooms/${room.id}`} className="block">
        <RoomArtHeader room={room} />
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <Link
          to={`/rooms/${room.id}`}
          className="text-[15px] font-semibold tracking-tight text-[#1f242d] transition-colors group-hover:text-[#9a1647]"
        >
          {room.name}
        </Link>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#78716c]">
          {room.description}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#57534e]">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Users className="h-3.5 w-3.5 text-[#9a1647]/65" />
            容纳 {room.capacity} 人
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="h-3.5 w-3.5 text-[#9a1647]/65" />
            {room.openTime}–{room.closeTime}
          </span>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {room.equipment.slice(0, 4).map((eq) => (
            <span
              key={eq}
              className="rounded-[2px] bg-[#faf9f7] px-1.5 py-0.5 text-[11px] text-[#57534e] ring-1 ring-[#ece9e2] ring-inset"
            >
              {eq}
            </span>
          ))}
        </div>

        {/* Occupancy strip */}
        <div className="mt-4 rounded-[3px] border border-[#f0ede7] bg-[#faf9f7] p-3">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#57534e]">
              当日已约{' '}
              <strong className="font-editorial font-bold text-[#9a1647] tabular-nums">
                {activeReservations.length}
              </strong>{' '}
              段
            </span>
            <span className="text-[#78716c] tabular-nums">占用 {occupancyPct}%</span>
          </div>

          <div className="relative mt-2 h-2 w-full rounded-[2px] bg-[#e9e6e0]">
            {TICKS.map((hour) => {
              const min = hour * 60;
              if (min <= open || min >= close) return null;
              const leftPct = ((min - open) / totalMinutes) * 100;
              return (
                <span
                  key={hour}
                  className="pointer-events-none absolute top-0 bottom-0 w-px bg-white/90"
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
              const color = res.status === 'checked_in' ? 'bg-[#1456a8]' : 'bg-[#9a1647]';
              const canViewDetail = viewerIsAdmin || res.userId === viewerUserId;
              const statusText = STATUS_META[res.status].label;

              return (
                <div
                  key={res.id}
                  className="group/slot absolute top-0 bottom-0"
                  style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                >
                  <div className={`h-full w-full rounded-[1px] ${color}`} />
                  <div className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1.5 hidden -translate-x-1/2 whitespace-nowrap rounded-[3px] bg-[#1f242d] px-2 py-1 text-[10px] font-medium text-white shadow-md group-hover/slot:block tabular-nums">
                    {res.startTime}–{res.endTime} ·{' '}
                    {canViewDetail ? res.title : `已占用（${statusText}）`}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-1 flex items-center justify-between text-[10px] text-[#a8a29e] tabular-nums">
            <span>{room.openTime}</span>
            <span>12:00</span>
            <span>16:00</span>
            <span>{room.closeTime}</span>
          </div>

          {room.status === 'maintenance' ? (
            <p className="mt-2 text-[10px] text-[#78716c]">场地维护中，暂停接受新预约</p>
          ) : activeReservations.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1">
              {activeReservations.slice(0, 3).map((res) => {
                const dot = res.status === 'checked_in' ? 'bg-[#1456a8]' : 'bg-[#9a1647]';
                return (
                  <span
                    key={res.id}
                    className="inline-flex items-center gap-1 rounded-[2px] bg-white px-1.5 py-0.5 text-[10px] text-[#44403c] ring-1 ring-[#e8e5df] tabular-nums"
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
                    {res.startTime}–{res.endTime}
                  </span>
                );
              })}
              {activeReservations.length > 3 && (
                <span className="inline-flex items-center rounded-[2px] bg-[#eceae5] px-1.5 py-0.5 text-[10px] text-[#57534e] tabular-nums">
                  +{activeReservations.length - 3}
                </span>
              )}
            </div>
          ) : (
            <p className="mt-2 text-[10px] font-medium text-[#1456a8]">全天空闲，随时可约</p>
          )}
        </div>

        <div className="mt-auto flex items-center gap-2 pt-4">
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
            className="inline-flex h-8 items-center gap-1 rounded-[3px] border border-[#e2dfd9] bg-white px-3 text-xs font-medium text-[#44403c] transition-colors hover:border-[#9a1647]/60 hover:text-[#9a1647]"
          >
            日程
            <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
