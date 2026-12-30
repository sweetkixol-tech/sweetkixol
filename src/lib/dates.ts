export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Formats ISO YYYY-MM-DD into Egyptian Day / Month / Year (DD/MM/YYYY).
 */
export function formatEgyptianDate(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

export function getTodayDateString(now: Date = new Date()): string {
  return formatLocalDate(now);
}

export function getTomorrowDateString(now: Date = new Date()): string {
  const tomorrow = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1
  );
  return formatLocalDate(tomorrow);
}

export function isAtLeastTomorrow(
  dateStr: string,
  now: Date = new Date()
): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  return dateStr >= getTomorrowDateString(now);
}

export function isBirthdayToday(
  birthDate: string,
  now: Date = new Date()
): boolean {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return false;
  const [, month, day] = birthDate.split("-").map(Number);
  return month === now.getMonth() + 1 && day === now.getDate();
}

export function getDaysUntilBirthday(
  birthDate: string,
  now: Date = new Date()
): number {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return -1;
  const [, month, day] = birthDate.split("-").map(Number);
  const todayMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );
  let nextBday = new Date(now.getFullYear(), month - 1, day);
  if (nextBday < todayMidnight) {
    nextBday = new Date(now.getFullYear() + 1, month - 1, day);
  }
  const diffMs = nextBday.getTime() - todayMidnight.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function normalizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, "").trim();
}
