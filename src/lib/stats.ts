import { STATUS_META } from '@/config/rules';
import { parseTimeToMinutes } from '@/lib/time';
import type { Reservation, ReservationStatus, Room, RoomUtilization } from '@/types/domain';

const UTILIZATION_STATUSES: readonly ReservationStatus[] = ['approved', 'checked_in', 'completed'];

/** 计算指定日期各场地的使用率统计（纯函数） */
export function calculateRoomUtilizations(
  rooms: Room[],
  reservations: Reservation[],
  date: string,
): RoomUtilization[] {
  return rooms.map((room) => {
    const open = parseTimeToMinutes(room.openTime) ?? 0;
    const close = parseTimeToMinutes(room.closeTime) ?? 0;
    const availableMinutes = Math.max(0, close - open);

    const dayItems = reservations.filter((r) => r.roomId === room.id && r.date === date);
    let bookedMinutes = 0;
    let activeCount = 0;
    let completedCount = 0;
    let releasedCount = 0;

    for (const item of dayItems) {
      if (UTILIZATION_STATUSES.includes(item.status)) {
        const s = parseTimeToMinutes(item.startTime);
        const e = parseTimeToMinutes(item.endTime);
        if (s !== null && e !== null && e > s) {
          bookedMinutes += e - s;
        }
      }
      if (item.status === 'pending' || item.status === 'approved' || item.status === 'checked_in') {
        activeCount += 1;
      } else if (item.status === 'completed') {
        completedCount += 1;
      } else if (item.status === 'expired_released' || item.status === 'cancelled') {
        releasedCount += 1;
      }
    }

    const rate =
      availableMinutes > 0
        ? Math.min(100, Math.round((bookedMinutes / availableMinutes) * 1000) / 10)
        : 0;

    return {
      roomId: room.id,
      roomCode: room.code,
      roomName: room.name,
      building: room.building,
      bookedMinutes,
      availableMinutes,
      utilizationRate: rate,
      activeCount,
      completedCount,
      releasedCount,
    };
  });
}

/** 计算状态分布，供看板图表展示 */
export function calculateStatusBreakdown(
  reservations: Reservation[],
): Array<{ status: ReservationStatus; name: string; value: number }> {
  const counts = new Map<ReservationStatus, number>();
  for (const r of reservations) {
    counts.set(r.status, (counts.get(r.status) ?? 0) + 1);
  }
  const order: ReservationStatus[] = [
    'approved',
    'pending',
    'checked_in',
    'completed',
    'expired_released',
    'cancelled',
    'rejected',
  ];
  return order
    .map((status) => ({
      status,
      name: STATUS_META[status].label,
      value: counts.get(status) ?? 0,
    }))
    .filter((entry) => entry.value > 0);
}

/** 计算全局汇总指标 */
export function calculateOverviewMetrics(rooms: Room[], reservations: Reservation[], date: string) {
  const dayUtilizations = calculateRoomUtilizations(rooms, reservations, date);
  const availableRooms = rooms.filter((r) => r.status === 'available').length;
  const pendingCount = reservations.filter((r) => r.status === 'pending').length;
  const dayReservations = reservations.filter((r) => r.date === date);
  const avgUtilization =
    dayUtilizations.length > 0
      ? Math.round(
          (dayUtilizations.reduce((sum, item) => sum + item.utilizationRate, 0) /
            dayUtilizations.length) *
            10,
        ) / 10
      : 0;
  const activeDayBookings = dayReservations.filter(
    (r) => r.status === 'pending' || r.status === 'approved' || r.status === 'checked_in',
  ).length;
  const totalReleased = reservations.filter(
    (r) => r.status === 'expired_released' || r.status === 'cancelled',
  ).length;

  return {
    totalRooms: rooms.length,
    availableRooms,
    pendingCount,
    avgUtilization,
    activeDayBookings,
    totalReleased,
  };
}
