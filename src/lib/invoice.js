import { cleanNumber, parseNumber, toEnglishDigits } from "./digits";
import { formatJalali, parseJalali, todayJalali } from "./jalali";

// The first one is the default of a new product.
export const UNITS = [
    "مترمربع",
    "عدد",
    "متر طول",
    "شاخه",
    "مترمکعب",
    "ورق",
    "بسته",
    "کارتن",
    "پالت",
    "رول",
    "دست",
    "جفت",
    "کیلوگرم",
    "لیتر",
    "گالن",
    "ساعت",
    "روز",
];
export const GENDERS = ["آقا", "خانم", "هیچکدام"];
export const STATUSES = {
    pending: "در انتظار",
    approved: "تأیید شده",
    paid: "پرداخت شده",
    canceled: "لغو شده",
};

export const DEFAULT_SETTINGS = {
    phone: "",
    address: "",
    website: "",
    terms: [
        "در صورت سفارش محصول بین 1 الی 7 روز تحویل مشتری خواهد شد.",
        "هزینه حمل و نقل به عهده مشتری می‌باشد.",
        "اعتبار پیش‌فاکتور تا 24 ساعت می‌باشد.",
        "قیمت های ارائه شده بدون احتساب کسورات قانونی می‌باشد.",
    ].join("\n"),
    taxPercent: "",
    firstNumber: "40",
    amountInWords: false,
    thanks: "از اینکه معماریکا را انتخاب کردید متشکریم!",
    accountOwner: "",
    bankName: "",
    cardNumber: "",
    accountNumber: "",
    sheba: "",
};

export const newId = () =>
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export const newItem = (values) => ({
    id: newId(),
    productName: "",
    brand: "",
    price: "",
    quantity: "",
    unit: UNITS[0],
    ...values,
});

export const honorific = (gender) =>
    gender === "آقا" ? "آقای" : gender === "خانم" ? "خانم" : "";

export const customerTitle = ({ name, gender }) =>
    `${honorific(gender)} ${name}`.trim();

/** Next free number of the month, in the shop's "05-10-40" style. */
export function nextInvoiceNumber(invoices, date, firstNumber) {
    const { year, month } = parseJalali(date) ?? parseJalali(todayJalali());
    const prefix = `${String(year).slice(2)}-${String(month).padStart(2, "0")}-`;
    const used = invoices
        .filter((i) => i.number.startsWith(prefix))
        .map((i) => i.number.slice(prefix.length))
        .filter((n) => /^\d+$/.test(n))
        .map(Number);
    const first = parseNumber(firstNumber) ?? 1;
    return prefix + Math.max(first, ...used.map((n) => n + 1));
}

export function blankInvoice(invoices, settings) {
    const date = todayJalali();
    return {
        id: newId(),
        number: nextInvoiceNumber(invoices, date, settings.firstNumber),
        date,
        name: "",
        gender: GENDERS[0],
        phone: "",
        address: "",
        items: [newItem()],
        discountType: "amount",
        discount: "",
        taxPercent: settings.taxPercent,
        shipping: "",
        notes: "",
        status: "pending",
    };
}

export const isItemEmpty = (item) =>
    !item.productName.trim() && !item.brand.trim() && !item.price && !item.quantity;

export const itemTotal = (item) =>
    Math.round((parseNumber(item.price) ?? 0) * (parseNumber(item.quantity) ?? 0));

export function computeTotals(invoice) {
    const subtotal = invoice.items.reduce((sum, item) => sum + itemTotal(item), 0);
    const value = parseNumber(invoice.discount) ?? 0;
    const wanted =
        invoice.discountType === "percent" ? Math.round((subtotal * value) / 100) : value;
    const discount = Math.min(wanted, subtotal);
    const tax = Math.round(
        ((subtotal - discount) * (parseNumber(invoice.taxPercent) ?? 0)) / 100
    );
    const shipping = parseNumber(invoice.shipping) ?? 0;
    return { subtotal, discount, tax, shipping, total: subtotal - discount + tax + shipping };
}

/** Returns { field: message }; item problems are keyed "<item id>.<field>". */
export function validateInvoice(invoice, invoices) {
    const errors = {};
    const number = invoice.number.trim();
    if (!number) errors.number = "شماره صورتحساب را وارد کنید";
    else if (invoices.some((i) => i.id !== invoice.id && i.number === number))
        errors.number = "این شماره قبلاً استفاده شده است";
    if (!parseJalali(invoice.date)) errors.date = "تاریخ را مثل 1405/10/2 وارد کنید";
    if (!invoice.name.trim()) errors.name = "نام مشتری را وارد کنید";

    const items = invoice.items.filter((item) => !isItemEmpty(item));
    if (items.length === 0) errors.items = "حداقل یک محصول وارد کنید";
    for (const item of items) {
        if (!item.productName.trim()) errors[`${item.id}.productName`] = "نام محصول را وارد کنید";
        if (!parseNumber(item.price)) errors[`${item.id}.price`] = "قیمت را وارد کنید";
        if (!parseNumber(item.quantity)) errors[`${item.id}.quantity`] = "مقدار را وارد کنید";
    }
    if (invoice.discountType === "percent" && parseNumber(invoice.discount) > 100)
        errors.discount = "تخفیف نمی‌تواند بیشتر از ۱۰۰ درصد باشد";
    else if (invoice.discountType === "amount") {
        const { subtotal } = computeTotals(invoice);
        if (parseNumber(invoice.discount) > subtotal)
            errors.discount = "تخفیف نمی‌تواند بیشتر از مبلغ محصولات باشد";
    }
    if (parseNumber(invoice.taxPercent) > 100)
        errors.taxPercent = "مالیات نمی‌تواند بیشتر از ۱۰۰ درصد باشد";
    return errors;
}

const text = (value) => (value === null || value === undefined ? "" : String(value));
const oneOf = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);

/**
 * Turns anything that came from storage, a backup file or the form into a
 * well-formed invoice, so the rest of the app never meets missing fields.
 */
export function normalizeInvoice(raw) {
    const date = parseJalali(raw.date);
    return {
        id: text(raw.id) || newId(),
        number: toEnglishDigits(raw.number).trim(),
        date: date ? formatJalali(date) : text(raw.date),
        name: text(raw.name).trim(),
        gender: oneOf(raw.gender, GENDERS, "هیچکدام"),
        phone: toEnglishDigits(raw.phone).trim(),
        address: text(raw.address).trim(),
        items: (Array.isArray(raw.items) ? raw.items : [])
            .filter((item) => item && typeof item === "object")
            .map((item) => ({
                id: text(item.id) || newId(),
                productName: text(item.productName).trim(),
                brand: text(item.brand).trim(),
                price: cleanNumber(item.price, { decimals: false }),
                quantity: cleanNumber(item.quantity),
                unit: text(item.unit) || UNITS[0],
            }))
            .filter((item) => !isItemEmpty(item)),
        discountType: oneOf(raw.discountType, ["amount", "percent"], "amount"),
        discount: cleanNumber(raw.discount, { decimals: raw.discountType === "percent" }),
        taxPercent: cleanNumber(raw.taxPercent),
        shipping: cleanNumber(raw.shipping, { decimals: false }),
        notes: text(raw.notes).trim(),
        status: oneOf(raw.status, Object.keys(STATUSES), "pending"),
        createdAt: Number(raw.createdAt) || 0,
        updatedAt: Number(raw.updatedAt) || 0,
    };
}

/** Converts one entry of the pre-1.0 "history" list. */
export function fromLegacy(old, index) {
    // Old versions stored "آقای" (or nothing) after an invoice was edited.
    const gender = old.gender === "آقای" ? "آقا" : old.gender;
    return normalizeInvoice({
        // Stable, so importing two backups of the same phone does not duplicate it.
        id: `legacy-${old.invoiceNumber}-${index}`,
        number: old.invoiceNumber,
        date: old.date,
        name: old.name,
        gender,
        // Old item ids could repeat inside an invoice, so they are not kept.
        items: (Array.isArray(old.products) ? old.products : []).map((product) => ({
            ...product,
            id: "",
        })),
        // Only the order is known, not the time.
        createdAt: index + 1,
        updatedAt: index + 1,
    });
}
