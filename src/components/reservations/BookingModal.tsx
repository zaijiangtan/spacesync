import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { BUSINESS_RULES } from '@/config/rules';
import { validateBookingDraft } from '@/lib/conflictEngine';
import {
  formatMinutesToTime,
  generateTimeOptions,
  parseTimeToMinutes,
  shiftDate,
} from '@/lib/time';
import { useSpaceStore } from '@/store/useSpaceStore';
import type { Reservation, Room } from '@/types/domain';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { normalizeErrorMessage } from '@/api/client';

interface BookingModalProps {
  open: boolean;
  onClose: () => void;
  editingReservation?: Reservation | null;
  rebookReservation?: Reservation | null;
  defaultRoomId?: string;
  defaultDate?: string;
  defaultStartTime?: string;
  defaultEndTime?: string;
}

function computeSmartDefaultSlot(
  room: Room | undefined,
  date: string,
  nowDate: string,
  nowTime: string,
): { start: string; end: string } {
  const open = parseTimeToMinutes(room?.openTime ?? '08:00') ?? 480;
  const close = parseTimeToMinutes(room?.closeTime ?? '22:00') ?? 1320;
  const nowMin = parseTimeToMinutes(nowTime) ?? 600;
  const baseStart = date === nowDate ? Math.ceil(nowMin / 30) * 30 : Math.max(open, 11 * 60);
  const clampedStart = Math.max(open, Math.min(close - 30, baseStart));
  const clampedEnd = Math.min(close, clampedStart + 90);
  return {
    start: formatMinutesToTime(clampedStart),
    end: formatMinutesToTime(Math.max(clampedStart + 30, clampedEnd)),
  };
}

export function BookingModal({
  open,
  onClose,
  editingReservation,
  rebookReservation,
  defaultRoomId,
  defaultDate,
  defaultStartTime,
  defaultEndTime,
}: BookingModalProps) {
  const navigate = useNavigate();
  const rooms = useSpaceStore((s) => s.rooms);
  const reservations = useSpaceStore((s) => s.reservations);
  const currentUser = useSpaceStore((s) => s.currentUser);
  const selectedDate = useSpaceStore((s) => s.selectedDate);
  const demoDate = useSpaceStore((s) => s.demoDate);
  const demoTime = useSpaceStore((s) => s.demoTime);
  const isMutating = useSpaceStore((s) => s.isMutating);
  const createBooking = useSpaceStore((s) => s.createBooking);
  const rescheduleBooking = useSpaceStore((s) => s.rescheduleBooking);

  const [roomId, setRoomId] = useState(defaultRoomId ?? rooms[0]?.id ?? '');
  const [date, setDate] = useState(defaultDate ?? selectedDate);
  const [startTime, setStartTime] = useState(defaultStartTime ?? '11:00');
  const [endTime, setEndTime] = useState(defaultEndTime ?? '12:30');
  const [title, setTitle] = useState('');
  const [purpose, setPurpose] = useState('');
  const [attendees, setAttendees] = useState(4);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSubmitError(null);
    setHasInteracted(false);
    if (editingReservation) {
      setRoomId(editingReservation.roomId);
      setDate(editingReservation.date);
      setStartTime(editingReservation.startTime);
      setEndTime(editingReservation.endTime);
      setTitle(editingReservation.title);
      setPurpose(editingReservation.purpose);
      setAttendees(editingReservation.attendees);
    } else if (rebookReservation) {
      const targetRoom =
        rooms.find((r) => r.id === rebookReservation.roomId) ??
        rooms.find((r) => r.status === 'available') ??
        rooms[0];
      const origStart = parseTimeToMinutes(rebookReservation.startTime) ?? 600;
      const origEnd = parseTimeToMinutes(rebookReservation.endTime) ?? origStart + 60;
      const duration = Math.max(BUSINESS_RULES.MIN_DURATION_MINUTES, origEnd - origStart);
      const smart = computeSmartDefaultSlot(targetRoom, demoDate, demoDate, demoTime);
      const smartStart = parseTimeToMinutes(smart.start) ?? origStart;
      const closeMin = parseTimeToMinutes(targetRoom?.closeTime ?? '22:00') ?? 1320;
      const fitsToday = smartStart + duration <= closeMin;
      const targetDate = fitsToday ? demoDate : shiftDate(demoDate, 1);
      const finalStart = fitsToday ? smartStart : origStart;
      const finalEnd = Math.min(closeMin, finalStart + duration);

      setRoomId(targetRoom?.id ?? '');
      setDate(targetDate);
      setStartTime(formatMinutesToTime(finalStart));
      setEndTime(formatMinutesToTime(Math.max(finalStart + 30, finalEnd)));
      setTitle(rebookReservation.title);
      setPurpose(rebookReservation.purpose);
      setAttendees(Math.min(rebookReservation.attendees, targetRoom?.capacity ?? 6));
    } else {
      const fallbackRoom =
        rooms.find((r) => r.id === defaultRoomId) ??
        rooms.find((r) => r.status === 'available') ??
        rooms[0];
      const targetDate = defaultDate ?? selectedDate;
      const smartSlot = computeSmartDefaultSlot(fallbackRoom, targetDate, demoDate, demoTime);
      setRoomId(fallbackRoom?.id ?? '');
      setDate(targetDate);
      setStartTime(defaultStartTime ?? smartSlot.start);
      setEndTime(defaultEndTime ?? smartSlot.end);
      setTitle('');
      setPurpose('');
      setAttendees(Math.min(6, fallbackRoom?.capacity ?? 6));
    }
  }, [
    open,
    editingReservation,
    rebookReservation,
    defaultRoomId,
    defaultDate,
    defaultStartTime,
    defaultEndTime,
    selectedDate,
    demoDate,
    demoTime,
    rooms,
  ]);

  const currentRoom: Room | undefined = useMemo(
    () => rooms.find((r) => r.id === roomId),
    [rooms, roomId],
  );

  const timeOptions = useMemo(() => {
    if (!currentRoom) return generateTimeOptions('08:00', '22:00', BUSINESS_RULES.SLOT_MINUTES);
    return generateTimeOptions(
      currentRoom.openTime,
      currentRoom.closeTime,
      BUSINESS_RULES.SLOT_MINUTES,
    );
  }, [currentRoom]);

  const roomOptions = useMemo(
    () =>
      rooms.map((r) => ({
        value: r.id,
        label: `${r.code} · ${r.name.replace(`${r.building} ${r.code} `, '')}（${r.capacity}人${
          r.status === 'maintenance' ? '·维护中' : ''
        }）`,
      })),
    [rooms],
  );

  const startOptions = useMemo(
    () => timeOptions.slice(0, -1).map((t) => ({ value: t, label: t })),
    [timeOptions],
  );
  const endOptions = useMemo(
    () => timeOptions.slice(1).map((t) => ({ value: t, label: t })),
    [timeOptions],
  );

  const roomLabelsById = useMemo(
    () => Object.fromEntries(rooms.map((r) => [r.id, r.code])),
    [rooms],
  );

  const checkResult = useMemo(
    () =>
      validateBookingDraft(
        {
          roomId,
          date,
          startTime,
          endTime,
          title,
          purpose,
          attendees,
          excludeReservationId: editingReservation?.id,
        },
        currentRoom,
        reservations,
        {
          nowDate: demoDate,
          nowTime: demoTime,
          viewerUserId: currentUser.id,
          viewerIsAdmin: currentUser.role === 'admin',
          roomLabelsById,
        },
      ),
    [
      roomId,
      date,
      startTime,
      endTime,
      title,
      purpose,
      attendees,
      editingReservation?.id,
      currentRoom,
      reservations,
      demoDate,
      demoTime,
      currentUser.id,
      currentUser.role,
      roomLabelsById,
    ],
  );

  const visibleIssues = useMemo(
    () => checkResult.issues.filter((issue) => (hasInteracted ? true : issue.field !== 'title')),
    [checkResult.issues, hasInteracted],
  );

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setHasInteracted(true);
    setSubmitError(null);
    if (!checkResult.valid) return;

    try {
      const payload = { roomId, date, startTime, endTime, title, purpose, attendees };
      if (editingReservation) {
        const updated = await rescheduleBooking(editingReservation.id, payload);
        onClose();
        navigate(`/bookings?status=${updated.status}`);
      } else {
        const created = await createBooking(payload);
        onClose();
        navigate(`/bookings?status=${created.status}`);
      }
    } catch (err) {
      setSubmitError(normalizeErrorMessage(err));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={editingReservation ? '修改预约' : rebookReservation ? '再次预约' : '预约场地'}
      subtitle={
        editingReservation
          ? '调整日期或时间后保存，将自动更新场地占用'
          : rebookReservation
            ? '已预填上次预约的场地、人数与主题，请确认新时段'
            : '选择场地与时段，提交前会实时检查是否可约'
      }
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="booking-room" className="mb-1 block text-xs font-medium text-[#333333]">
              场地
            </label>
            <Select
              id="booking-room"
              aria-label="场地"
              value={roomId}
              options={roomOptions}
              onChange={(nextRoomId) => {
                setRoomId(nextRoomId);
                const nextRoom = rooms.find((r) => r.id === nextRoomId);
                if (!nextRoom) return;
                const openMin = parseTimeToMinutes(nextRoom.openTime) ?? 480;
                const closeMin = parseTimeToMinutes(nextRoom.closeTime) ?? 1320;
                const curStart = parseTimeToMinutes(startTime) ?? openMin;
                const curEnd = parseTimeToMinutes(endTime) ?? closeMin;
                const clampedStart = Math.max(openMin, Math.min(closeMin - 30, curStart));
                const clampedEnd = Math.max(clampedStart + 30, Math.min(closeMin, curEnd));
                setStartTime(formatMinutesToTime(clampedStart));
                setEndTime(formatMinutesToTime(clampedEnd));
              }}
              wrapperClassName="w-full"
            />
          </div>

          <div>
            <label htmlFor="booking-date" className="mb-1 block text-xs font-medium text-[#333333]">
              日期
            </label>
            <input
              id="booking-date"
              type="date"
              min={demoDate}
              max={shiftDate(demoDate, BUSINESS_RULES.MAX_ADVANCE_DAYS - 1)}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-9 w-full rounded-[3px] border border-[#e0e0e0] bg-white px-3 text-sm text-[#222222] transition-colors hover:border-[#930a41]/60 focus:border-[#930a41] focus:outline-none focus:ring-2 focus:ring-[#930a41]/10 tabular-nums"
            />
          </div>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-3">
          <div>
            <label
              htmlFor="booking-start"
              className="mb-1 block text-xs font-medium text-[#333333]"
            >
              开始时间
            </label>
            <Select
              id="booking-start"
              aria-label="开始时间"
              value={startTime}
              options={startOptions}
              onChange={setStartTime}
              className="tabular-nums"
              wrapperClassName="w-full"
            />
          </div>

          <div>
            <label htmlFor="booking-end" className="mb-1 block text-xs font-medium text-[#333333]">
              结束时间
            </label>
            <Select
              id="booking-end"
              aria-label="结束时间"
              value={endTime}
              options={endOptions}
              onChange={setEndTime}
              className="tabular-nums"
              wrapperClassName="w-full"
            />
          </div>

          <div>
            <label
              htmlFor="booking-attendees"
              className="mb-1 block text-xs font-medium text-[#333333]"
            >
              人数（上限 {currentRoom?.capacity ?? '-'}）
            </label>
            <input
              id="booking-attendees"
              type="number"
              min={1}
              max={100}
              value={attendees}
              onChange={(e) => setAttendees(Number(e.target.value))}
              className="h-9 w-full rounded-[3px] border border-[#e0e0e0] bg-white px-3 text-sm tabular-nums transition-colors hover:border-[#930a41]/60 focus:border-[#930a41] focus:outline-none focus:ring-2 focus:ring-[#930a41]/10"
            />
          </div>
        </div>

        <div>
          <label htmlFor="booking-title" className="mb-1 block text-xs font-medium text-[#333333]">
            预约主题 <span className="text-[#930a41]">*</span>
          </label>
          <input
            id="booking-title"
            type="text"
            value={title}
            onChange={(e) => {
              setHasInteracted(true);
              setTitle(e.target.value);
            }}
            placeholder="例如：课题组周会、小组讨论"
            className="h-9 w-full rounded-[3px] border border-[#e0e0e0] bg-white px-3 text-sm text-[#222222] placeholder:text-[#999999] transition-colors hover:border-[#930a41]/60 focus:border-[#930a41] focus:outline-none focus:ring-2 focus:ring-[#930a41]/10"
          />
        </div>

        <div>
          <label
            htmlFor="booking-purpose"
            className="mb-1 block text-xs font-medium text-[#333333]"
          >
            备注说明（选填）
          </label>
          <textarea
            id="booking-purpose"
            rows={2}
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            placeholder="补充会议内容或设备需求"
            className="w-full rounded-[3px] border border-[#e0e0e0] bg-white px-3 py-2 text-sm text-[#222222] placeholder:text-[#999999] transition-colors hover:border-[#930a41]/60 focus:border-[#930a41] focus:outline-none focus:ring-2 focus:ring-[#930a41]/10"
          />
        </div>

        {visibleIssues.length > 0 ? (
          <div
            role="alert"
            className="rounded-[2px] border border-[#e7bfd0] border-l-2 border-l-[#930a41] bg-[#fdf2f6] p-3.5 text-xs text-[#6e0730]"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#930a41]" />
              <div className="space-y-1">
                <p className="font-semibold text-[#5a0628]">当前时段暂不可约</p>
                <ul className="space-y-0.5">
                  {visibleIssues.map((issue) => (
                    <li key={`${issue.field}-${issue.code}`}>{issue.message}</li>
                  ))}
                </ul>
              </div>
            </div>

            {checkResult.suggestions.length > 0 && (
              <div className="mt-3 border-t border-[#e7bfd0] pt-2.5">
                <p className="mb-2 text-[11px] font-medium text-[#5a0628]">附近可约时段：</p>
                <div className="flex flex-wrap gap-1.5">
                  {checkResult.suggestions.map((slot) => (
                    <button
                      key={`${slot.startTime}-${slot.endTime}`}
                      type="button"
                      onClick={() => {
                        setStartTime(slot.startTime);
                        setEndTime(slot.endTime);
                      }}
                      className="rounded-[3px] border border-[#dcdcdc] bg-white px-2.5 py-1 text-xs font-medium text-[#222222] transition-colors hover:border-[#930a41] hover:bg-[#930a41] hover:text-white tabular-nums"
                    >
                      {slot.startTime}–{slot.endTime}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-[2px] border border-[#bcd2f0] border-l-2 border-l-[#0a50a7] bg-[#eef4fc] px-3 py-2 text-xs text-[#084493]">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0a50a7]" />
            <span>当前时段可约，提交后立即生效</span>
          </div>
        )}

        {submitError && (
          <div
            role="alert"
            className="rounded-[2px] border border-[#e7bfd0] bg-[#fdf2f6] px-3 py-2 text-xs font-medium text-[#930a41]"
          >
            {submitError}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-[#efefef] pt-3">
          <Button variant="secondary" onClick={onClose}>
            取消
          </Button>
          <Button type="submit" loading={isMutating}>
            {editingReservation ? '保存修改' : '确认预约'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
