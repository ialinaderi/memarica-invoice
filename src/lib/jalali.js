import { toEnglishDigits } from "./digits";

export const MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];

/** Today in the Persian calendar, e.g. "1405/10/2". */
export function todayJalali(now = new Date()) {
    const parts = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
        year: "numeric",
        month: "numeric",
        day: "numeric",
    }).formatToParts(now);
    const get = (type) => parts.find((p) => p.type === type).value;
    return `${get("year")}/${get("month")}/${get("day")}`;
}

const isLeap = (year) => (25 * year + 11) % 33 < 8;

export const monthLength = (year, month) =>
    month <= 6 ? 31 : month <= 11 || isLeap(year) ? 30 : 29;

const DAY = 86_400_000;
const persianUtc = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    timeZone: "UTC",
});

/** Weekday of the first day of a month, counted from Saturday = 0. */
export function firstWeekday(year, month) {
    const dayOfYear = month <= 7 ? (month - 1) * 31 : 186 + (month - 7) * 30;
    // Norouz is on 19 to 22 March, so the right day is close to this one.
    const guess = Date.UTC(year + 621, 2, 21) + dayOfYear * DAY;
    for (const offset of [0, -1, 1, -2, 2]) {
        const date = new Date(guess + offset * DAY);
        const parts = Object.fromEntries(persianUtc.formatToParts(date).map((p) => [p.type, p.value]));
        if (Number(parts.month) === month && Number(parts.day) === 1) return (date.getUTCDay() + 1) % 7;
    }
    return 0;
}

/** Returns { year, month, day }, or null when the text is not a real date. */
export function parseJalali(text) {
    const match = toEnglishDigits(text)
        .trim()
        .match(/^(1[2-5]\d{2})\s*[/\-.]\s*(\d{1,2})\s*[/\-.]\s*(\d{1,2})$/);
    if (!match) return null;
    const [year, month, day] = match.slice(1).map(Number);
    if (month < 1 || month > 12 || day < 1) return null;
    return day <= monthLength(year, month) ? { year, month, day } : null;
}

export const formatJalali = ({ year, month, day }) => `${year}/${month}/${day}`;
