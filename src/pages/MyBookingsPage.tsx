import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, KeyRound, PencilLine, Plus, Trash2 } from 'lucide-react';
import { STATUS_META, TERMINAL_STATUSES } from '@/config/rules';
import { getCheckInWindowState } from '@/lib/conflictEngine';
import { useSpaceStore } from '@/store/useSpaceStore';
import type { Reservation, ReservationStatus } from '@/types/domain';
import { BookingModal } from '@/components/reservations/BookingModal';
import { CheckInModal } from '@/components/reservations/CheckInModal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { cn } from '@/lib/cn';

const STATUS_TABS: Array<{ key: ReservationStatus | 'all'; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'approved', label: '已预约' },
  { key: 'checked_in', label: '使用中' },
  { key: 'completed', label: '已结束' },
  { key: 'expired_released', label: '逾期释放' },
  { key: 'cancelled', label: '已取消' },
];

export function MyBookingsPage() {
  const rooms = useSpaceStore((s) => s.rooms);
  const reservations = useSpaceStore((s) => s.reservations);
  const currentUser = useSpaceStore((s) => s.currentUser);
  const demoDate = useSpaceStore((s) => s.demoDate);
  const demoTime = useSpaceStore((s) => s.demoTime);
  const isMutating = useSpaceStore((s) => s.isMutating);
  const error = useSpaceStore((s) => s.error);
  const refreshData = useSpaceStore((s) => s.refreshData);
  const cancelBooking = useSpaceStore((s) => s.cancelBooking);
  const completeBooking = useSpaceStore((s) => s.completeBooking);

  const [searchParams, setSearchParams] = useSearchParams();
  const validStatusKeys = new Set<string>(STATUS_TABS.map((t) => t.key));
  const rawStatus = searchParams.get('status') ?? 'all';
  const statusFilter = (validStatusKeys.has(rawStatus) ? rawStatus : 'all') as
    ReservationStatus | 'all';
  const setStatusFilter = (next: ReservationStatus | 'all') => {
    if (next === 'all') {
      searchParams.delete('status');
    } else {
      searchParams.set('status', next);
    }
    setSearchParams(searchParams, { replace: true });
  };
  const [editing, setEditing] = useState<Reservation | null>(null);
  const [creatingOpen, setCreatingOpen] = useState(false);
  const [checkingIn, setCheckingIn] = useState<Reservation | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  const roomMap = useMemo(() => new Map(rooms.map((r) => [r.id, r])), [rooms]);

  const visibleList = useMemo(() => {
    const scoped =
      currentUser.role === 'admin'
        ? reservations
        : reservations.filter((r) => r.userId === currentUser.id);
    const filtered =
      statusFilter === 'all' ? scoped : scoped.filter((r) => r.status === statusFilter);
    return [...filtered].sort((a, b) =>
      `${b.date}T${b.startTime}`.localeCompare(`${a.date}T${a.startTime}`),
    );
  }, [reservations, currentUser, statusFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="flex items-center gap-2.5 text-[22px] font-semibold tracking-tight text-[#111111]">
            <span className="h-5 w-[3px] bg-[#930a41]" aria-hidden="true" />
            {currentUser.role === 'admin' ? '全部预约' : '我的预约'}
          </h1>
          <p className="mt-1 text-sm text-[#666666]">管理已提交的预约，支持改期、签到或取消。</p>
        </div>
        <Button onClick={() => setCreatingOpen(true)}>
          <Plus className="h-4 w-4" />
          新建预约
        </Button>
      </div>

      {/* Status filter tabs */}
      <div className="flex flex-wrap gap-1.5">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStatusFilter(tab.key)}
            className={cn(
              'rounded-[3px] px-2.5 py-1.5 text-xs font-medium transition-colors',
              statusFilter === tab.key
                ? 'bg-[#930a41] text-white'
                : 'border border-[#e0e0e0] bg-white text-[#555555] hover:border-[#930a41]/60 hover:text-[#930a41]',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => void refreshData()} />
      ) : visibleList.length === 0 ? (
        <EmptyState
          title="暂无相关预约"
          description="当前筛选条件下没有记录，你可以新建预约或切换状态查看。"
          action={
            <Button variant="secondary" size="sm" onClick={() => setStatusFilter('all')}>
              查看全部
            </Button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {visibleList.map((item) => {
            const room = roomMap.get(item.roomId);
            const meta = STATUS_META[item.status];
            const isTerminal = TERMINAL_STATUSES.includes(item.status);
            const canReschedule = item.status === 'pending' || item.status === 'approved';
            const canCheckIn = item.status === 'approved';
            const windowState = canCheckIn ? getCheckInWindowState(item, demoDate, demoTime) : null;
            const leftAccent =
              item.status === 'approved'
                ? 'border-l-[#9a1647]'
                : item.status === 'checked_in'
                  ? 'border-l-[#1456a8]'
                  : item.status === 'expired_released'
                    ? 'border-l-[#c89b3c]'
                    : 'border-l-[#d6d3cd]';

            return (
              <Card
                key={item.id}
                className={cn(
                  'rounded-[4px] border-[#e8e5df] border-l-[3px] p-4 sm:p-5 transition-shadow hover:shadow-[0_4px_16px_rgba(31,36,45,0.05)]',
                  leftAccent,
                )}
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className={meta.badgeClass} dotClass={meta.dotClass}>
                        {meta.label}
                      </Badge>
                      <span className="font-editorial text-xs font-bold text-[#9a1647]">
                        {room?.code ?? item.roomId}
                      </span>
                      <h2 className="text-sm font-semibold text-[#1f242d]">{item.title}</h2>
                    </div>

                    <p className="text-xs text-[#666666] tabular-nums">
                      {item.date} {item.startTime}–{item.endTime} · {room?.building ?? ''} ·{' '}
                      {item.attendees} 人{currentUser.role === 'admin' && ` · ${item.userName}`}
                    </p>

                    {item.purpose && <p className="text-xs text-[#78716c]">{item.purpose}</p>}

                    {windowState && (
                      <p
                        className={cn(
                          'text-[11px] font-medium',
                          windowState.allowed ? 'text-emerald-700' : 'text-amber-700',
                        )}
                      >
                        {windowState.reason}
                      </p>
                    )}

                    {item.rejectReason && (
                      <p className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs text-rose-700">
                        未通过原因：{item.rejectReason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {canCheckIn && (
                      <Button
                        size="sm"
                        variant={windowState?.allowed ? 'success' : 'secondary'}
                        onClick={() => setCheckingIn(item)}
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        签到
                      </Button>
                    )}

                    {item.status === 'checked_in' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={isMutating}
                        onClick={() => void completeBooking(item.id)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        结束使用
                      </Button>
                    )}

                    {canReschedule && (
                      <Button size="sm" variant="secondary" onClick={() => setEditing(item)}>
                        <PencilLine className="h-3.5 w-3.5" />
                        改期
                      </Button>
                    )}

                    {!isTerminal &&
                      item.status !== 'checked_in' &&
                      (confirmCancelId === item.id ? (
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="danger"
                            loading={isMutating}
                            onClick={() => {
                              void cancelBooking(item.id).then(() => setConfirmCancelId(null));
                            }}
                          >
                            确认取消
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setConfirmCancelId(null)}
                          >
                            保留
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                          onClick={() => setConfirmCancelId(item.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          取消
                        </Button>
                      ))}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <BookingModal
        open={creatingOpen}
        onClose={() => setCreatingOpen(false)}
        defaultDate={demoDate}
      />

      <BookingModal
        open={editing !== null}
        onClose={() => setEditing(null)}
        editingReservation={editing}
      />

      <CheckInModal reservation={checkingIn} onClose={() => setCheckingIn(null)} />
    </div>
  );
}
