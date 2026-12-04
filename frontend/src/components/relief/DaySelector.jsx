function DaySelector({ days = [], selectedDay, onSelect }) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-2">
      {days.map((day, index) => {
        const dayValue = typeof day === "object" ? day.day : day;
        const label =
          typeof day === "object"
            ? day.label || `Day ${day.day}`
            : `Day ${day}`;

        const date = typeof day === "object" ? day.date : null;
        const isActive = selectedDay === dayValue;

        return (
          <button
            type="button"
            key={dayValue ?? index}
            onClick={() => onSelect?.(dayValue)}
            className={`day-selector-button min-w-110px rounded-xl border px-5 py-3 text-left transition ${
              isActive ? "day-selector-button-active" : ""
            }`}
          >
            <p className="text-sm font-semibold">{label}</p>
            {date && (
              <p
                className={`mt-1 text-xs ${isActive ? "text-[#E8DCDD]" : "text-[#9F95A6]"}`}
              >
                {date}
              </p>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default DaySelector;
