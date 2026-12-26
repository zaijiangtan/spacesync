import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Clock, MapPin, Users } from 'lucide-react';
import { BUSINESS_RULES, CATEGORY_LABELS, STATUS_META } from '@/config/rules';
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
  const currentUser = useSpaceStore((s) => s.currentUser);
  const selectedDate = useSpaceStore((s) => s.selectedDate);
  const setSelectedDate = useSpaceStore((s) => s.setSelectedDate);
  const demoDate = useSpaceStore((s) => s.demoDate);
  const demoTime = useSpaceStore((s) => s.demoTime);
  const maxBookableDate = shiftDate(demoDate, BUSINESS_RULES.MAX_ADVANCE_DAYS - 1);
  const error = useSpaceStore((s) => s.error);
  const refreshData = useSpaceStore((s) => s.refreshData);

  const [bookingSlot, setBookingSlot] = useState<{ start: string; end: string } | null>(null);
  const [selectedRes, setSelectedRes] = useState<Reservation | null>(null);

  const isAdmin = currentUser.role === 'admin';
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
        description="场地可能已调整或下线，请返回场地列表重新选择。"
        action={
          <Link
            to="/"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-zinc-900 px-3 text-xs font-medium text-white hover:bg-zinc-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回场地列表
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          返回场地列表
        </Link>
        <div className="inline-flex h-8 items-center rounded-lg border border-zinc-200 bg-white px-0.5">
          <button
            type="button"
            disabled={selectedDate <= demoDate}
            onClick={() => setSelectedDate(shiftDate(selectedDate, -1))}
            className="inline-flex h-6 w-6 items-center justify-center rounded text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-35"
            aria-label="前一天"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="px-2.5 text-xs font-medium text-zinc-900 tabular-nums">
            {formatReadableDate(selectedDate)}
          </span>
          <button
            type="button"
            disabled={selectedDate >= maxBookableDate}
            onClick={() => setSelectedDate(shiftDate(selectedDate, 1))}
            className="inline-flex h-6 w-6 items-center justify-center rounded text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-35"
            aria-label="后一天"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <Card className="border-t-2 border-t-[#930a41] p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-xs font-semibold text-zinc-900">
                {room.code}
              </span>
              <span className="text-xs text-zinc-500">{CATEGORY_LABELS[room.category]}</span>
              {room.status === 'maintenance' ? (
                <Badge className="bg-[#f4f4f4] text-[#666666] ring-[#d8d8d8]">维护中</Badge>
              ) : (
                <Badge className="bg-[#eef4fc] text-[#0a50a7] ring-[#bcd2f0]">即约即生效</Badge>
              )}
            </div>
            <h1 className="mt-2.5 text-xl font-semibold tracking-tight text-zinc-900">
              {room.name}
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-zinc-500">{room.description}</p>
            <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-600">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-zinc-400" />
                {room.building} {room.floor}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Users className="h-3.5 w-3.5 text-zinc-400" />
                最多 {room.capacity} 人
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="h-3.5 w-3.5 text-zinc-400" />
                开放 {room.openTime}–{room.closeTime}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {room.equipment.map((eq) => (
                <span
                  key={eq}
                  className="rounded bg-zinc-50 px-2 py-0.5 text-xs text-zinc-600 ring-1 ring-zinc-200/80 ring-inset"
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
            {room.status === 'available' ? '预约此场地' : '暂不可约'}
          </Button>
        </div>
      </Card>

      <section className="space-y-2.5">
        <h2 className="text-sm font-medium text-zinc-900">当日占用日程</h2>
        <DayTimeline
          rooms={[room]}
          reservations={reservations}
          date={selectedDate}
          viewerUserId={currentUser.id}
          viewerIsAdmin={isAdmin}
          nowDate={demoDate}
          nowTime={demoTime}
          onSelectEmptySlot={(_, start, end) => setBookingSlot({ start, end })}
          onSelectReservation={(res) => setSelectedRes(res)}
        />
      </section>

      <section className="space-y-2.5">
        <h2 className="text-sm font-medium text-zinc-900">当日记录（{dayReservations.length}）</h2>
        {dayReservations.length === 0 ? (
          <EmptyState title="当天暂无预约" description="点击上方任意空白时段即可发起预约。" />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {dayReservations.map((res) => {
              const meta = STATUS_META[res.status];
              const canViewDetail = isAdmin || res.userId === currentUser.id;
              return (
                <Card
                  key={res.id}
                  className={`p-4 transition-colors ${
                    selectedRes?.id === res.id ? 'border-zinc-900 ring-1 ring-zinc-900/10' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-medium text-zinc-900">
                        {canViewDetail ? res.title : '已被预约'}
                      </h3>
                      <p className="mt-0.5 text-xs text-zinc-500 tabular-nums">
                        {res.startTime}–{res.endTime}
                        {canViewDetail ? ` · ${res.userName}（${res.attendees} 人）` : ''}
                      </p>
                    </div>
                    <Badge className={meta.badgeClass} dotClass={meta.dotClass}>
                      {meta.label}
                    </Badge>
                  </div>
                  {canViewDetail && res.rejectReason && (
                    <p className="mt-2 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs text-rose-700">
                      未通过原因：{res.rejectReason}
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
