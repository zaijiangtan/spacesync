import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Download, KeyRound, Lock, RefreshCw } from 'lucide-react';
import { exportLogsToCsv } from '@/lib/csv';
import { calculateRoomUtilizations, calculateStatusBreakdown } from '@/lib/stats';
import { formatShortTimestamp } from '@/lib/time';
import { useSpaceStore } from '@/store/useSpaceStore';
import { UtilizationChart } from '@/components/admin/UtilizationChart';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';

export function AdminDashboardPage() {
  const rooms = useSpaceStore((s) => s.rooms);
  const reservations = useSpaceStore((s) => s.reservations);
  const logs = useSpaceStore((s) => s.logs);
  const currentUser = useSpaceStore((s) => s.currentUser);
  const selectedDate = useSpaceStore((s) => s.selectedDate);
  const demoDate = useSpaceStore((s) => s.demoDate);
  const isMutating = useSpaceStore((s) => s.isMutating);
  const error = useSpaceStore((s) => s.error);
  const refreshData = useSpaceStore((s) => s.refreshData);
  const updateRoomStatus = useSpaceStore((s) => s.updateRoomStatus);

  const utilizations = useMemo(
    () => calculateRoomUtilizations(rooms, reservations, selectedDate),
    [rooms, reservations, selectedDate],
  );
  const breakdown = useMemo(() => calculateStatusBreakdown(reservations), [reservations]);

  // 路由守卫：普通用户无权访问场地管理后台
  if (currentUser.role !== 'admin') {
    return (
      <EmptyState
        icon={<Lock className="h-5 w-5" />}
        title="仅管理员可访问"
        description="当前账号没有场地管理与统计查看权限。如需管理，请从右上角切换管理员账号。"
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="flex items-center gap-2.5 text-[22px] font-semibold tracking-tight text-[#111111]">
            <span className="h-5 w-[3px] bg-[#930a41]" aria-hidden="true" />
            场地管理
          </h1>
          <p className="mt-1 text-sm text-[#666666]">
            管理各场地开放状态、查看教室门口签到码、使用率统计与操作记录。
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
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => void refreshData()} />
      ) : (
        <>
          {/* Room Status & Door Check-In Codes */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#111111]">场地状态与门口签到码</h2>
              <span className="text-xs text-[#666666]">
                门口签到码用于现场电子屏显示；逾期未签预约会随时间自动释放
              </span>
            </div>

            <Card className="divide-y divide-[#efefef] overflow-hidden border-t-2 border-t-[#930a41]">
              {rooms.map((room) => {
                const isMaintenance = room.status === 'maintenance';
                return (
                  <div
                    key={room.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="font-editorial inline-flex h-6 w-12 shrink-0 items-center justify-center rounded-[2px] bg-[#fdf2f6] text-[11px] font-bold text-[#930a41]">
                        {room.code}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#111111]">{room.name}</p>
                        <p className="text-[11px] text-[#666666] tabular-nums">
                          {room.building} {room.floor} · {room.capacity} 人 · {room.openTime}–
                          {room.closeTime}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#e5e5e5] bg-[#fafaf9] px-2.5 py-1 text-[11px] text-[#555555]"
                        title="教室门口显示屏上的 4 位签到码"
                      >
                        <KeyRound className="h-3 w-3 text-[#ce9c44]" />
                        门口码
                        <strong className="font-mono text-xs font-bold tracking-widest text-[#111111]">
                          {room.doorCode}
                        </strong>
                      </span>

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

          {/* Utilization Charts */}
          <UtilizationChart utilizations={utilizations} breakdown={breakdown} date={selectedDate} />

          {/* Operation Log */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-[#111111]">操作记录</h2>
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#efefef] text-left text-xs">
                  <thead className="bg-[#f8f8f7] text-[#666666]">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">时间</th>
                      <th className="px-4 py-2.5 font-medium">操作人</th>
                      <th className="px-4 py-2.5 font-medium">场地</th>
                      <th className="px-4 py-2.5 font-medium">说明</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#efefef] bg-white">
                    {logs.slice(0, 20).map((log) => (
                      <tr key={log.id} className="hover:bg-[#fafaf9]">
                        <td className="px-4 py-2.5 text-[#666666] whitespace-nowrap tabular-nums">
                          {formatShortTimestamp(log.timestamp)}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-[#222222] whitespace-nowrap">
                          {log.actorName}
                        </td>
                        <td className="px-4 py-2.5 text-[#555555] whitespace-nowrap">
                          {log.roomName}
                        </td>
                        <td className="px-4 py-2.5 text-[#333333]">{log.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </section>
        </>
      )}
    </div>
  );
}
