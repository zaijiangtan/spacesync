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
  /** 最多可预约含今天在内的连续天数（3 天 = 今天/明天/后天） */
  MAX_ADVANCE_DAYS: 3,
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
    badgeClass: 'bg-[#fcf7ec] text-[#8f6419] ring-[#e8cfa0]',
    blockClass: 'bg-[#fcf7ec] border-[#d89f3a] text-[#6d4c13]',
    dotClass: 'bg-[#ce9c44]',
    description: '等待管理员审核确认',
  },
  approved: {
    label: '已预约',
    shortLabel: '已约',
    badgeClass: 'bg-[#fdf2f6] text-[#930a41] ring-[#e7bfd0]',
    blockClass: 'bg-[#fdf2f6] border-[#930a41]/60 text-[#6e0730]',
    dotClass: 'bg-[#930a41]',
    description: '时段已锁定，请在规定时间内签到',
  },
  checked_in: {
    label: '使用中',
    shortLabel: '使用',
    badgeClass: 'bg-[#eef4fc] text-[#0a50a7] ring-[#bcd2f0]',
    blockClass: 'bg-[#eef4fc] border-[#0a50a7]/60 text-[#084493]',
    dotClass: 'bg-[#0a50a7]',
    description: '已完成签到，正在使用中',
  },
  completed: {
    label: '已结束',
    shortLabel: '结束',
    badgeClass: 'bg-[#f4f4f4] text-[#555555] ring-[#e0e0e0]',
    blockClass: 'bg-[#f4f4f4] border-[#cfcfcf] text-[#555555]',
    dotClass: 'bg-[#777777]',
    description: '预约已正常结束',
  },
  rejected: {
    label: '未通过',
    shortLabel: '驳回',
    badgeClass: 'bg-[#f9eff2] text-[#7a1e3c] ring-[#e1c4ce]',
    blockClass: 'bg-[#f9eff2] border-[#c492a2] text-[#6b1a34]',
    dotClass: 'bg-[#a20a47]',
    description: '审核未通过，该时段已重新开放',
  },
  cancelled: {
    label: '已取消',
    shortLabel: '取消',
    badgeClass: 'bg-[#f5f5f5] text-[#666666] ring-[#e5e5e5]',
    blockClass: 'bg-[#f5f5f5] border-[#d4d4d4] text-[#666666]',
    dotClass: 'bg-[#999999]',
    description: '已取消预约，该时段已重新开放',
  },
  expired_released: {
    label: '逾期释放',
    shortLabel: '释放',
    badgeClass: 'bg-[#f8f1eb] text-[#8a4f23] ring-[#e4cab4]',
    blockClass: 'bg-[#f8f1eb] border-[#d7a47b] text-[#73411c]',
    dotClass: 'bg-[#c5793a]',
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
    avatarColor: 'bg-[#930a41]',
  },
  {
    id: 'u-chen',
    name: '陈宇航',
    department: '建筑与城市规划学院',
    role: 'user',
    avatarColor: 'bg-[#0a50a7]',
  },
  {
    id: 'u-admin',
    name: '张明远',
    department: '校园空间管理中心',
    role: 'admin',
    avatarColor: 'bg-[#2f131e]',
  },
];

export const DEFAULT_DEMO_DATE = '2026-12-26';
export const DEFAULT_DEMO_TIME = '10:00';
