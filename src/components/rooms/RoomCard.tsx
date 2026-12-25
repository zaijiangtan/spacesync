import { Link } from 'react-router-dom';
import { ArrowRight, Clock, MapPin, ShieldCheck, Users, Wrench, Zap } from 'lucide-react';
import { CATEGORY_LABELS } from '@/config/rules';
import { isBlockingReservation } from '@/lib/conflictEngine';
import { parseTimeToMinutes } from '@/lib/time';
import type { Reservation, Room } from '@/types/domain';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

interface RoomCardProps {
  room: Room;
  dayReservations: Reservation[];
  onQuickBook: (room: Room) => void;
}

export function RoomCard({ room, dayReservations, onQuickBook }: RoomCardProps) {
  const activeReservations = dayReservations.filter(isBlockingReservation);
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
    <Card className="group flex flex-col overflow-hidden transition-all hover:border-indigo-200 hover:shadow-md">
      <div className="h-1.5 w-full" style={{ backgroundColor: room.accentColor }} />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold tracking-wide text-slate-800 tabular-nums">
              {room.code}
            </span>
            <span className="text-xs text-slate-500">{CATEGORY_LABELS[room.category]}</span>
          </div>
          {room.status === 'available' ? (
            <Badge
              className={
                room.requiresApproval
                  ? 'bg-indigo-50 text-indigo-700 ring-indigo-200'
                  : 'bg-emerald-50 text-emerald-700 ring-emerald-200'
              }
            >
              {room.requiresApproval ? (
                <>
                  <ShieldCheck className="h-3 w-3" /> 需审批
                </>
              ) : (
                <>
                  <Zap className="h-3 w-3" /> 即约即过
                </>
              )}
            </Badge>
          ) : (
            <Badge className="bg-slate-100 text-slate-600 ring-slate-300">
              <Wrench className="h-3 w-3" /> 维护中
            </Badge>
          )}
        </div>

        <Link
          to={`/rooms/${room.id}`}
          className="mt-3 text-base font-semibold text-slate-900 transition-colors group-hover:text-indigo-700"
        >
          {room.name}
        </Link>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
          {room.description}
        </p>

        <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            {room.building} {room.floor}
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Users className="h-3.5 w-3.5 text-slate-400" />
            {room.capacity} 人
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            {room.openTime}–{room.closeTime}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {room.equipment.slice(0, 4).map((eq) => (
            <span
              key={eq}
              className="rounded-md bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600 ring-1 ring-slate-200/70 ring-inset"
            >
              {eq}
            </span>
          ))}
        </div>

        {/* Mini occupancy bar */}
        <div className="mt-4 rounded-xl bg-slate-50 p-3">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-600">
              当日占位{' '}
              <strong className="font-semibold text-slate-900 tabular-nums">
                {activeReservations.length}
              </strong>{' '}
              条
            </span>
            <span className="font-medium text-slate-700 tabular-nums">饱和度 {occupancyPct}%</span>
          </div>
          <div className="relative mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
            {activeReservations.map((res) => {
              const s = parseTimeToMinutes(res.startTime) ?? open;
              const e = parseTimeToMinutes(res.endTime) ?? open;
              const leftPct = Math.max(0, ((s - open) / totalMinutes) * 100);
              const widthPct = Math.max(2, ((e - s) / totalMinutes) * 100);
              const color =
                res.status === 'pending'
                  ? 'bg-amber-400'
                  : res.status === 'checked_in'
                    ? 'bg-indigo-600'
                    : 'bg-emerald-500';
              return (
                <div
                  key={res.id}
                  title={`${res.title} (${res.startTime}–${res.endTime})`}
                  className={`absolute top-0 h-full ${color}`}
                  style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                />
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 pt-1">
          <Button
            size="sm"
            className="flex-1"
            disabled={room.status !== 'available'}
            onClick={() => onQuickBook(room)}
          >
            {room.status === 'available' ? '立即预约' : '维护暂不可约'}
          </Button>
          <Link
            to={`/rooms/${room.id}`}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            时间轴
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
