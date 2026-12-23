import { computeTotals, itemTotal } from "./invoice";
import { MONTHS, parseJalali } from "./jalali";

const monthIndex = ({ year, month }) => year * 12 + month - 1;

/** Sales of the last `count` months, oldest first, including empty months. */
export function salesByMonth(invoices, today, count = 6) {
    const last = monthIndex(parseJalali(today));
    const months = Array.from({ length: count }, (_, i) => {
        const index = last - count + 1 + i;
        return { index, year: Math.floor(index / 12), name: MONTHS[index % 12], total: 0, count: 0 };
    });
    for (const invoice of invoices) {
        const date = parseJalali(invoice.date);
        const month = date && months.find((m) => m.index === monthIndex(date));
        if (!month) continue;
        month.total += computeTotals(invoice).total;
        month.count++;
    }
    return months;
}

function rank(entries, limit) {
    const totals = new Map();
    for (const [name, value] of entries) totals.set(name, (totals.get(name) ?? 0) + value);
    return [...totals]
        .map(([name, total]) => ({ name, total }))
        .sort((a, b) => b.total - a.total)
        .slice(0, limit);
}

export const topCustomers = (invoices, limit = 5) =>
    rank(invoices.map((i) => [i.name, computeTotals(i).total]), limit);

export const topProducts = (invoices, limit = 5) =>
    rank(invoices.flatMap((i) => i.items.map((item) => [item.productName, itemTotal(item)])), limit);

/** Spreadsheet of all invoices; opens correctly in Excel. */
export function toCsv(invoices, statuses) {
    const cell = (value) => {
        let text = String(value ?? "");
        // Keep a spreadsheet from running text that looks like a formula.
        if (typeof value !== "number" && /^[=+\-@\t]/.test(text)) text = `'${text}`;
        return `"${text.replace(/"/g, '""')}"`;
    };
    const rows = invoices.map((i) => {
        const t = computeTotals(i);
        const items = i.items.map((x) => `${x.productName} (${x.quantity} ${x.unit})`).join("، ");
        return [i.number, i.date, i.name, i.phone, items, t.subtotal, t.discount, t.tax, t.shipping, t.total, statuses[i.status]];
    });
    const head = ["شماره", "تاریخ", "مشتری", "تلفن", "محصولات", "جمع محصولات", "تخفیف", "مالیات", "حمل", "جمع کل", "وضعیت"];
    return "\ufeff" + [head, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
}
