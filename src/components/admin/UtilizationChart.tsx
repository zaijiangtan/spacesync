import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ReservationStatus, RoomUtilization } from '@/types/domain';
import { Card } from '@/components/ui/Card';

const STATUS_COLORS: Record<ReservationStatus, string> = {
  approved: '#930a41',
  pending: '#ce9c44',
  checked_in: '#0a50a7',
  completed: '#777777',
  expired_released: '#c5793a',
  cancelled: '#b0b0b0',
  rejected: '#644d56',
};

export function UtilizationChart({
  utilizations,
  breakdown,
  date,
}: {
  utilizations: RoomUtilization[];
  breakdown: Array<{ status: ReservationStatus; name: string; value: number }>;
  date: string;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <Card className="border-t-2 border-t-[#930a41] p-5 lg:col-span-3">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-[#111111]">当日使用率</h3>
          <p className="text-xs text-[#666666] tabular-nums">{date} · 按已确认及已完成时长计算</p>
        </div>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={utilizations} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8e8e8" vertical={false} />
              <XAxis
                dataKey="roomCode"
                tick={{ fill: '#555555', fontSize: 12 }}
                axisLine={{ stroke: '#d4d4d4' }}
                tickLine={false}
              />
              <YAxis
                unit="%"
                domain={[0, 100]}
                tick={{ fill: '#777777', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: '#fdf2f6' }}
                formatter={(value: number) => [`${value}%`, '使用率']}
                contentStyle={{
                  borderRadius: '3px',
                  border: '1px solid #e5e5e5',
                  fontSize: '12px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                }}
              />
              <Bar
                dataKey="utilizationRate"
                radius={[2, 2, 0, 0]}
                maxBarSize={38}
                animationDuration={300}
              >
                {utilizations.map((entry) => (
                  <Cell
                    key={entry.roomId}
                    fill={entry.utilizationRate >= 25 ? '#930a41' : '#ce9c44'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="border-t-2 border-t-[#ce9c44] p-5 lg:col-span-2">
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-[#111111]">预约状态分布</h3>
          <p className="text-xs text-[#666666]">全部记录按当前状态汇总</p>
        </div>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={breakdown}
                dataKey="value"
                nameKey="name"
                innerRadius={46}
                outerRadius={72}
                paddingAngle={2}
                animationDuration={300}
              >
                {breakdown.map((entry) => (
                  <Cell key={entry.status} fill={STATUS_COLORS[entry.status]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number, name: string) => [`${value} 条`, name]}
                contentStyle={{
                  borderRadius: '3px',
                  border: '1px solid #e5e5e5',
                  fontSize: '12px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1.5 text-[11px] text-[#555555]">
          {breakdown.map((entry) => (
            <span key={entry.status} className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-[1px]"
                style={{ backgroundColor: STATUS_COLORS[entry.status] }}
              />
              {entry.name}{' '}
              <strong className="font-editorial font-bold text-[#222222] tabular-nums">
                {entry.value}
              </strong>
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
}
