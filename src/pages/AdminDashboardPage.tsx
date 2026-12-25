import { useMemo, useState } from 'react';
import { Check, Download, RefreshCw, ShieldAlert, TimerOff, X } from 'lucide-react';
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
  const setCurrentUser = useSpaceStore((s) => s.setCurrentUser);
  const selectedDate = useSpaceStore((s) => s.selectedDate);
  const demoDate = useSpaceStore((s) => s.demoDate);
  const demoTime = useSpaceStore((s) => s.demoTime);
  const isMutating = useSpaceStore((s) => s.isMutating);
  const error = useSpaceStore((s) => s.error);
  const refreshData = useSpaceStore((s) => s.refreshData);
  const approveBooking = useSpaceStore((s) => s.approveBooking);
  const rejectBooking = useSpaceStore((s) => s.rejectBooking);
  const runAutoReleaseScan = useSpaceStore((s) => s.runAutoReleaseScan);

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

  const isAdmin = currentUser.role === 'admin';

  const handleConfirmReject = async () => {
    if (!rejectTargetId) return;
    if (rejectReason.trim().length < 2) {
      setRejectError('请填写至少 2 个字的驳回原因');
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
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">审批中心与运营看板</h1>
          <p className="mt-1 text-sm text-slate-500">
            集中处理待审预约、巡检超时未签到自动释放，并查看场地使用率与完整操作审计日志。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportLogsToCsv(logs, `spacesync-logs-${demoDate}.csv`)}
          >
            <Download className="h-3.5 w-3.5" />
            导出日志 CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void refreshData()}>
            <RefreshCw className="h-3.5 w-3.5" />
            刷新数据
          </Button>
          <Button
            size="sm"
            variant={expiredCandidates.length > 0 ? 'danger' : 'primary'}
            loading={isMutating}
            onClick={() => void runAutoReleaseScan()}
          >
            <TimerOff className="h-3.5 w-3.5" />
            扫描超时释放（{expiredCandidates.length}）
          </Button>
        </div>
      </div>

      {!isAdmin && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5 text-xs text-amber-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">当前为普通预约者视角（{currentUser.name}）</p>
              <p className="mt-0.5 text-amber-800">
                可浏览看板与日志，但执行「通过 / 驳回」需要场地管理员权限。
              </p>
            </div>
          </div>
          <Button size="sm" onClick={() => setCurrentUser('u-admin')}>
            一键切换管理员（张明远）
          </Button>
        </div>
      )}

      {error ? (
        <ErrorState message={error} onRetry={() => void refreshData()} />
      ) : (
        <>
          {/* Pending Approval Queue */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                待审批队列（{pendingList.length} 条）
              </h2>
              <span className="text-xs text-slate-500">
                审批通过时服务端会再次复核时间冲突，防止竞态双订
              </span>
            </div>

            {pendingList.length === 0 ? (
              <EmptyState
                title="所有待审预约已处理完毕"
                description="新提交且需要审批的场地预约会自动出现在这里。"
              />
            ) : (
              <div className="space-y-3">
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
                              待审批
                            </Badge>
                            <span className="text-xs font-semibold text-slate-500">
                              {room?.name ?? item.roomId}
                            </span>
                            <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                          </div>
                          <p className="mt-1 text-xs text-slate-600 tabular-nums">
                            {item.date} {item.startTime}–{item.endTime} · {item.userName}（
                            {item.userDepartment}）· 预计 {item.attendees} 人
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">用途：{item.purpose}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            size="sm"
                            variant="success"
                            disabled={!isAdmin || isMutating}
                            onClick={() => void approveBooking(item.id)}
                          >
                            <Check className="h-3.5 w-3.5" />
                            通过并锁定
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={!isAdmin || isMutating}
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

          {/* Audit Log */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                操作审计日志（最近 {Math.min(logs.length, 20)} 条）
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                当前巡检时钟：{demoDate} {demoTime}
              </span>
            </div>

            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">时间</th>
                      <th className="px-4 py-3 font-semibold">动作</th>
                      <th className="px-4 py-3 font-semibold">操作人</th>
                      <th className="px-4 py-3 font-semibold">场地</th>
                      <th className="px-4 py-3 font-semibold">摘要</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {logs.slice(0, 20).map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap tabular-nums">
                          {formatShortTimestamp(log.timestamp)}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700">
                            {log.action}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 font-medium text-slate-800 whitespace-nowrap">
                          {log.actorName}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                          {log.roomName}
                        </td>
                        <td className="px-4 py-2.5 text-slate-700">{log.summary}</td>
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
        title="驳回预约申请"
        subtitle="驳回后时间槽将立即释放，并通知申请人原因"
      >
        <div className="space-y-4">
          <div>
            <label
              htmlFor="reject-reason"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              驳回原因 <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="reject-reason"
              rows={3}
              value={rejectReason}
              onChange={(e) => {
                setRejectReason(e.target.value);
                setRejectError(null);
              }}
              placeholder="例如：该时段场地需临时预留给学院评审会，建议改约 B204。"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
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
              确认驳回并释放槽位
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
