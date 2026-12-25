import { executeRequest, type RequestOptions } from '@/api/client';
import {
  mockApproveReservation,
  mockCancelReservation,
  mockCheckInReservation,
  mockCompleteReservation,
  mockCreateReservation,
  mockGetBootstrap,
  mockGetRoom,
  mockListLogs,
  mockListReservations,
  mockListRooms,
  mockRejectReservation,
  mockRescheduleReservation,
  mockResetDemo,
  mockRunAutoRelease,
  mockUpdateDemoClock,
  mockUpdateRoomStatus,
} from '@/api/mockServer';
import type { BookingDraft, Room, User } from '@/types/domain';

export const spaceApi = {
  bootstrap: (options?: RequestOptions) => executeRequest(() => mockGetBootstrap(), options),
  listRooms: (options?: RequestOptions) => executeRequest(() => mockListRooms(), options),
  getRoom: (roomId: string, options?: RequestOptions) =>
    executeRequest(() => mockGetRoom(roomId), options),
  listReservations: (options?: RequestOptions) =>
    executeRequest(() => mockListReservations(), options),
  listLogs: (options?: RequestOptions) => executeRequest(() => mockListLogs(), options),
  createReservation: (draft: BookingDraft, actor: User, options?: RequestOptions) =>
    executeRequest(() => mockCreateReservation({ draft, actor }), options),
  rescheduleReservation: (
    reservationId: string,
    draft: Omit<BookingDraft, 'excludeReservationId'>,
    actor: User,
    options?: RequestOptions,
  ) => executeRequest(() => mockRescheduleReservation({ reservationId, draft, actor }), options),
  approveReservation: (reservationId: string, actor: User, options?: RequestOptions) =>
    executeRequest(() => mockApproveReservation(reservationId, actor), options),
  rejectReservation: (
    reservationId: string,
    reason: string,
    actor: User,
    options?: RequestOptions,
  ) => executeRequest(() => mockRejectReservation(reservationId, reason, actor), options),
  cancelReservation: (reservationId: string, actor: User, options?: RequestOptions) =>
    executeRequest(() => mockCancelReservation(reservationId, actor), options),
  checkInReservation: (
    reservationId: string,
    code: string,
    actor: User,
    options?: RequestOptions,
  ) => executeRequest(() => mockCheckInReservation(reservationId, code, actor), options),
  completeReservation: (reservationId: string, actor: User, options?: RequestOptions) =>
    executeRequest(() => mockCompleteReservation(reservationId, actor), options),
  runAutoRelease: (options?: RequestOptions) => executeRequest(() => mockRunAutoRelease(), options),
  updateRoomStatus: (
    roomId: string,
    status: Room['status'],
    actor: User,
    options?: RequestOptions,
  ) => executeRequest(() => mockUpdateRoomStatus(roomId, status, actor), options),
  updateDemoClock: (demoDate: string, demoTime: string, options?: RequestOptions) =>
    executeRequest(() => mockUpdateDemoClock(demoDate, demoTime), { ...options, delayMs: 60 }),
  resetDemo: (options?: RequestOptions) =>
    executeRequest(() => mockResetDemo(), { ...options, delayMs: 120 }),
};
