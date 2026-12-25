import type { ReservationStatus, RoomCategory, User } from '@/types/domain';

export const BUSINESS_RULES = {
  /** 时间槽粒度（分钟） */
  SLOT_MINUTES: 30,
  /** 最短单次预约时长（分钟） */
  MIN_DURATION_MINUTES: 30,
  /** 最长单次预约时长（分钟） */
  MAX_DURATION_MINUTES: 240,
  /** 提前多久允许签到（分钟） */
  CHECK_IN_EARLY_MINUTES: 30,
  /** 开始后多久未签到触发自动释放（分钟） */
  CHECK_IN_GRACE_MINUTES: 15,
  /** 冲突时最多推荐的空闲时段数量 */
  MAX_SUGGESTIONS: 3,
} as const;

/** 参与时间冲突检测的占位状态 */
export const BLOCKING_STATUSES: readonly ReservationStatus[] = [
  'pending',
  'approved',
  'checked_in',
];

/** 不可再变更的终态 */
export const TERMINAL_STATUSES: readonly ReservationStatus[] = [
  'rejected',
  'cancelled',
  'expired_released',
  'completed',
];

export const STATUS_META: Record<
  ReservationStatus,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    blockClass: string;
    dotClass: string;
    description: string;
  }
> = {
  pending: {
    label: '待审核',
    shortLabel: '待审',
    badgeClass: 'bg-amber-50 text-amber-800 ring-amber-200/80',
    blockClass: 'bg-amber-50 border-amber-300/90 text-amber-900',
    dotClass: 'bg-amber-500',
    description: '等待管理员审核确认',
  },
  approved: {
    label: '已通过',
    shortLabel: '已约',
    badgeClass: 'bg-emerald-50 text-emerald-800 ring-emerald-200/80',
    blockClass: 'bg-emerald-50 border-emerald-300/90 text-emerald-900',
    dotClass: 'bg-emerald-600',
    description: '时段已保留，请在规定时间内签到',
  },
  checked_in: {
    label: '使用中',
    shortLabel: '使用',
    badgeClass: 'bg-blue-50 text-blue-800 ring-blue-200/80',
    blockClass: 'bg-blue-50 border-blue-300/90 text-blue-900',
    dotClass: 'bg-blue-600',
    description: '已完成签到，正在使用中',
  },
  completed: {
    label: '已结束',
    shortLabel: '结束',
    badgeClass: 'bg-zinc-100 text-zinc-700 ring-zinc-200',
    blockClass: 'bg-zinc-100 border-zinc-300 text-zinc-600',
    dotClass: 'bg-zinc-500',
    description: '预约已正常结束',
  },
  rejected: {
    label: '未通过',
    shortLabel: '驳回',
    badgeClass: 'bg-rose-50 text-rose-800 ring-rose-200/80',
    blockClass: 'bg-rose-50 border-rose-200 text-rose-700',
    dotClass: 'bg-rose-500',
    description: '审核未通过，该时段已重新开放',
  },
  cancelled: {
    label: '已取消',
    shortLabel: '取消',
    badgeClass: 'bg-zinc-100 text-zinc-600 ring-zinc-200',
    blockClass: 'bg-zinc-50 border-zinc-200 text-zinc-500',
    dotClass: 'bg-zinc-400',
    description: '已取消预约，该时段已重新开放',
  },
  expired_released: {
    label: '逾期释放',
    shortLabel: '释放',
    badgeClass: 'bg-orange-50 text-orange-800 ring-orange-200/80',
    blockClass: 'bg-orange-50 border-orange-200 text-orange-800',
    dotClass: 'bg-orange-500',
    description: '超过签到截止时间未签到，时段已释放',
  },
};

export const CATEGORY_LABELS: Record<RoomCategory, string> = {
  seminar: '研讨室',
  lecture: '路演/报告厅',
  collaboration: '静音协作间',
  rehearsal: '排练/活动厅',
};

export const MOCK_USERS: User[] = [
  {
    id: 'u-lin',
    name: '林知夏',
    department: '计算机与软件学院',
    role: 'user',
    avatarColor: 'bg-zinc-900',
  },
  {
    id: 'u-chen',
    name: '陈宇航',
    department: '建筑与城市规划学院',
    role: 'user',
    avatarColor: 'bg-teal-700',
  },
  {
    id: 'u-admin',
    name: '张明远',
    department: '校园空间管理中心',
    role: 'admin',
    avatarColor: 'bg-slate-700',
  },
];

export const DEFAULT_DEMO_DATE = '2026-12-26';
export const DEFAULT_DEMO_TIME = '10:00';
