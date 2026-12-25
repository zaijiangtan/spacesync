import { useMemo, useState } from 'react';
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
  { key: 'pending', label: '待审批' },
  { key: 'approved', label: '已通过' },
  { key: 'checked_in', label: '使用中' },
  { key: 'completed', label: '已完成' },
  { key: 'rejected', label: '已驳回' },
  { key: 'expired_released', label: '超时释放' },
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

  const [statusFilter, setStatusFilter] = useState<ReservationStatus | 'all'>('all');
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
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {currentUser.role === 'admin' ? '全校预约记录（管理员视角）' : '我的预约'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            当前身份：<strong>{currentUser.name}</strong>（{currentUser.department}）·
            支持改期（排除自身重算冲突）、签到核销与主动取消释放槽位。
          </p>
        </div>
        <Button onClick={() => setCreatingOpen(true)}>
          <Plus className="h-4 w-4" />
          新建预约
        </Button>
      </div>

      {/* Status filter pills */}
      <div className="flex flex-wrap gap-1.5">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStatusFilter(tab.key)}
            className={cn(
              'rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
              statusFilter === tab.key
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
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
          title="当前筛选下暂无预约记录"
          description="点击「新建预约」或在顶部演示工具中切换其他用户视角查看。"
          action={
            <Button variant="secondary" size="sm" onClick={() => setStatusFilter('all')}>
              查看全部状态
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {visibleList.map((item) => {
            const room = roomMap.get(item.roomId);
            const meta = STATUS_META[item.status];
            const isTerminal = TERMINAL_STATUSES.includes(item.status);
            const canReschedule = item.status === 'pending' || item.status === 'approved';
            const canCheckIn = item.status === 'approved';
            const windowState = canCheckIn ? getCheckInWindowState(item, demoDate, demoTime) : null;

            return (
              <Card key={item.id} className="p-5">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className={meta.badgeClass} dotClass={meta.dotClass}>
                        {meta.label}
                      </Badge>
                      <span className="text-xs font-semibold text-slate-500">
                        {room?.code ?? item.roomId} · {room?.building ?? ''}
                      </span>
                      <h2 className="text-base font-semibold text-slate-900">{item.title}</h2>
                    </div>

                    <p className="text-xs text-slate-600 tabular-nums">
                      时间：
                      <strong>
                        {item.date} {item.startTime}–{item.endTime}
                      </strong>{' '}
                      · 人数 {item.attendees} 人 · 申请人 {item.userName}
                      {item.status === 'approved' && (
                        <>
                          {' '}
                          · 签到码{' '}
                          <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono font-semibold text-indigo-700">
                            {item.checkInCode}
                          </span>
                        </>
                      )}
                    </p>

                    <p className="text-xs text-slate-500">用途：{item.purpose}</p>

                    {windowState && (
                      <p
                        className={cn(
                          'text-[11px] font-medium',
                          windowState.allowed ? 'text-emerald-700' : 'text-amber-700',
                        )}
                      >
                        签到状态：{windowState.reason}
                      </p>
                    )}

                    {item.rejectReason && (
                      <p className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs text-rose-700">
                        驳回原因：{item.rejectReason}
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
                        签到核销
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
                        结束归档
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
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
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
