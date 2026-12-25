import { Search, SlidersHorizontal, X } from 'lucide-react';
import { CATEGORY_LABELS } from '@/config/rules';
import type { RoomCategory } from '@/types/domain';
import { cn } from '@/lib/cn';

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
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={value.keyword}
            onChange={(e) => onChange({ ...value, keyword: e.target.value })}
            placeholder="搜索场地编号、名称、楼宇或设备（如 A301、投影仪）"
            className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="按楼宇筛选"
            value={value.building}
            onChange={(e) => onChange({ ...value, building: e.target.value })}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">全部楼宇</option>
            {buildings.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <select
            aria-label="按类型筛选"
            value={value.category}
            onChange={(e) =>
              onChange({ ...value, category: e.target.value as RoomCategory | 'all' })
            }
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">全部类型</option>
            {(Object.keys(CATEGORY_LABELS) as RoomCategory[]).map((key) => (
              <option key={key} value={key}>
                {CATEGORY_LABELS[key]}
              </option>
            ))}
          </select>

          <select
            aria-label="按最小容量筛选"
            value={value.minCapacity}
            onChange={(e) => onChange({ ...value, minCapacity: Number(e.target.value) })}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value={0}>不限容量</option>
            <option value={6}>≥ 6 人</option>
            <option value={12}>≥ 12 人</option>
            <option value={24}>≥ 24 人</option>
            <option value={40}>≥ 40 人</option>
          </select>

          <button
            type="button"
            onClick={() => onChange({ ...value, onlyAvailable: !value.onlyAvailable })}
            className={cn(
              'h-9 rounded-xl border px-3 text-xs font-medium transition-colors',
              value.onlyAvailable
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
            )}
          >
            仅看可预约
          </button>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              <X className="h-3.5 w-3.5" />
              清空
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-1 border-t border-slate-100 pt-2.5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
          共匹配{' '}
          <strong className="font-semibold text-slate-900 tabular-nums">{totalMatched}</strong>{' '}
          间校园场地
        </span>
        <span className="hidden sm:inline">点击场地卡片可查看日视图时间轴并检测空闲槽位</span>
      </div>
    </div>
  );
}
