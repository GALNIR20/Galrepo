import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns';

export function toDateString(date: Date) {
  return format(date, 'yyyy-MM-dd');
}

export function parseDate(value: string) {
  return parseISO(value);
}

export function addDaysToDate(value: string, days: number) {
  return toDateString(addDays(parseISO(value), days));
}

export function daysBetween(start: string, end: string) {
  return differenceInCalendarDays(parseISO(end), parseISO(start));
}
