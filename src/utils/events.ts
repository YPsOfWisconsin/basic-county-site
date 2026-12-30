export function calendarDate(date: Date): string {
  return date.toISOString().slice(0, 10).replaceAll('-', '');
}

export function calendarEndDate(date: Date, endDate?: Date): string {
  const lastDay = endDate ? new Date(endDate) : new Date(date);
  lastDay.setUTCDate(lastDay.getUTCDate() + 1);
  return calendarDate(lastDay);
}

export function escapeCalendarText(value: string): string {
  return value
    .replaceAll('\\', '\\\\')
    .replaceAll('\r\n', '\\n')
    .replaceAll('\n', '\\n')
    .replaceAll(',', '\\,')
    .replaceAll(';', '\\;');
}

export function foldCalendarLine(line: string): string {
  const encoder = new TextEncoder();
  const folded: string[] = [];
  let segment = '';
  let byteLength = 0;

  for (const character of line) {
    const characterLength = encoder.encode(character).length;
    if (byteLength + characterLength > 75) {
      folded.push(segment);
      segment = ` ${character}`;
      byteLength = 1 + characterLength;
    } else {
      segment += character;
      byteLength += characterLength;
    }
  }

  folded.push(segment);
  return folded.join('\r\n');
}

export function upcomingEvents<T extends { data: { date: Date; endDate?: Date } }>(
  events: T[],
  now = new Date(),
): T[] {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return events
    .filter((event) => (event.data.endDate ?? event.data.date).getTime() >= today)
    .sort((a, b) => a.data.date.getTime() - b.data.date.getTime());
}
