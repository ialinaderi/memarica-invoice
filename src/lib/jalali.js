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

/** Returns { year, month, day }, or null when the text is not a real date. */
export function parseJalali(text) {
    const match = toEnglishDigits(text)
        .trim()
        .match(/^(1[2-5]\d{2})\s*[/\-.]\s*(\d{1,2})\s*[/\-.]\s*(\d{1,2})$/);
    if (!match) return null;
    const [year, month, day] = match.slice(1).map(Number);
    if (month < 1 || month > 12 || day < 1) return null;
    const length = month <= 6 ? 31 : month <= 11 || isLeap(year) ? 30 : 29;
    return day <= length ? { year, month, day } : null;
}

export const formatJalali = ({ year, month, day }) => `${year}/${month}/${day}`;
