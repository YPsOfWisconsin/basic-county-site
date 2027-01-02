import { calendarLinks } from './googleCalendar';

const timeZone = 'America/Chicago';
const hourInChicago = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', hourCycle: 'h23' });
const timeInChicago = new Intl.DateTimeFormat('en-US', { timeZone, timeStyle: 'short' });
const samples = [
  { title: 'County meeting', hour: 18, days: 7 },
  { title: 'Community clean-up', hour: 9, days: 16 },
];

export function sampleEvents(site: { slug: string; countyName: string }, now = new Date()) {
  return samples.map(({ title, hour, days }) => {
    // Start near local noon on the target day, after any daylight saving change.
    const date = new Date(now);
    date.setUTCDate(date.getUTCDate() + days);
    date.setUTCHours(18, 0, 0, 0);
    date.setUTCHours(18 + hour - Number(hourInChicago.format(date)));

    const location = 'Sample event';
    const description = 'This is a demo event. You can try adding it to your own calendar.';
    const start = date.toISOString();
    const { google, ics } = calendarLinks({
      id: `demo-${site.slug}-${start}`,
      title: `[Demo] ${site.countyName} — ${title}`,
      start,
      end: new Date(date.getTime() + 3600000).toISOString(),
      allDay: false,
      location,
      description,
      link: '',
    });
    return {
      title, date, timeZone, location, description, google,
      range: timeInChicago.format(date) + ' CT',
      ics: 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics),
    };
  });
}
