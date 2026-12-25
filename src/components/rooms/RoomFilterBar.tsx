import { Search, X } from 'lucide-react';
import { CATEGORY_LABELS } from '@/config/rules';
import type { RoomCategory } from '@/types/domain';
import { cn } from '@/lib/cn';
import { Select } from '@/components/ui/Select';

export interface RoomFilterValue {
  keyword: string;
  building: string;
  category: RoomCategory | 'all';
  minCapacity: number;
  onlyAvailable: boolean;
}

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
  const hasActiveFilter =
    value.keyword.trim() !== '' ||
    value.building !== 'all' ||
    value.category !== 'all' ||
    value.minCapacity > 0 ||
    value.onlyAvailable;

  return (
    <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={value.keyword}
            onChange={(e) => onChange({ ...value, keyword: e.target.value })}
            placeholder="搜索场地编号、楼宇或设备"
            className="h-9 w-full rounded-lg border border-zinc-200 bg-white pr-3 pl-8 text-xs text-zinc-900 placeholder:text-zinc-400 transition-colors hover:border-zinc-300 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="按楼宇筛选"
            value={value.building}
            onChange={(e) => onChange({ ...value, building: e.target.value })}
            className="text-xs"
            wrapperClassName="w-[116px]"
          >
            <option value="all">全部楼宇</option>
            {buildings.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </Select>

          <Select
            aria-label="按类型筛选"
            value={value.category}
            onChange={(e) =>
              onChange({ ...value, category: e.target.value as RoomCategory | 'all' })
            }
            className="text-xs"
            wrapperClassName="w-[126px]"
          >
            <option value="all">全部类型</option>
            {(Object.keys(CATEGORY_LABELS) as RoomCategory[]).map((key) => (
              <option key={key} value={key}>
                {CATEGORY_LABELS[key]}
              </option>
            ))}
          </Select>

          <Select
            aria-label="按最小容量筛选"
            value={value.minCapacity}
            onChange={(e) => onChange({ ...value, minCapacity: Number(e.target.value) })}
            className="text-xs"
            wrapperClassName="w-[112px]"
          >
            <option value={0}>不限人数</option>
            <option value={6}>6 人以上</option>
            <option value={12}>12 人以上</option>
            <option value={24}>24 人以上</option>
            <option value={40}>40 人以上</option>
          </Select>

          <button
            type="button"
            onClick={() => onChange({ ...value, onlyAvailable: !value.onlyAvailable })}
            className={cn(
              'h-9 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap',
              value.onlyAvailable
                ? 'border-zinc-900 bg-zinc-900 text-white'
                : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50',
            )}
          >
            仅看可约
          </button>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-900 whitespace-nowrap"
            >
              <X className="h-3.5 w-3.5" />
              重置
            </button>
          )}
        </div>
      </div>

      <span className="text-xs text-zinc-500 whitespace-nowrap tabular-nums">
        共 <strong className="font-medium text-zinc-900">{totalMatched}</strong> 间场地
      </span>
    </div>
  );
}
