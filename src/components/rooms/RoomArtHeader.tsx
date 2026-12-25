import { CATEGORY_LABELS } from '@/config/rules';
import type { Room } from '@/types/domain';
import { cn } from '@/lib/cn';

const CATEGORY_THEME: Record<
  Room['category'],
  { bg: string; stroke: string; codeColor: string; pillClass: string }
> = {
  seminar: {
    bg: 'bg-gradient-to-br from-[#fdf5f8] via-[#faf4f6] to-[#f4ecee]',
    stroke: '#9a1647',
    codeColor: 'text-[#83113b]',
    pillClass: 'bg-white/80 text-[#83113b] ring-[#ebd2db]',
  },
  lecture: {
    bg: 'bg-gradient-to-br from-[#f3f7fc] via-[#eef3f9] to-[#e9eff6]',
    stroke: '#1456a8',
    codeColor: 'text-[#0e4282]',
    pillClass: 'bg-white/80 text-[#0e4282] ring-[#c8d8ee]',
  },
  collaboration: {
    bg: 'bg-gradient-to-br from-[#fcf9f2] via-[#f8f3e8] to-[#f2ebdc]',
    stroke: '#a87d24',
    codeColor: 'text-[#7c5c19]',
    pillClass: 'bg-white/80 text-[#7c5c19] ring-[#e8d9b7]',
  },
  rehearsal: {
    bg: 'bg-gradient-to-br from-[#f7f4f6] via-[#f1ecef] to-[#ebe4e8]',
    stroke: '#644d56',
    codeColor: 'text-[#4d3840]',
    pillClass: 'bg-white/80 text-[#4d3840] ring-[#ddd3d7]',
  },
};

/** 极简建筑平面线稿插画（按场地类型绘制，轻盈且有辨识度） */
function FloorplanMotif({ category, color }: { category: Room['category']; color: string }) {
  if (category === 'lecture') {
    return (
      <svg
        viewBox="0 0 120 72"
        className="pointer-events-none absolute right-2 bottom-0 h-[72px] w-[120px] opacity-[0.16]"
        fill="none"
        aria-hidden="true"
      >
        <path d="M18 62 Q60 44 102 62" stroke={color} strokeWidth="1.4" />
        <path d="M24 50 Q60 34 96 50" stroke={color} strokeWidth="1.4" />
        <path d="M30 38 Q60 24 90 38" stroke={color} strokeWidth="1.4" />
        <rect x="44" y="10" width="32" height="6" rx="1" stroke={color} strokeWidth="1.4" />
      </svg>
    );
  }
  if (category === 'collaboration') {
    return (
      <svg
        viewBox="0 0 120 72"
        className="pointer-events-none absolute right-2 bottom-0 h-[72px] w-[120px] opacity-[0.18]"
        fill="none"
        aria-hidden="true"
      >
        <rect x="26" y="18" width="68" height="36" rx="2" stroke={color} strokeWidth="1.4" />
        <line
          x1="60"
          y1="18"
          x2="60"
          y2="54"
          stroke={color}
          strokeWidth="1.2"
          strokeDasharray="3 3"
        />
        <circle cx="43" cy="36" r="7" stroke={color} strokeWidth="1.3" />
        <circle cx="77" cy="36" r="7" stroke={color} strokeWidth="1.3" />
      </svg>
    );
  }
  if (category === 'rehearsal') {
    return (
      <svg
        viewBox="0 0 120 72"
        className="pointer-events-none absolute right-2 bottom-0 h-[72px] w-[120px] opacity-[0.16]"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="60" cy="40" r="26" stroke={color} strokeWidth="1.3" />
        <circle cx="60" cy="40" r="16" stroke={color} strokeWidth="1.2" strokeDasharray="3 3" />
        <line x1="16" y1="62" x2="104" y2="62" stroke={color} strokeWidth="1.4" />
      </svg>
    );
  }
  // seminar default
  return (
    <svg
      viewBox="0 0 120 72"
      className="pointer-events-none absolute right-2 bottom-0 h-[72px] w-[120px] opacity-[0.16]"
      fill="none"
      aria-hidden="true"
    >
      <rect x="28" y="24" width="64" height="24" rx="2" stroke={color} strokeWidth="1.4" />
      <rect x="34" y="13" width="12" height="5" rx="1" stroke={color} strokeWidth="1.2" />
      <rect x="54" y="13" width="12" height="5" rx="1" stroke={color} strokeWidth="1.2" />
      <rect x="74" y="13" width="12" height="5" rx="1" stroke={color} strokeWidth="1.2" />
      <rect x="34" y="54" width="12" height="5" rx="1" stroke={color} strokeWidth="1.2" />
      <rect x="54" y="54" width="12" height="5" rx="1" stroke={color} strokeWidth="1.2" />
      <rect x="74" y="54" width="12" height="5" rx="1" stroke={color} strokeWidth="1.2" />
    </svg>
  );
}

export function RoomArtHeader({ room }: { room: Room }) {
  const isMaintenance = room.status === 'maintenance';
  const theme = isMaintenance
    ? {
        bg: 'bg-gradient-to-br from-[#f3f2ef] to-[#e9e8e4]',
        stroke: '#78716c',
        codeColor: 'text-[#57534e]',
        pillClass: 'bg-white/80 text-[#57534e] ring-[#d6d3cd]',
      }
    : CATEGORY_THEME[room.category];

  return (
    <div
      className={cn(
        'relative flex h-[76px] items-end justify-between overflow-hidden border-b border-[#eceae5] px-5 py-3.5',
        theme.bg,
      )}
    >
      <FloorplanMotif category={room.category} color={theme.stroke} />

      <div className="relative z-10 flex items-baseline gap-2.5">
        <span
          className={cn(
            'font-editorial text-[26px] font-bold leading-none tracking-tight tabular-nums',
            theme.codeColor,
          )}
        >
          {room.code}
        </span>
        <span className="text-[11px] font-medium text-[#5f5a55]">
          {room.building} · {room.floor}
        </span>
      </div>

      <div className="relative z-10 flex items-center gap-1.5">
        <span
          className={cn(
            'rounded-[2px] px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset backdrop-blur-xs',
            theme.pillClass,
          )}
        >
          {isMaintenance ? '维护中' : CATEGORY_LABELS[room.category]}
        </span>
      </div>
    </div>
  );
}
