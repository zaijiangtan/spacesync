import { Clock, Search, X } from 'lucide-react';
import { BUSINESS_RULES, CATEGORY_LABELS } from '@/config/rules';
import { generateTimeOptions } from '@/lib/time';
import type { RoomCategory } from '@/types/domain';
import { cn } from '@/lib/cn';
import { Select } from '@/components/ui/Select';

export interface RoomFilterValue {
  keyword: string;
  building: string;
  category: RoomCategory | 'all';
  minCapacity: number;
  onlyAvailable: boolean;
  slotStart: string;
  slotEnd: string;
}

const SLOT_OPTIONS = generateTimeOptions('08:00', '22:00', BUSINESS_RULES.SLOT_MINUTES);
const START_SLOT_OPTIONS = [
  { value: '', label: '开始不限' },
  ...SLOT_OPTIONS.slice(0, -1).map((t) => ({ value: t, label: t })),
];
const END_SLOT_OPTIONS = [
  { value: '', label: '结束不限' },
  ...SLOT_OPTIONS.slice(1).map((t) => ({ value: t, label: t })),
];

interface RoomFilterBarProps {
  value: RoomFilterValue;
  buildings: string[];
  onChange: (next: RoomFilterValue) => void;
  onReset: () => void;
  totalMatched: number;
}

export function RoomFilterBar({
  value,
  buildings,
  onChange,
  onReset,
  totalMatched,
}: RoomFilterBarProps) {
  const hasSlotRange = value.slotStart !== '' || value.slotEnd !== '';
  const slotInvalid =
    value.slotStart !== '' && value.slotEnd !== '' && value.slotStart >= value.slotEnd;

  const hasActiveFilter =
    value.keyword.trim() !== '' ||
    value.building !== 'all' ||
    value.category !== 'all' ||
    value.minCapacity > 0 ||
    value.onlyAvailable ||
    hasSlotRange;

  const buildingOptions = [
    { value: 'all', label: '全部楼宇' },
    ...buildings.map((b) => ({ value: b, label: b })),
  ];

  const categoryOptions = [
    { value: 'all', label: '全部类型' },
    ...(Object.keys(CATEGORY_LABELS) as RoomCategory[]).map((key) => ({
      value: key,
      label: CATEGORY_LABELS[key],
    })),
  ];

  const capacityOptions = [
    { value: '0', label: '不限人数' },
    { value: '6', label: '6 人以上' },
    { value: '12', label: '12 人以上' },
    { value: '24', label: '24 人以上' },
    { value: '40', label: '40 人以上' },
  ];

  return (
    <div className="space-y-2.5">
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#888888]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={value.keyword}
              onChange={(e) => onChange({ ...value, keyword: e.target.value })}
              placeholder="搜索场地编号、楼宇或设备"
              className="h-9 w-full rounded-[3px] border border-[#e0e0e0] bg-white pr-3 pl-8 text-xs text-[#222222] placeholder:text-[#999999] transition-colors hover:border-[#930a41]/60 focus:border-[#930a41] focus:outline-none focus:ring-2 focus:ring-[#930a41]/10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="按楼宇筛选"
              value={value.building}
              options={buildingOptions}
              onChange={(next) => onChange({ ...value, building: next })}
              className="text-xs"
              wrapperClassName="w-[118px]"
            />

            <Select
              aria-label="按类型筛选"
              value={value.category}
              options={categoryOptions}
              onChange={(next) => onChange({ ...value, category: next as RoomCategory | 'all' })}
              className="text-xs"
              wrapperClassName="w-[128px]"
            />

            <Select
              aria-label="按最小容量筛选"
              value={String(value.minCapacity)}
              options={capacityOptions}
              onChange={(next) => onChange({ ...value, minCapacity: Number(next) })}
              className="text-xs"
              wrapperClassName="w-[116px]"
            />

            <button
              type="button"
              onClick={() => onChange({ ...value, onlyAvailable: !value.onlyAvailable })}
              className={cn(
                'h-9 rounded-[3px] border px-3 text-xs font-medium transition-colors whitespace-nowrap',
                value.onlyAvailable
                  ? 'border-[#930a41] bg-[#930a41] text-white'
                  : 'border-[#e0e0e0] bg-white text-[#333333] hover:border-[#930a41]/60 hover:text-[#930a41]',
              )}
            >
              仅看可约
            </button>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex h-9 items-center gap-1 rounded-[3px] px-2 text-xs text-[#666666] hover:bg-zinc-200/60 hover:text-[#930a41] whitespace-nowrap"
              >
                <X className="h-3.5 w-3.5" />
                重置
              </button>
            )}
          </div>
        </div>

        <span className="text-xs text-[#666666] whitespace-nowrap tabular-nums">
          共{' '}
          <strong className="font-editorial text-sm font-bold text-[#930a41]">
            {totalMatched}
          </strong>{' '}
          间场地
        </span>
      </div>

      {/* Reverse-lookup empty rooms by target time range */}
      <div className="flex flex-wrap items-center gap-2 rounded-[4px] border border-[#ece9e2] bg-white/80 px-3.5 py-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534e]">
          <Clock className="h-3.5 w-3.5 text-[#9a1647]/70" aria-hidden="true" />
          按时段找空房
        </span>
        <Select
          aria-label="目标开始时段"
          value={value.slotStart}
          options={START_SLOT_OPTIONS}
          onChange={(next) => onChange({ ...value, slotStart: next })}
          className="h-8 text-xs tabular-nums"
          wrapperClassName="w-[104px]"
        />
        <span className="text-xs text-[#a8a29e]">至</span>
        <Select
          aria-label="目标结束时段"
          value={value.slotEnd}
          options={END_SLOT_OPTIONS}
          onChange={(next) => onChange({ ...value, slotEnd: next })}
          className="h-8 text-xs tabular-nums"
          wrapperClassName="w-[104px]"
        />
        {hasSlotRange && (
          <button
            type="button"
            onClick={() => onChange({ ...value, slotStart: '', slotEnd: '' })}
            className="inline-flex h-8 items-center gap-1 rounded-[3px] px-2 text-xs text-[#78716c] hover:text-[#9a1647]"
          >
            清除时段
          </button>
        )}
        {slotInvalid ? (
          <span className="text-xs font-medium text-[#9a1647]">结束时间须晚于开始时间</span>
        ) : value.slotStart && value.slotEnd ? (
          <span className="text-xs text-[#1456a8] tabular-nums">
            已筛选 {value.slotStart}–{value.slotEnd} 无冲突且开放的场地
          </span>
        ) : (
          <span className="hidden text-[11px] text-[#a8a29e] sm:inline">
            选定起止时间后仅展示该时段空闲场地
          </span>
        )}
      </div>
    </div>
  );
}
