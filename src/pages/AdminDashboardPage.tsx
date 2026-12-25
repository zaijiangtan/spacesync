import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Download, Lock, RefreshCw, TimerOff, X } from 'lucide-react';
import { STATUS_META } from '@/config/rules';
import { findExpiredUncheckedReservations } from '@/lib/conflictEngine';
import { exportLogsToCsv } from '@/lib/csv';
import { calculateRoomUtilizations, calculateStatusBreakdown } from '@/lib/stats';
import { formatShortTimestamp } from '@/lib/time';
import { useSpaceStore } from '@/store/useSpaceStore';
import { UtilizationChart } from '@/components/admin/UtilizationChart';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { Modal } from '@/components/ui/Modal';

export function AdminDashboardPage() {
  const rooms = useSpaceStore((s) => s.rooms);
  const reservations = useSpaceStore((s) => s.reservations);
  const logs = useSpaceStore((s) => s.logs);
  const currentUser = useSpaceStore((s) => s.currentUser);
  const selectedDate = useSpaceStore((s) => s.selectedDate);
  const demoDate = useSpaceStore((s) => s.demoDate);
  const demoTime = useSpaceStore((s) => s.demoTime);
  const isMutating = useSpaceStore((s) => s.isMutating);
  const error = useSpaceStore((s) => s.error);
  const refreshData = useSpaceStore((s) => s.refreshData);
  const approveBooking = useSpaceStore((s) => s.approveBooking);
  const rejectBooking = useSpaceStore((s) => s.rejectBooking);
  const runAutoReleaseScan = useSpaceStore((s) => s.runAutoReleaseScan);
  const updateRoomStatus = useSpaceStore((s) => s.updateRoomStatus);

  const [rejectTargetId, setRejectTargetId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);

  const roomMap = useMemo(() => new Map(rooms.map((r) => [r.id, r])), [rooms]);
  const pendingList = useMemo(
    () => reservations.filter((r) => r.status === 'pending'),
    [reservations],
  );
  const expiredCandidates = useMemo(
    () => findExpiredUncheckedReservations(reservations, demoDate, demoTime),
    [reservations, demoDate, demoTime],
  );
  const utilizations = useMemo(
    () => calculateRoomUtilizations(rooms, reservations, selectedDate),
    [rooms, reservations, selectedDate],
  );
  const breakdown = useMemo(() => calculateStatusBreakdown(reservations), [reservations]);

  // 路由守卫：普通用户无权访问审批与管理后台
  if (currentUser.role !== 'admin') {
    return (
      <EmptyState
        icon={<Lock className="h-5 w-5" />}
        title="仅管理员可访问"
        description="当前账号没有场地审批与统计管理权限。如需管理，请从右上角切换管理员账号。"
        action={
          <Link
            to="/"
            className="inline-flex h-9 items-center rounded-[3px] bg-[#930a41] px-4 text-xs font-medium text-white hover:bg-[#a20a47]"
          >
            返回场地预约
          </Link>
        }
      />
    );
  }

  const handleConfirmReject = async () => {
    if (!rejectTargetId) return;
    if (rejectReason.trim().length < 2) {
      setRejectError('请填写至少 2 个字的原因');
      return;
    }
    setRejectError(null);
    await rejectBooking(rejectTargetId, rejectReason);
    setRejectTargetId(null);
    setRejectReason('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="flex items-center gap-2.5 text-[22px] font-semibold tracking-tight text-[#111111]">
            <span className="h-5 w-[3px] bg-[#930a41]" aria-hidden="true" />
            审批管理
          </h1>
          <p className="mt-1 text-sm text-[#666666]">
            处理待审申请、释放逾期未签时段，查看场地使用率与操作记录。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportLogsToCsv(logs, `spacesync-logs-${demoDate}.csv`)}
          >
            <Download className="h-3.5 w-3.5" />
            导出记录
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void refreshData()}>
            <RefreshCw className="h-3.5 w-3.5" />
            刷新
          </Button>
          <Button
            size="sm"
            variant={expiredCandidates.length > 0 ? 'danger' : 'primary'}
            loading={isMutating}
            onClick={() => void runAutoReleaseScan()}
          >
            <TimerOff className="h-3.5 w-3.5" />
            释放逾期预约（{expiredCandidates.length}）
          </Button>
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => void refreshData()} />
      ) : (
        <>
          {/* Pending Queue */}
          <section className="space-y-3">
            <h2 className="text-sm font-medium text-zinc-900">待审核（{pendingList.length}）</h2>

            {pendingList.length === 0 ? (
              <EmptyState
                title="暂无待审核申请"
                description="新的需要审核的预约提交后会出现在这里。"
              />
            ) : (
              <div className="space-y-2.5">
                {pendingList.map((item) => {
                  const room = roomMap.get(item.roomId);
                  return (
                    <Card key={item.id} className="p-4">
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge
                              className={STATUS_META.pending.badgeClass}
                              dotClass={STATUS_META.pending.dotClass}
                            >
                              待审核
                            </Badge>
                            <span className="font-mono text-xs font-medium text-zinc-500">
                              {room?.code ?? item.roomId}
                            </span>
                            <h3 className="text-sm font-semibold text-zinc-900">{item.title}</h3>
                          </div>
                          <p className="mt-1 text-xs text-zinc-600 tabular-nums">
                            {item.date} {item.startTime}–{item.endTime} · {item.userName}（
                            {item.userDepartment}）· {item.attendees} 人
                          </p>
                          {item.purpose && (
                            <p className="mt-0.5 text-xs text-zinc-500">{item.purpose}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            size="sm"
                            variant="success"
                            disabled={isMutating}
                            onClick={() => void approveBooking(item.id)}
                          >
                            <Check className="h-3.5 w-3.5" />
                            通过
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={isMutating}
                            onClick={() => {
                              setRejectTargetId(item.id);
                              setRejectReason('');
                              setRejectError(null);
                            }}
                          >
                            <X className="h-3.5 w-3.5" />
                            驳回
                          </Button>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>

          {/* Utilization Charts */}
          <UtilizationChart utilizations={utilizations} breakdown={breakdown} date={selectedDate} />

          {/* Room Status Management */}
          <section className="space-y-3">
            <h2 className="text-sm font-medium text-zinc-900">场地开放状态</h2>
            <Card className="divide-y divide-zinc-100 overflow-hidden">
              {rooms.map((room) => {
                const isMaintenance = room.status === 'maintenance';
                return (
                  <div
                    key={room.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="inline-flex h-6 w-12 shrink-0 items-center justify-center rounded bg-zinc-100 font-mono text-[11px] font-semibold text-zinc-900">
                        {room.code}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-zinc-900">{room.name}</p>
                        <p className="text-[11px] text-zinc-500 tabular-nums">
                          {room.building} {room.floor} · {room.capacity} 人 · {room.openTime}–
                          {room.closeTime}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <Badge
                        className={
                          isMaintenance
                            ? 'bg-[#f4f4f4] text-[#666666] ring-[#d8d8d8]'
                            : 'bg-[#fdf2f6] text-[#930a41] ring-[#e7bfd0]'
                        }
                        dotClass={isMaintenance ? 'bg-[#999999]' : 'bg-[#930a41]'}
                      >
                        {isMaintenance ? '维护中' : '开放中'}
                      </Badge>
                      <Button
                        size="sm"
                        variant={isMaintenance ? 'success' : 'secondary'}
                        disabled={isMutating}
                        onClick={() =>
                          void updateRoomStatus(
                            room.id,
                            isMaintenance ? 'available' : 'maintenance',
                          )
                        }
                      >
                        {isMaintenance ? '恢复开放' : '设为维护'}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </Card>
          </section>

          {/* Audit Log */}
          <section className="space-y-3">
            <h2 className="text-sm font-medium text-zinc-900">操作记录</h2>
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-zinc-100 text-left text-xs">
                  <thead className="bg-zinc-50 text-zinc-500">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">时间</th>
                      <th className="px-4 py-2.5 font-medium">操作人</th>
                      <th className="px-4 py-2.5 font-medium">场地</th>
                      <th className="px-4 py-2.5 font-medium">说明</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 bg-white">
                    {logs.slice(0, 20).map((log) => (
                      <tr key={log.id} className="hover:bg-zinc-50/70">
                        <td className="px-4 py-2.5 text-zinc-500 whitespace-nowrap tabular-nums">
                          {formatShortTimestamp(log.timestamp)}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-zinc-800 whitespace-nowrap">
                          {log.actorName}
                        </td>
                        <td className="px-4 py-2.5 text-zinc-600 whitespace-nowrap">
                          {log.roomName}
                        </td>
                        <td className="px-4 py-2.5 text-zinc-700">{log.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </section>
        </>
      )}

      <Modal
        open={rejectTargetId !== null}
        onClose={() => setRejectTargetId(null)}
        size="sm"
        title="驳回申请"
        subtitle="驳回后该时段将立即重新开放"
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="reject-reason" className="mb-1 block text-xs font-medium text-zinc-700">
              驳回原因 <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="reject-reason"
              rows={3}
              value={rejectReason}
              onChange={(e) => {
                setRejectReason(e.target.value);
                setRejectError(null);
              }}
              placeholder="请简要说明原因，便于申请人调整"
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
            />
            {rejectError && (
              <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                {rejectError}
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRejectTargetId(null)}>
              取消
            </Button>
            <Button
              variant="danger"
              loading={isMutating}
              onClick={() => void handleConfirmReject()}
            >
              确认驳回
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
