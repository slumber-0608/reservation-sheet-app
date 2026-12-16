"use client";

import { useEffect, useState } from "react";
import {
  formatMonthKey,
  getJstDate, dateValue, parseDate, tomorrow, formatJapaneseDate, type CalendarDate,
  getDayKind,
  getDaysInMonth,
  isHolidayKind,
} from "@/lib/date-utils";
import { flushSync } from "react-dom";
import { ReservationSheet } from "./ReservationSheet";
import { Calendar } from "./Calendar";
import { MonthSelector } from "./MonthSelector";
import { PrintAllSheets } from "./PrintAllSheets";
import { PrintPreview } from "./PrintPreview";

const STORAGE_KEY = "reservation-sheet-app:custom-holidays:v1";

type CustomHolidayState = Record<string, number[]>;

export function ReservationSheetApp({ today = getJstDate() }: { today?: CalendarDate }) {
  const initialMonth = today;
  const [value, setValue] = useState(dateValue(today));
  const [single, setSingle] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [year, setYear] = useState(initialMonth.year);
  const [month, setMonth] = useState(initialMonth.month);
  const [selectedDay, setSelectedDay] = useState(1);
  const [customByMonth, setCustomByMonth] = useState<CustomHolidayState>({});
  const [storageReady, setStorageReady] = useState(false);
  const [printError, setPrintError] = useState(false);

  const monthKey = formatMonthKey(year, month);
  const customDays = customByMonth[monthKey] ?? [];
  const daysInMonth = getDaysInMonth(year, month);

  const date = parseDate(value);
  const kind = date && getDayKind(date, customByMonth[formatMonthKey(date.year, date.month)] ?? []);
  const dayTarget = single && date;
  const currentDay = today.year === year && today.month === month ? today.day : null;

  useEffect(() => {
    let cancelled = false;
    let savedHolidays: CustomHolidayState = {};

    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) savedHolidays = JSON.parse(saved) as CustomHolidayState;
    } catch {
      // The app remains usable when storage is blocked or contains invalid data.
    }

    queueMicrotask(() => {
      if (cancelled) return;
      setCustomByMonth(savedHolidays);
      setStorageReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(customByMonth));
    } catch {
      // Printing and previewing must not depend on storage availability.
    }
  }, [customByMonth, storageReady]);

  const changeMonth = (nextYear: number, nextMonth: number) => {
    if (!Number.isFinite(nextYear) || nextYear < 1948 || nextYear > 2099) return;
    setSingle(false);
    setYear(nextYear);
    setMonth(nextMonth);
    setSelectedDay(1);
  };

  const toggleDay = (target: CalendarDate) => {
    const { day } = target;
    const key = formatMonthKey(target.year, target.month);
    const kind = getDayKind(target, customByMonth[key] ?? []);
    if (isHolidayKind(kind) && kind !== "custom") return;

    setCustomByMonth((current) => {
      const currentDays = current[key] ?? [];
      const nextDays = currentDays.includes(day)
        ? currentDays.filter((currentDay) => currentDay !== day)
        : [...currentDays, day].sort((a, b) => a - b);
      return { ...current, [key]: nextDays };
    });
  };

  const clearCustomDays = () => {
    setCustomByMonth((current) => ({ ...current, [monthKey]: [] }));
  };

  function print(onlyDay: boolean) {
    // Commit the target before printing, without leaving the click event.
    flushSync(() => setSingle(onlyDay));
    try {
      window.print();
      setPrintError(false);
    } catch {
      setPrintError(true);
    }
  }

  function chooseDay(next: string) {
    setValue(next);
    setSingle(true);
  }

  return <>
    <div className="app-shell">
      <header className="site-header"><div>
        <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M7 14h2m3 0h1m3 0h1M7 17h2m3 0h1"/>
        </svg>
        しゃぶ葉<span>予約表作成</span>
      </div></header>
      <main>
        <h1>月間予約表の印刷</h1>
        <div className="workspace">
          <div className="panel monthly">
            <MonthSelector year={year} month={month} onChange={changeMonth} />
            <Calendar year={year} month={month} today={currentDay} customDays={customDays}
              onToggleDay={(day) => { setSingle(false); toggleDay({ year, month, day }); }}
              onClear={() => { setSingle(false); clearCustomDays(); }} />
          </div>
          <aside className="panel print-card" aria-label="印刷設定">
            <h2>印刷内容</h2>
            <div className="total" aria-live="polite">
              <strong>{year}年{month}月</strong><span><b>{daysInMonth}</b> 枚</span>
            </div>
            <p>A4縦・1日1ページ</p>
            <button type="button" className="primary-button" disabled={!storageReady} onClick={() => print(false)}>
              <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1"/>
              </svg>この月を印刷
            </button>
            <button className="disclosure" aria-expanded={expanded} aria-controls="day-form"
              onClick={() => { setExpanded(!expanded); setSingle(!expanded); }}>
              1日分だけ印刷する<span aria-hidden="true">{expanded ? "−" : "＋"}</span>
            </button>
            <div id="day-form" hidden={!expanded}>
              <label htmlFor="print-date">印刷する日付</label>
              <input type="date" id="print-date" min="1948-01-01" max="2099-12-31"
                value={value} onChange={e => chooseDay(e.target.value)} />
              <div className="shortcuts">
                <button onClick={() => chooseDay(dateValue(getJstDate()))}>今日</button>
                <button onClick={() => chooseDay(tomorrow())}>明日</button>
              </div>
              {date && kind ? <>
                <p aria-live="polite">{formatJapaneseDate(date)}<br/>
                  <strong>{kind === "weekday" ? "平日" : kind === "custom" ? "特別休日" : kind === "holiday" ? "祝日" : "休日"}・{isHolidayKind(kind) ? 21 : 20}行</strong>
                </p>
                {(kind === "weekday" || kind === "custom") &&
                  <label className="check"><input type="checkbox" checked={kind === "custom"}
                    onChange={() => { setSingle(true); toggleDay(date); }} />特別休日にする（月間にも反映）</label>}
              </> : <p role="alert">1948年から2099年までの日付を選んでください。</p>}
              <button className="secondary" disabled={!date || !storageReady} onClick={() => print(true)}>この日を印刷（1枚）</button>
            </div>
            {printError && <p className="print-error" role="alert">印刷を開始できませんでした。下の手順をお試しください。</p>}
            <details className="print-help">
              <summary>印刷画面が開かないとき</summary>
              <p>iPhone（Safari）は「共有」→「プリント」、Android（Chrome）は「⋮」→「共有」→「印刷」を選びます。Androidでは「PDFとして保存」も選べます。iPhoneではプリントのプレビューを広げて共有から「ファイルに保存」を選びます。</p>
              <p>アプリ内ブラウザではSafariかChromeで開き直してください。年月や特別休日が引き継がれない場合があります。</p>
              <p>用紙はA4縦、倍率は100%にし、ヘッダーとフッターをオフにしてください。</p>
            </details>
            {expanded && <p className="target" aria-live="polite">共有メニューの印刷対象<br/>{dayTarget ? formatJapaneseDate(dayTarget) + "・1枚" : year + "年" + month + "月・" + daysInMonth + "枚"}</p>}
          </aside>
          <PrintPreview single={dayTarget} year={year} month={month} daysInMonth={daysInMonth}
            customDays={dayTarget ? customByMonth[formatMonthKey(dayTarget.year, dayTarget.month)] ?? [] : customDays}
            selectedDay={selectedDay} onSelectedDayChange={setSelectedDay}/>
        </div>
        <footer>特別休日はこのブラウザに保存されます。予約情報は保存しません。</footer>
      </main>
    </div>
    {dayTarget && kind ? <div className="print-root" aria-hidden="true">
      <ReservationSheet date={dayTarget} holiday={isHolidayKind(kind)} printClassName="print-sheet" />
    </div> : <PrintAllSheets year={year} month={month} customDays={customDays} />}
  </>;
}
