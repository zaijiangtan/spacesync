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

  const upcomingByRoom = useMemo(() => {
    const map = new Map<string, typeof reservations>();
    const active = reservations
      .filter((r) => r.status === 'approved')
      .sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`));
    for (const r of active) {
      const list = map.get(r.roomId) ?? [];
      list.push(r);
      map.set(r.roomId, list);
    }
    return map;
  }, [reservations]);

  const upcomingList = useMemo(
    () =>
      reservations
        .filter((r) => r.status === 'approved')
        .sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`)),
    [reservations],
  );

  const roomMap = useMemo(() => new Map(rooms.map((r) => [r.id, r])), [rooms]);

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
            className="inline-flex h-9 items-center rounded-[3px] bg-[#9a1647] px-4 text-xs font-medium text-white hover:bg-[#83113b]"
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
          <h1 className="flex items-center gap-2.5 text-[22px] font-semibold tracking-tight text-[#1f242d]">
            <span className="h-5 w-[3px] bg-[#9a1647]" aria-hidden="true" />
            场地管理
          </h1>
          <p className="mt-1 text-sm text-[#78716c]">
            管理各场地开放状态、核验每笔预约的独立签到码、查看使用率与操作记录。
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
          {/* Room Status Management */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#1f242d]">场地开放状态</h2>
              <span className="text-xs text-[#78716c]">
                维护中场地暂停接受新预约；右侧展示该场地最近一笔待签预约的专属码
              </span>
            </div>

            <Card className="divide-y divide-[#f0ede7] overflow-hidden border-t-2 border-t-[#9a1647]">
              {rooms.map((room) => {
                const isMaintenance = room.status === 'maintenance';
                const nextBooking = upcomingByRoom.get(room.id)?.[0];
                return (
                  <div
                    key={room.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="font-editorial inline-flex h-6 w-12 shrink-0 items-center justify-center rounded-[2px] bg-[#fcf4f7] text-[11px] font-bold text-[#9a1647]">
                        {room.code}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#1f242d]">{room.name}</p>
                        <p className="text-[11px] text-[#78716c] tabular-nums">
                          {room.building} {room.floor} · {room.capacity} 人 · {room.openTime}–
                          {room.closeTime}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      {nextBooking ? (
                        <span
                          className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#e8e5df] bg-[#faf9f7] px-2.5 py-1 text-[11px] text-[#57534e] tabular-nums"
                          title={`绑定预约：${nextBooking.title}（${nextBooking.startTime}–${nextBooking.endTime}）`}
                        >
                          <KeyRound className="h-3 w-3 text-[#c89b3c]" />
                          {nextBooking.startTime} 场次
                          <strong className="font-mono text-xs font-bold tracking-widest text-[#1f242d]">
                            {nextBooking.checkInCode}
                          </strong>
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#a8a29e]">暂无待签场次</span>
                      )}

                      <Badge
                        className={
                          isMaintenance
                            ? 'bg-[#f4f4f4] text-[#666666] ring-[#d8d8d8]'
                            : 'bg-[#fcf4f7] text-[#9a1647] ring-[#ebd2db]'
                        }
                        dotClass={isMaintenance ? 'bg-[#999999]' : 'bg-[#9a1647]'}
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

          {/* Upcoming Bookings & Per-Booking Unique Codes */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#1f242d]">
                待签到预约签到码（{upcomingList.length}）
              </h2>
              <span className="text-xs text-[#78716c]">
                每笔预约独立生成，改期自动换新，核销或逾期后失效
              </span>
            </div>
            {upcomingList.length === 0 ? (
              <EmptyState title="暂无待签到预约" description="新预约创建后会自动生成专属签到码。" />
            ) : (
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-[#f0ede7] text-left text-xs">
                    <thead className="bg-[#faf9f7] text-[#78716c]">
                      <tr>
                        <th className="px-4 py-2.5 font-medium">场地</th>
                        <th className="px-4 py-2.5 font-medium">时段</th>
                        <th className="px-4 py-2.5 font-medium">主题</th>
                        <th className="px-4 py-2.5 font-medium">预约人</th>
                        <th className="px-4 py-2.5 font-medium">专属签到码</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0ede7] bg-white">
                      {upcomingList.map((item) => {
                        const room = roomMap.get(item.roomId);
                        return (
                          <tr key={item.id} className="hover:bg-[#faf9f7]">
                            <td className="font-editorial px-4 py-2.5 font-bold text-[#9a1647] whitespace-nowrap">
                              {room?.code ?? item.roomId}
                            </td>
                            <td className="px-4 py-2.5 text-[#57534e] whitespace-nowrap tabular-nums">
                              {item.date} {item.startTime}–{item.endTime}
                            </td>
                            <td className="px-4 py-2.5 font-medium text-[#1f242d]">{item.title}</td>
                            <td className="px-4 py-2.5 text-[#57534e] whitespace-nowrap">
                              {item.userName}
                            </td>
                            <td className="px-4 py-2.5 whitespace-nowrap">
                              <span className="rounded-[2px] bg-[#fcf4f7] px-2 py-0.5 font-mono text-xs font-bold tracking-widest text-[#9a1647] ring-1 ring-[#ebd2db]">
                                {item.checkInCode}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </section>

          {/* Utilization Charts */}
          <UtilizationChart utilizations={utilizations} breakdown={breakdown} date={selectedDate} />

          {/* Operation Log */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-[#1f242d]">操作记录</h2>
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#f0ede7] text-left text-xs">
                  <thead className="bg-[#faf9f7] text-[#78716c]">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">时间</th>
                      <th className="px-4 py-2.5 font-medium">操作人</th>
                      <th className="px-4 py-2.5 font-medium">场地</th>
                      <th className="px-4 py-2.5 font-medium">说明</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0ede7] bg-white">
                    {logs.slice(0, 20).map((log) => (
                      <tr key={log.id} className="hover:bg-[#faf9f7]">
                        <td className="px-4 py-2.5 text-[#78716c] whitespace-nowrap tabular-nums">
                          {formatShortTimestamp(log.timestamp)}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-[#1f242d] whitespace-nowrap">
                          {log.actorName}
                        </td>
                        <td className="px-4 py-2.5 text-[#57534e] whitespace-nowrap">
                          {log.roomName}
                        </td>
                        <td className="px-4 py-2.5 text-[#44403c]">{log.summary}</td>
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
