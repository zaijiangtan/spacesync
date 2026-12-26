import { useMemo } from 'react';
import { Clock, RotateCcw, Search, X } from 'lucide-react';
import { BUSINESS_RULES, CATEGORY_LABELS } from '@/config/rules';
import { formatMinutesToTime, generateTimeOptions, parseTimeToMinutes } from '@/lib/time';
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

const ALL_SLOTS = generateTimeOptions('08:00', '22:00', BUSINESS_RULES.SLOT_MINUTES);

interface RoomFilterBarProps {
  value: RoomFilterValue;
  buildings: string[];
  selectedDate: string;
  nowDate: string;
  nowTime: string;
  onChange: (next: RoomFilterValue) => void;
  onReset: () => void;
  totalMatched: number;
}

export function RoomFilterBar({
  value,
  buildings,
  selectedDate,
  nowDate,
  nowTime,
  onChange,
  onReset,
  totalMatched,
}: RoomFilterBarProps) {
  const isToday = selectedDate === nowDate;
  const minStartMin = useMemo(() => {
    if (!isToday) return 8 * 60;
    const nowMin = parseTimeToMinutes(nowTime) ?? 8 * 60;
    return Math.max(8 * 60, Math.ceil(nowMin / 30) * 30);
  }, [isToday, nowTime]);

  const startSlotOptions = useMemo(() => {
    const valid = ALL_SLOTS.slice(0, -1).filter((t) => (parseTimeToMinutes(t) ?? 0) >= minStartMin);
    return [{ value: '', label: '开始' }, ...valid.map((t) => ({ value: t, label: t }))];
  }, [minStartMin]);

  const endSlotOptions = useMemo(() => {
    const startThreshold = value.slotStart
      ? (parseTimeToMinutes(value.slotStart) ?? minStartMin) + 30
      : minStartMin + 30;
    const valid = ALL_SLOTS.slice(1).filter((t) => (parseTimeToMinutes(t) ?? 0) >= startThreshold);
    return [{ value: '', label: '结束' }, ...valid.map((t) => ({ value: t, label: t }))];
  }, [value.slotStart, minStartMin]);

  const quickPresets = useMemo(() => {
    const list: Array<{ label: string; start: string; end: string }> = [];
    if (isToday && minStartMin + 60 <= 22 * 60) {
      list.push({
        label: '近 1 小时',
        start: formatMinutesToTime(minStartMin),
        end: formatMinutesToTime(minStartMin + 60),
      });
    } else if (!isToday) {
      list.push({ label: '上午', start: '09:00', end: '11:00' });
    }
    if (14 * 60 >= minStartMin) {
      list.push({ label: '下午', start: '14:00', end: '16:00' });
    }
    if (19 * 60 >= minStartMin) {
      list.push({ label: '晚上', start: '19:00', end: '21:00' });
    }
    return list;
  }, [isToday, minStartMin]);

  const hasSlotRange = value.slotStart !== '' || value.slotEnd !== '';
  const hasCompleteSlot = value.slotStart !== '' && value.slotEnd !== '';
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

  const handleStartChange = (nextStart: string) => {
    if (!nextStart) {
      onChange({ ...value, slotStart: '', slotEnd: '' });
      return;
    }
    const sMin = parseTimeToMinutes(nextStart) ?? minStartMin;
    const eMin = parseTimeToMinutes(value.slotEnd);
    // 选定开始时间后，若结束时间为空或早于/等于开始时间，自动顺延 1 小时（最晚 22:00）
    const nextEnd =
      eMin === null || eMin <= sMin
        ? formatMinutesToTime(Math.min(22 * 60, sMin + 60))
        : value.slotEnd;
    onChange({ ...value, slotStart: nextStart, slotEnd: nextEnd });
  };

  const handlePresetClick = (start: string, end: string) => {
    if (value.slotStart === start && value.slotEnd === end) {
      onChange({ ...value, slotStart: '', slotEnd: '' });
    } else {
      onChange({ ...value, slotStart: start, slotEnd: end });
    }
  };

  return (
    <div className="rounded-[4px] border border-[#e8e5df] bg-white shadow-[0_2px_10px_rgba(31,36,45,0.03)]">
      {/* Row 1: Primary room filters */}
      <div className="flex flex-col gap-2.5 p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative min-w-[200px] flex-1 sm:max-w-[260px]">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#a8a29e]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={value.keyword}
              onChange={(e) => onChange({ ...value, keyword: e.target.value })}
              placeholder="搜索场地编号、楼宇或设备"
              className="h-9 w-full rounded-[3px] border border-[#e2dfd9] bg-[#faf9f7] pr-3 pl-8 text-xs text-[#1f242d] placeholder:text-[#a8a29e] transition-colors hover:border-[#9a1647]/50 focus:border-[#9a1647] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#9a1647]/10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="按楼宇筛选"
              value={value.building}
              options={buildingOptions}
              onChange={(next) => onChange({ ...value, building: next })}
              className="text-xs"
              wrapperClassName="w-[114px]"
            />

            <Select
              aria-label="按类型筛选"
              value={value.category}
              options={categoryOptions}
              onChange={(next) => onChange({ ...value, category: next as RoomCategory | 'all' })}
              className="text-xs"
              wrapperClassName="w-[126px]"
            />

            <Select
              aria-label="按最小容量筛选"
              value={String(value.minCapacity)}
              options={capacityOptions}
              onChange={(next) => onChange({ ...value, minCapacity: Number(next) })}
              className="text-xs"
              wrapperClassName="w-[112px]"
            />

            <button
              type="button"
              onClick={() => onChange({ ...value, onlyAvailable: !value.onlyAvailable })}
              className={cn(
                'h-9 rounded-[3px] border px-3 text-xs font-medium transition-colors whitespace-nowrap',
                value.onlyAvailable
                  ? 'border-[#9a1647] bg-[#9a1647] text-white'
                  : 'border-[#e0e0e0] bg-white text-[#44403c] hover:border-[#9a1647]/60 hover:text-[#9a1647]',
              )}
            >
              仅看可约
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          {hasActiveFilter && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-7 items-center gap-1 rounded-[3px] px-2 text-xs text-[#78716c] transition-colors hover:bg-[#fcf4f7] hover:text-[#9a1647] whitespace-nowrap"
            >
              <RotateCcw className="h-3 w-3" />
              重置筛选
            </button>
          )}
          <span className="text-xs text-[#78716c] whitespace-nowrap tabular-nums">
            共{' '}
            <strong className="font-editorial text-sm font-bold text-[#9a1647]">
              {totalMatched}
            </strong>{' '}
            间
          </span>
        </div>
      </div>

      {/* Row 2: Compact integrated time-slot finder */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-[4px] border-t border-[#f0ede7] bg-[#faf9f7] px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534e]">
            <Clock className="h-3.5 w-3.5 text-[#9a1647]/75" aria-hidden="true" />
            空闲时段
          </span>

          <div className="inline-flex items-center gap-1.5">
            <Select
              size="sm"
              aria-label="目标开始时段"
              value={value.slotStart}
              options={startSlotOptions}
              onChange={handleStartChange}
              className="tabular-nums"
              wrapperClassName="w-[82px]"
            />
            <span className="text-xs text-[#a8a29e]">–</span>
            <Select
              size="sm"
              aria-label="目标结束时段"
              value={value.slotEnd}
              options={endSlotOptions}
              onChange={(next) => onChange({ ...value, slotEnd: next })}
              disabled={!value.slotStart}
              className="tabular-nums"
              wrapperClassName="w-[82px]"
            />
          </div>

          {quickPresets.length > 0 && (
            <>
              <span className="hidden h-3.5 w-px bg-[#e5e2dc] sm:inline-block" aria-hidden="true" />
              <div className="flex flex-wrap items-center gap-1.5">
                {quickPresets.map((preset) => {
                  const active = value.slotStart === preset.start && value.slotEnd === preset.end;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handlePresetClick(preset.start, preset.end)}
                      className={cn(
                        'inline-flex h-7 items-center rounded-[3px] border px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap tabular-nums',
                        active
                          ? 'border-[#9a1647] bg-[#fcf4f7] text-[#9a1647]'
                          : 'border-[#e5e2dc] bg-white text-[#57534e] hover:border-[#9a1647]/50 hover:text-[#9a1647]',
                      )}
                    >
                      {preset.label}
                      <span className="ml-1 hidden opacity-65 md:inline">
                        {preset.start}–{preset.end}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {hasCompleteSlot && (
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-[2px] bg-[#eef4fc] px-2 py-1 text-[11px] font-medium text-[#1456a8] tabular-nums">
              {value.slotStart}–{value.slotEnd} 可约
            </span>
            <button
              type="button"
              onClick={() => onChange({ ...value, slotStart: '', slotEnd: '' })}
              className="inline-flex h-6 w-6 items-center justify-center rounded-[2px] text-[#78716c] transition-colors hover:bg-[#e8e5df]/60 hover:text-[#9a1647]"
              aria-label="清除时段筛选"
              title="清除时段"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
