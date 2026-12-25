import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, MapPin, ShieldCheck, Users, Wrench, Zap } from 'lucide-react';
import { CATEGORY_LABELS, STATUS_META } from '@/config/rules';
import { formatReadableDate, shiftDate } from '@/lib/time';
import { useSpaceStore } from '@/store/useSpaceStore';
import type { Reservation } from '@/types/domain';
import { DayTimeline } from '@/components/rooms/DayTimeline';
import { BookingModal } from '@/components/reservations/BookingModal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';

export function RoomDetailPage() {
  const { id } = useParams<{ id: string }>();
  const rooms = useSpaceStore((s) => s.rooms);
  const reservations = useSpaceStore((s) => s.reservations);
  const selectedDate = useSpaceStore((s) => s.selectedDate);
  const setSelectedDate = useSpaceStore((s) => s.setSelectedDate);
  const demoDate = useSpaceStore((s) => s.demoDate);
  const demoTime = useSpaceStore((s) => s.demoTime);
  const error = useSpaceStore((s) => s.error);
  const refreshData = useSpaceStore((s) => s.refreshData);

  const [bookingSlot, setBookingSlot] = useState<{ start: string; end: string } | null>(null);
  const [selectedRes, setSelectedRes] = useState<Reservation | null>(null);

  const room = useMemo(() => rooms.find((r) => r.id === id), [rooms, id]);

  const dayReservations = useMemo(
    () =>
      reservations
        .filter((r) => r.roomId === id && r.date === selectedDate)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [reservations, id, selectedDate],
  );

  if (error) {
    return <ErrorState message={error} onRetry={() => void refreshData()} />;
  }

  if (!room) {
    return (
      <EmptyState
        title="未找到该场地"
        description="场地链接可能已失效，请返回场地广场重新选择。"
        action={
          <Link
            to="/"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-medium text-white hover:bg-indigo-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回场地广场
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" />
          返回场地广场
        </Link>
        <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5 shadow-xs">
          <button
            type="button"
            onClick={() => setSelectedDate(shiftDate(selectedDate, -1))}
            className="rounded-lg px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100"
            aria-label="前一天"
          >
            ‹
          </button>
          <span className="px-3 text-xs font-semibold text-slate-900 tabular-nums">
            {formatReadableDate(selectedDate)}
          </span>
          <button
            type="button"
            onClick={() => setSelectedDate(shiftDate(selectedDate, 1))}
            className="rounded-lg px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100"
            aria-label="后一天"
          >
            ›
          </button>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="h-2 w-full" style={{ backgroundColor: room.accentColor }} />
        <div className="flex flex-col justify-between gap-4 p-6 md:flex-row md:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-800">
                {room.code}
              </span>
              <span className="text-xs text-slate-500">{CATEGORY_LABELS[room.category]}</span>
              {room.status === 'maintenance' ? (
                <Badge className="bg-slate-100 text-slate-600 ring-slate-300">
                  <Wrench className="h-3 w-3" /> 维护中
                </Badge>
              ) : room.requiresApproval ? (
                <Badge className="bg-indigo-50 text-indigo-700 ring-indigo-200">
                  <ShieldCheck className="h-3 w-3" /> 需要管理员审批
                </Badge>
              ) : (
                <Badge className="bg-emerald-50 text-emerald-700 ring-emerald-200">
                  <Zap className="h-3 w-3" /> 免审批 · 提交即锁定
                </Badge>
              )}
            </div>
            <h1 className="mt-2.5 text-2xl font-bold text-slate-900">{room.name}</h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600">{room.description}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-slate-400" />
                {room.building} {room.floor}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Users className="h-4 w-4 text-slate-400" />
                最大容纳 {room.capacity} 人
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="h-4 w-4 text-slate-400" />
                开放时间 {room.openTime}–{room.closeTime}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {room.equipment.map((eq) => (
                <span
                  key={eq}
                  className="rounded-lg bg-slate-50 px-2.5 py-1 text-xs text-slate-700 ring-1 ring-slate-200/80 ring-inset"
                >
                  {eq}
                </span>
              ))}
            </div>
          </div>

          <Button
            size="lg"
            disabled={room.status !== 'available'}
            onClick={() => setBookingSlot({ start: '11:00', end: '12:30' })}
          >
            {room.status === 'available' ? '预约此场地' : '维护暂不可约'}
          </Button>
        </div>
      </Card>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">
          当日时间轴（点击空白槽快速发起预约）
        </h2>
        <DayTimeline
          rooms={[room]}
          reservations={reservations}
          date={selectedDate}
          nowDate={demoDate}
          nowTime={demoTime}
          onSelectEmptySlot={(_, start, end) => setBookingSlot({ start, end })}
          onSelectReservation={(res) => setSelectedRes(res)}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">
          当日预约明细（{dayReservations.length} 条）
        </h2>
        {dayReservations.length === 0 ? (
          <EmptyState
            title="该日暂无预约记录"
            description="点击上方时间轴任意空白槽位即可快速发起预约。"
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {dayReservations.map((res) => {
              const meta = STATUS_META[res.status];
              return (
                <Card
                  key={res.id}
                  className={`p-4 transition-colors ${
                    selectedRes?.id === res.id ? 'border-indigo-400 ring-2 ring-indigo-100' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{res.title}</h3>
                      <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                        {res.startTime}–{res.endTime} · {res.userName}（{res.attendees} 人）
                      </p>
                    </div>
                    <Badge className={meta.badgeClass} dotClass={meta.dotClass}>
                      {meta.label}
                    </Badge>
                  </div>
                  {res.rejectReason && (
                    <p className="mt-2 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs text-rose-700">
                      驳回原因：{res.rejectReason}
                    </p>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <BookingModal
        open={bookingSlot !== null}
        onClose={() => setBookingSlot(null)}
        defaultRoomId={room.id}
        defaultDate={selectedDate}
        defaultStartTime={bookingSlot?.start}
        defaultEndTime={bookingSlot?.end}
      />
    </div>
  );
}
