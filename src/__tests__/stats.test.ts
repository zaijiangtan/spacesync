import { describe, expect, it } from 'vitest';
import {
  calculateOverviewMetrics,
  calculateRoomUtilizations,
  calculateStatusBreakdown,
} from '@/lib/stats';
import type { Reservation, Room } from '@/types/domain';

const rooms: Room[] = [
  {
    id: 'r1',
    code: 'A101',
    name: 'A101',
    building: 'A',
    floor: '1F',
    capacity: 10,
    category: 'seminar',
    equipment: [],
    openTime: '08:00',
    closeTime: '18:00', // 600 min
    requiresApproval: false,
    doorCode: '1111',
    description: '',
    accentColor: '#000',
    status: 'available',
  },
];

const reservations: Reservation[] = [
  {
    id: '1',
    roomId: 'r1',
    userId: 'u1',
    userName: 'A',
    userDepartment: 'CS',
    title: '已通过',
    purpose: '',
    attendees: 5,
    date: '2026-12-26',
    startTime: '09:00',
    endTime: '11:00', // 120 min
    status: 'approved',
    checkInCode: '1111',
    createdAt: '',
    updatedAt: '',
  },
  {
    id: '2',
    roomId: 'r1',
    userId: 'u1',
    userName: 'A',
    userDepartment: 'CS',
    title: '已完成',
    purpose: '',
    attendees: 5,
    date: '2026-12-26',
    startTime: '14:00',
    endTime: '15:30', // 90 min
    status: 'completed',
    checkInCode: '2222',
    createdAt: '',
    updatedAt: '',
  },
  {
    id: '3',
    roomId: 'r1',
    userId: 'u1',
    userName: 'A',
    userDepartment: 'CS',
    title: '已取消不计入使用率',
    purpose: '',
    attendees: 5,
    date: '2026-12-26',
    startTime: '16:00',
    endTime: '18:00',
    status: 'cancelled',
    checkInCode: '3333',
    createdAt: '',
    updatedAt: '',
  },
];

describe('stats calculations', () => {
  it('excludes cancelled bookings from utilization rate', () => {
    const [util] = calculateRoomUtilizations(rooms, reservations, '2026-12-26');
    expect(util.bookedMinutes).toBe(210);
    expect(util.availableMinutes).toBe(600);
    expect(util.utilizationRate).toBe(35);
    expect(util.releasedCount).toBe(1);
  });

  it('computes overview metrics and status breakdown accurately', () => {
    const overview = calculateOverviewMetrics(rooms, reservations, '2026-12-26');
    expect(overview.availableRooms).toBe(1);
    expect(overview.activeDayBookings).toBe(1);
    expect(overview.avgUtilization).toBe(35);

    const breakdown = calculateStatusBreakdown(reservations);
    expect(breakdown.map((b) => [b.status, b.value])).toEqual([
      ['approved', 1],
      ['completed', 1],
      ['cancelled', 1],
    ]);
  });
});
