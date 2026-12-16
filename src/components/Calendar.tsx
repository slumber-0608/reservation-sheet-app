import {
  CALENDAR_WEEKDAY_LABELS,
  formatJapaneseDate,
  getDayKind,
  getMonthDates,
  getWeekdayIndex,
  type DayKind,
} from "@/lib/date-utils";

type CalendarProps = {
  today: number | null;
  year: number;
  month: number;
  customDays: number[];
  onToggleDay: (day: number) => void;
  onClear: () => void;
};

const KIND_LABELS: Record<DayKind, string> = {
  weekday: "平日",
  saturday: "土曜",
  sunday: "日曜",
  holiday: "祝日",
  custom: "特別休日",
};

export function Calendar({ today, year, month, customDays, onToggleDay, onClear }: CalendarProps) {
  const dates = getMonthDates(year, month);
  const leadingBlanks = (getWeekdayIndex(dates[0]) + 6) % 7;

  return (
    <section className="calendar-card" aria-labelledby="calendar-title">
      <h2 id="calendar-title">特別休日の設定</h2>
      <p>平日を押すと休日扱いになり、もう一度押すと解除できます。</p>
      <div className="calendar-legend" aria-label="カレンダーの凡例">
        <span><i className="legend-dot weekday" />平日</span>
        <span><i className="legend-dot weekend" />土日・祝日</span>
        <span><i className="legend-dot custom" />特別休日</span>
      </div>

      <div className="calendar-grid" role="group" aria-label={`${year}年${month}月のカレンダー`}>
        {CALENDAR_WEEKDAY_LABELS.map((label, index) => (
          <div className={`weekday-heading weekday-heading-${index}`} key={label}>
            {label}
          </div>
        ))}
        {Array.from({ length: leadingBlanks }, (_, index) => (
          <div className="calendar-blank" key={`blank-${index}`} aria-hidden="true" />
        ))}
        {dates.map((date) => {
          const kind = getDayKind(date, customDays);
          const isNativeHoliday = kind === "saturday" || kind === "sunday" || kind === "holiday";
          const label = KIND_LABELS[kind];

          return (
            <button
              type="button"
              className={`calendar-day ${kind}`}
              key={date.day}
              onClick={() => onToggleDay(date.day)}
              aria-current={today === date.day ? "date" : undefined}
              disabled={isNativeHoliday}
              aria-pressed={kind === "custom"}
              aria-label={`${formatJapaneseDate(date)} ${label}${isNativeHoliday ? "（変更できません）" : "、押して切り替え"}`}
              title={isNativeHoliday ? `${label}のため休日扱いです` : "押して休日扱いを切り替え"}
            >
              <span className="day-number">{date.day}</span>
              <span className="day-status">{kind === "custom" ? "特休" : kind === "holiday" ? "祝日" : today === date.day ? "今日" : ""}</span>
            </button>
          );
        })}
      </div>

      <div className="custom-holiday-summary" aria-live="polite">
        <div>
          <h3>特別休日</h3>
          {customDays.length ? (
            <p>
              {customDays
                .slice()
                .sort((a, b) => a - b)
                .map((day) => formatJapaneseDate({ year, month, day }).replace(`${year}年`, ""))
                .join("　")}
            </p>
          ) : (
            <p className="muted">設定なし</p>
          )}
        </div>
        {customDays.length > 0 && (
          <button type="button" className="text-button" onClick={onClear}>
            すべて解除
          </button>
        )}
      </div>
    </section>
  );
}

