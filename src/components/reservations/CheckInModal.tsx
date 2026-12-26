import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import { getCheckInWindowState } from '@/lib/conflictEngine';
import { useSpaceStore } from '@/store/useSpaceStore';
import { normalizeErrorMessage } from '@/api/client';
import type { Reservation } from '@/types/domain';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

interface CheckInModalProps {
  reservation: Reservation | null;
  onClose: () => void;
}

export function CheckInModal({ reservation, onClose }: CheckInModalProps) {
  const demoDate = useSpaceStore((s) => s.demoDate);
  const demoTime = useSpaceStore((s) => s.demoTime);
  const isMutating = useSpaceStore((s) => s.isMutating);
  const checkInBooking = useSpaceStore((s) => s.checkInBooking);

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCode('');
    setError(null);
  }, [reservation?.id]);

  if (!reservation) return null;

  const windowState = getCheckInWindowState(reservation, demoDate, demoTime);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!windowState.allowed) return;
    setError(null);
    if (!code.trim()) {
      setError('请输入该笔预约对应的 4 位签到码');
      return;
    }
    try {
      await checkInBooking(reservation.id, code);
      onClose();
    } catch (err) {
      setError(normalizeErrorMessage(err));
    }
  };

  return (
    <Modal
      open={!!reservation}
      onClose={onClose}
      size="sm"
      title="现场签到"
      subtitle={`${reservation.title} · ${reservation.date} ${reservation.startTime}–${reservation.endTime}`}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div
          className={
            windowState.allowed
              ? 'flex items-start gap-2 rounded-[2px] border border-[#bcd2f0] border-l-2 border-l-[#0a50a7] bg-[#eef4fc] p-3 text-xs text-[#084493]'
              : 'flex items-start gap-2 rounded-[2px] border border-[#e8cfa0] border-l-2 border-l-[#ce9c44] bg-[#fcf7ec] p-3 text-xs text-[#6d4c13]'
          }
        >
          {windowState.allowed ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0a50a7]" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#b58129]" />
          )}
          <div>
            <p className="font-medium">{windowState.reason}</p>
            <p className="mt-0.5 opacity-80 tabular-nums">
              当前时间 {demoDate} {demoTime}
            </p>
          </div>
        </div>

        <div>
          <label htmlFor="checkin-code" className="mb-1 block text-xs font-medium text-[#333333]">
            4 位专属签到码
          </label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#888888]" />
            <input
              id="checkin-code"
              type="text"
              inputMode="numeric"
              maxLength={4}
              disabled={!windowState.allowed}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder={
                windowState.allowed ? '输入本次预约的 4 位数字签到码' : '当前不在签到时段内'
              }
              className="h-10 w-full rounded-[3px] border border-[#e0e0e0] bg-white pr-3 pl-9 font-mono text-sm tracking-widest transition-colors hover:border-[#930a41]/60 focus:border-[#930a41] focus:outline-none focus:ring-2 focus:ring-[#930a41]/10 disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-400"
            />
          </div>
          <p className="mt-1.5 text-[11px] text-[#777777]">
            每笔预约独立生成 4 位签到码，仅当次有效，核销或过期后自动失效。
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-[2px] border border-[#e7bfd0] bg-[#fdf2f6] px-3 py-2 text-xs font-medium text-[#930a41]"
          >
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose}>
            取消
          </Button>
          <Button type="submit" disabled={!windowState.allowed} loading={isMutating}>
            确认签到
          </Button>
        </div>
      </form>
    </Modal>
  );
}
