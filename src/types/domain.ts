export type UserRole = 'user' | 'admin';

export interface User {
  id: string;
  name: string;
  department: string;
  role: UserRole;
  avatarColor: string;
}

export type RoomCategory = 'seminar' | 'lecture' | 'collaboration' | 'rehearsal';

export type RoomEquipment =
  '投影仪' | '智能白板' | '视频会议' | '音响麦克风' | '静音隔音' | '录制设备';

export interface Room {
  id: string;
  code: string;
  name: string;
  building: string;
  floor: string;
  capacity: number;
  category: RoomCategory;
  equipment: RoomEquipment[];
  openTime: string; // HH:mm
  closeTime: string; // HH:mm
  requiresApproval: boolean;
  /** 教室门口屏幕显示的 4 位签到码 */
  doorCode: string;
  description: string;
  accentColor: string;
  status: 'available' | 'maintenance';
}

export type ReservationStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'checked_in'
  | 'completed'
  | 'cancelled'
  | 'expired_released';

export interface Reservation {
  id: string;
  roomId: string;
  userId: string;
  userName: string;
  userDepartment: string;
  title: string;
  purpose: string;
  attendees: number;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  status: ReservationStatus;
  checkInCode: string;
  checkedInAt?: string;
  rejectReason?: string;
  reviewerName?: string;
  createdAt: string;
  updatedAt: string;
}

export type LogAction =
  | 'create'
  | 'reschedule'
  | 'approve'
  | 'reject'
  | 'check_in'
  | 'complete'
  | 'cancel'
  | 'auto_release'
  | 'room_status';

export interface ReservationLog {
  id: string;
  reservationId: string;
  roomId: string;
  roomName: string;
  action: LogAction;
  actorName: string;
  actorRole: UserRole | 'system';
  summary: string;
  timestamp: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
  status: number;
  details?: Record<string, unknown>;
}

export interface BookingDraft {
  roomId: string;
  date: string;
  startTime: string;
  endTime: string;
  title: string;
  purpose: string;
  attendees: number;
  excludeReservationId?: string;
}

export interface ValidationIssue {
  field: 'roomId' | 'date' | 'time' | 'title' | 'attendees' | 'conflict' | 'roomStatus';
  code:
    | 'ROOM_NOT_FOUND'
    | 'ROOM_MAINTENANCE'
    | 'INVALID_TIME_RANGE'
    | 'NOT_ALIGNED'
    | 'OUTSIDE_OPEN_HOURS'
    | 'DURATION_TOO_SHORT'
    | 'DURATION_TOO_LONG'
    | 'TIME_CONFLICT'
    | 'EMPTY_TITLE'
    | 'INVALID_ATTENDEES'
    | 'EXCEEDS_CAPACITY'
    | 'INVALID_DATE'
    | 'DATE_OUT_OF_RANGE'
    | 'PAST_SLOT';
  message: string;
}

export interface TimeSlotSuggestion {
  startTime: string;
  endTime: string;
}

export interface ConflictCheckResult {
  valid: boolean;
  issues: ValidationIssue[];
  conflicts: Reservation[];
  suggestions: TimeSlotSuggestion[];
}

export interface RoomUtilization {
  roomId: string;
  roomCode: string;
  roomName: string;
  building: string;
  bookedMinutes: number;
  availableMinutes: number;
  utilizationRate: number; // 0..100
  activeCount: number;
  completedCount: number;
  releasedCount: number;
}
