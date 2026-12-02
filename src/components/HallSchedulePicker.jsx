import { DAYS_OF_WEEK, HALL_TIME_SLOTS } from '../lib/constants';

export function HallSchedulePicker({ schedule, onChange }) {
  const activeDays = DAYS_OF_WEEK.filter(
    (d) => Array.isArray(schedule[d]) && schedule[d].length > 0
  );

  const toggleDay = (day) => {
    const currentSlots = schedule[day] || [];
    const next = { ...schedule };
    if (currentSlots.length > 0) {
      delete next[day];
    } else {
      next[day] = ['Abend'];
    }
    onChange(next);
  };

  const toggleSlot = (day, slotId) => {
    const currentSlots = schedule[day] || [];
    const exists = currentSlots.includes(slotId);
    const updatedSlots = exists
      ? currentSlots.filter((s) => s !== slotId)
      : [...currentSlots, slotId];

    const next = { ...schedule };
    if (updatedSlots.length === 0) {
      delete next[day];
    } else {
      next[day] = HALL_TIME_SLOTS.map((s) => s.id).filter((id) =>
        updatedSlots.includes(id)
      );
    }
    onChange(next);
  };

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-7 gap-1">
        {DAYS_OF_WEEK.map((d) => {
          const isDayActive = (schedule[d] || []).length > 0;
          return (
            <button
              key={d}
              type="button"
              onClick={() => toggleDay(d)}
              className={`rounded-lg py-1.5 text-[11px] font-black transition ${
                isDayActive
                  ? 'bg-[#6FB3A2] text-[#060708]'
                  : 'border border-[#2B2F37] bg-[#0F1114] text-[#8E95A2] hover:text-[#F4ECC2]'
              }`}
            >
              {d}
            </button>
          );
        })}
      </div>

      {activeDays.length > 0 && (
        <div className="space-y-1.5 rounded-xl border border-[#22252B] bg-[#0F1114] p-2.5">
          {activeDays.map((day) => {
            const selectedSlots = schedule[day] || [];
            return (
              <div
                key={day}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="w-8 shrink-0 font-black text-[#F4ECC2]">
                  {day}
                </span>
                <div className="grid flex-1 grid-cols-3 gap-1">
                  {HALL_TIME_SLOTS.map((slot) => {
                    const active = selectedSlots.includes(slot.id);
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => toggleSlot(day, slot.id)}
                        className={`rounded-md py-1 text-[10px] font-bold transition ${
                          active
                            ? 'bg-[#DE754B] text-[#060708]'
                            : 'bg-[#15171B] text-[#8E95A2] ring-1 ring-[#262A31] hover:text-[#F4ECC2]'
                        }`}
                      >
                        {slot.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
