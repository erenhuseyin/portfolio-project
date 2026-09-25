const APP_TIME_ZONE = "Europe/Istanbul";

/**
 * Returns a YYYY-MM-DD calendar-day string in the app's timezone, not the
 * server process's timezone (which is UTC in most hosting environments and
 * would misclassify due dates near local midnight).
 */
export function localDateString(date: Date = new Date(), daysOffset = 0): string {
  const shifted = new Date(date.getTime() + daysOffset * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(shifted);
}

// --- Saf takvim-string matematiği (hepsi UTC üzerinden, TZ-güvenli) ---

function parseYMD(s: string): { y: number; m: number; d: number } {
  const [y, m, d] = s.split("-").map(Number);
  return { y, m, d };
}

function toStr(dt: Date): string {
  return dt.toISOString().slice(0, 10);
}

const TR_MONTHS = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];
const TR_MONTHS_SHORT = [
  "Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara",
];
// getUTCDay(): 0=Pazar .. 6=Cumartesi
const TR_DAYS_SHORT = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];

/** İlgili haftanın Pazartesi'si (YYYY-MM-DD). */
export function weekStart(date: Date = new Date()): string {
  const { y, m, d } = parseYMD(localDateString(date));
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dow = dt.getUTCDay(); // 0=Paz..6=Cmt
  const diff = dow === 0 ? -6 : 1 - dow;
  dt.setUTCDate(dt.getUTCDate() + diff);
  return toStr(dt);
}

/** Ayın 1'i (YYYY-MM-01). */
export function monthStart(date: Date = new Date()): string {
  const { y, m } = parseYMD(localDateString(date));
  return `${y}-${String(m).padStart(2, "0")}-01`;
}

/** Yılın 1 Ocak'ı (YYYY-01-01). */
export function yearStart(date: Date = new Date()): string {
  const { y } = parseYMD(localDateString(date));
  return `${y}-01-01`;
}

export function addDays(dateStr: string, n: number): string {
  const { y, m, d } = parseYMD(dateStr);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + n);
  return toStr(dt);
}

/** Ayın 1'i gibi güvenli girdilerde kullan (gün taşması normalize edilir). */
export function addMonths(dateStr: string, n: number): string {
  const { y, m, d } = parseYMD(dateStr);
  return toStr(new Date(Date.UTC(y, m - 1 + n, d)));
}

export function addYears(dateStr: string, n: number): string {
  return addMonths(dateStr, n * 12);
}

/** Bugün (veya `from`) itibarıyla ay-gün'ün bir sonraki yıllık tekrarı. */
export function nextYearlyOccurrence(eventDateStr: string, from: string = localDateString()): string {
  const ev = parseYMD(eventDateStr);
  const fromY = parseYMD(from).y;
  for (const year of [fromY, fromY + 1]) {
    const s = toStr(new Date(Date.UTC(year, ev.m - 1, ev.d)));
    if (s >= from) return s;
  }
  return toStr(new Date(Date.UTC(fromY + 1, ev.m - 1, ev.d)));
}

/** Bir olayın verilen tarihe göre etkin (recurring ise çözülmüş) tarihi. */
export function effectiveEventDate(
  eventDateStr: string,
  recurringYearly: boolean,
  from: string = localDateString(),
): string {
  return recurringYearly ? nextYearlyOccurrence(eventDateStr, from) : eventDateStr;
}

/** İki tarih arasındaki tam gün farkı (b - a). */
export function daysBetween(a: string, b: string): number {
  const pa = parseYMD(a);
  const pb = parseYMD(b);
  const ms = Date.UTC(pb.y, pb.m - 1, pb.d) - Date.UTC(pa.y, pa.m - 1, pa.d);
  return Math.round(ms / 86400000);
}

/** Pazartesi'den başlayan 6x7 = 42 hücrelik ay ızgarası. */
export function buildMonthGrid(monthStartStr: string): { date: string; inMonth: boolean }[] {
  const { y, m } = parseYMD(monthStartStr);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const dow = first.getUTCDay();
  const lead = dow === 0 ? 6 : dow - 1;
  const start = new Date(first);
  start.setUTCDate(start.getUTCDate() - lead);

  const cells: { date: string; inMonth: boolean }[] = [];
  for (let i = 0; i < 42; i++) {
    const dt = new Date(start);
    dt.setUTCDate(dt.getUTCDate() + i);
    cells.push({ date: toStr(dt), inMonth: dt.getUTCMonth() === m - 1 });
  }
  return cells;
}

/** "3 Eyl Çar" */
export function formatDateTR(dateStr: string): string {
  const { y, m, d } = parseYMD(dateStr);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return `${d} ${TR_MONTHS_SHORT[m - 1]} ${TR_DAYS_SHORT[dt.getUTCDay()]}`;
}

/** "1–7 Eylül" / "29 Eylül – 5 Ekim" */
export function formatRangeTR(startStr: string, endStr: string): string {
  const a = parseYMD(startStr);
  const b = parseYMD(endStr);
  if (a.m === b.m && a.y === b.y) return `${a.d}–${b.d} ${TR_MONTHS[a.m - 1]}`;
  return `${a.d} ${TR_MONTHS_SHORT[a.m - 1]} – ${b.d} ${TR_MONTHS_SHORT[b.m - 1]}`;
}

/** "Eylül 2026" */
export function formatMonthTR(monthStartStr: string): string {
  const { y, m } = parseYMD(monthStartStr);
  return `${TR_MONTHS[m - 1]} ${y}`;
}

/** dateStr'nin gün numarası (1-31). */
export function dayOfMonth(dateStr: string): number {
  return parseYMD(dateStr).d;
}

/** dateStr'nin haftanın kaçıncı günü olduğu (0=Pazartesi .. 6=Pazar). */
export function weekdayOffset(dateStr: string): number {
  const { y, m, d } = parseYMD(dateStr);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return dow === 0 ? 6 : dow - 1;
}
