import { beforeEach, describe, expect, it } from 'vitest';
import {
  ApiError,
  mockCancelReservation,
  mockCheckInReservation,
  mockCreateReservation,
  mockListReservations,
  mockRescheduleReservation,
  mockResetDemo,
  mockUpdateDemoClock,
  mockUpdateRoomStatus,
} from '@/api/mockServer';
import { MOCK_USERS } from '@/config/rules';

const userLin = MOCK_USERS[0];
const userChen = MOCK_USERS[1];
const admin = MOCK_USERS[2];

describe('mockServer atomic rules and state machine', () => {
  beforeEach(() => {
    mockResetDemo();
    mockUpdateDemoClock('2026-12-26', '10:00');
  });

  it('auto-confirms bookings immediately, blocks overlap, and allows reschedule excluding self', () => {
    const created = mockCreateReservation({
      actor: userLin,
      draft: {
        roomId: 'room-a301',
        date: '2026-12-26',
        startTime: '11:30',
        endTime: '13:00',
        title: '单测预约流程',
        purpose: '验证冲突与改期',
        attendees: 5,
      },
    });
    expect(created.status).toBe('approved');
    expect(created.checkInCode).toBe('4821'); // matches A301 doorCode

    // 另一用户尝试预约重叠时段应返回 409 冲突
    expect(() =>
      mockCreateReservation({
        actor: userChen,
        draft: {
          roomId: 'room-a301',
          date: '2026-12-26',
          startTime: '12:00',
          endTime: '13:30',
          title: '重叠预约',
          purpose: '',
          attendees: 4,
        },
      }),
    ).toThrowError(ApiError);

    // 本人改期与自身原时段有交叠应成功且保持已预约状态
    const moved = mockRescheduleReservation({
      reservationId: created.id,
      actor: userLin,
      draft: {
        roomId: 'room-a301',
        date: '2026-12-26',
        startTime: '12:00',
        endTime: '13:30',
        title: '单测预约流程（已改期）',
        purpose: '验证自身排除',
        attendees: 5,
      },
    });
    expect(moved.startTime).toBe('12:00');
    expect(moved.status).toBe('approved');

    // 取消后释放时段
    const cancelled = mockCancelReservation(moved.id, userLin);
    expect(cancelled.status).toBe('cancelled');
  });

  it('validates door check-in code inside window and auto-releases when clock passes deadline', () => {
    // res-1001 is A301 10:00–11:30 (doorCode 4821); window 09:30–10:15
    expect(() => mockCheckInReservation('res-1001', '0000', userLin)).toThrowError(/不正确/);
    const checked = mockCheckInReservation('res-1001', '4821', userLin);
    expect(checked.status).toBe('checked_in');

    // 重置并推进时间到 10:20（超过 10:15），无需手动扫描即自动释放
    mockResetDemo();
    const clockResult = mockUpdateDemoClock('2026-12-26', '10:20');
    expect(clockResult.releasedCount).toBe(1);
    const after = mockListReservations().find((r) => r.id === 'res-1001')!;
    expect(after.status).toBe('expired_released');
  });

  it('allows only admins to toggle room maintenance and restore availability', () => {
    expect(() => mockUpdateRoomStatus('room-a305', 'available', userLin)).toThrowError(/管理员/);
    const restored = mockUpdateRoomStatus('room-a305', 'available', admin);
    expect(restored.status).toBe('available');
    const back = mockUpdateRoomStatus('room-a305', 'maintenance', admin);
    expect(back.status).toBe('maintenance');
  });
});
