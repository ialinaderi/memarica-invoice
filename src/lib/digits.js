const PERSIAN = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC = "٠١٢٣٤٥٦٧٨٩";

export const toEnglishDigits = (value) =>
    String(value ?? "")
        .replace(/[۰-۹]/g, (d) => PERSIAN.indexOf(d))
        .replace(/[٠-٩]/g, (d) => ARABIC.indexOf(d));

export const toPersianDigits = (value) =>
    String(value ?? "").replace(/\d/g, (d) => PERSIAN[d]);

/**
 * Cleans what the user typed into a plain decimal string such as "1500.5".
 * Accepts Persian and Arabic digits, thousands separators and the Persian "٫".
 */
export function cleanNumber(value, { decimals = true } = {}) {
    const text = toEnglishDigits(value).replace(/[٫/]/g, ".");
    const [whole, ...rest] = text.replace(/[^\d.]/g, "").split(".");
    const integer = whole.replace(/^0+(?=\d)/, "");
    if (!decimals || rest.length === 0) return integer;
    return `${integer || "0"}.${rest.join("")}`;
}

/** The number behind a field, or null while it is empty. */
export function parseNumber(value) {
    if (typeof value === "number") return Number.isFinite(value) ? value : null;
    const cleaned = cleanNumber(value);
    return cleaned === "" ? null : parseFloat(cleaned);
}

/** 1500000 -> "1,500,000", for showing a price inside its input. */
export const groupDigits = (value) =>
    cleanNumber(value, { decimals: false }).replace(/\B(?=(\d{3})+$)/g, ",");

export const formatNumber = (value) => (value || 0).toLocaleString("fa-IR");
export const formatToman = (value) => `${formatNumber(value)} تومان`;

const ONES = ["", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه", "ده", "یازده", "دوازده", "سیزده", "چهارده", "پانزده", "شانزده", "هفده", "هجده", "نوزده"];
const TENS = ["", "", "بیست", "سی", "چهل", "پنجاه", "شصت", "هفتاد", "هشتاد", "نود"];
const HUNDREDS = ["", "صد", "دویست", "سیصد", "چهارصد", "پانصد", "ششصد", "هفتصد", "هشتصد", "نهصد"];
const SCALES = ["", " هزار", " میلیون", " میلیارد", " تریلیون"];

function threeDigitsToWords(n) {
    const parts = [HUNDREDS[Math.floor(n / 100)]];
    const rest = n % 100;
    if (rest < 20) parts.push(ONES[rest]);
    else parts.push(TENS[Math.floor(rest / 10)], ONES[rest % 10]);
    return parts.filter(Boolean).join(" و ");
}

export function numberToWords(value) {
    let n = Math.round(value || 0);
    if (n === 0) return "صفر";
    if (n >= 1e15) return toPersianDigits(n);
    const groups = [];
    for (let scale = 0; n > 0; scale++) {
        const group = n % 1000;
        if (group) groups.unshift(threeDigitsToWords(group) + SCALES[scale]);
        n = Math.floor(n / 1000);
    }
    return groups.join(" و ");
}
