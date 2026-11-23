/** Renewal adds one month, counted from the current end date if still active, otherwise from now. */
export function renewedEndDate(currentEnd: string | null | undefined, now: Date = new Date()): Date {
  const end = currentEnd ? new Date(currentEnd) : null;
  const base = end && !Number.isNaN(end.getTime()) && end.getTime() > now.getTime() ? end : now;
  const next = new Date(base);
  next.setMonth(next.getMonth() + 1);
  return next;
}

/** Short Arabic "time ago" label for the last sign-in. */
export function timeAgoAr(iso: string | null, now: Date = new Date()): string {
  if (!iso) return "لم يدخل بعد";
  const mins = Math.floor((now.getTime() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "الآن";
  if (mins < 60) return `منذ ${mins} دقيقة`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `منذ ${hours} ساعة`;
  return `منذ ${Math.floor(hours / 24)} يوم`;
}
