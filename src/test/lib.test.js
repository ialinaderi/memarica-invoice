import { describe, expect, it } from "vitest";
import { cleanNumber, groupDigits, numberToWords, parseNumber } from "../lib/digits";
import { computeTotals, newItem, nextInvoiceNumber, validateInvoice } from "../lib/invoice";
import { firstWeekday, parseJalali, todayJalali } from "../lib/jalali";
import { formatSheba, isValidCard, isValidSheba, paymentLines } from "../lib/bank";
import { paginate } from "../lib/pagination";
import { groupByMonth, salesByMonth, toCsv, topProducts } from "../lib/reports";
import { matches } from "../lib/search";

const invoice = (values) => ({
    id: "a",
    number: "05-10-40",
    date: "1405/10/2",
    name: "علی",
    items: [newItem({ id: "x", productName: "ترمووود", price: "1000", quantity: "2.5" })],
    discountType: "amount",
    discount: "",
    taxPercent: "",
    shipping: "",
    status: "pending",
    ...values,
});

describe("numbers", () => {
    it("reads Persian and Arabic digits and separators", () => {
        expect(cleanNumber("۱۵۰۰")).toBe("1500");
        expect(cleanNumber("١٬٥٠٠")).toBe("1500");
        expect(parseNumber("۱۲٫۵")).toBe(12.5);
        expect(parseNumber("")).toBeNull();
    });
    it("keeps a half-typed decimal", () => expect(cleanNumber("3.")).toBe("3."));
    it("groups thousands", () => expect(groupDigits("1500000")).toBe("1,500,000"));
    it("writes amounts in words", () => {
        expect(numberToWords(0)).toBe("صفر");
        expect(numberToWords(1250014)).toBe("یک میلیون و دویست و پنجاه هزار و چهارده");
    });
});

describe("dates", () => {
    it("formats today in the Persian calendar", () =>
        expect(todayJalali(new Date(2026, 11, 23, 12))).toBe("1405/10/2"));
    it("knows the weekday a month starts on", () => {
        expect(firstWeekday(1405, 1)).toBe(0); // Saturday, 21 March 2026
        expect(firstWeekday(1405, 10)).toBe(3); // Tuesday, 22 December 2026
        expect(firstWeekday(1404, 1)).toBe(6); // Friday, 21 March 2025
    });
    it("rejects dates that do not exist", () => {
        expect(parseJalali("۱۴۰۵/۱۰/۲")).toEqual({ year: 1405, month: 10, day: 2 });
        expect(parseJalali("1403/12/30")).not.toBeNull(); // leap year
        expect(parseJalali("1404/12/30")).toBeNull();
        expect(parseJalali("1405/7/31")).toBeNull();
        expect(parseJalali("1405/13/1")).toBeNull();
    });
});

describe("invoice numbers", () => {
    const numbers = (...list) => list.map((number) => ({ number }));
    it("starts at the configured number", () =>
        expect(nextInvoiceNumber([], "1405/10/2", "40")).toBe("05-10-40"));
    it("continues after the highest number of the month", () =>
        expect(
            nextInvoiceNumber(numbers("05-10-41", "05-10-40", "05-9-80", "05-10-x"), "1405/10/2", "40")
        ).toBe("05-10-42"));
    it("zero-pads the month", () =>
        expect(nextInvoiceNumber([], "1405/3/2", "1")).toBe("05-03-1"));
});

describe("totals", () => {
    it("applies discount, then tax, then shipping", () =>
        expect(
            computeTotals(invoice({ discountType: "percent", discount: "10", taxPercent: "10", shipping: "100" }))
        ).toEqual({ subtotal: 2500, discount: 250, tax: 225, shipping: 100, total: 2575 }));
    it("never goes below zero", () =>
        expect(computeTotals(invoice({ discount: "9999" })).total).toBe(0));
});

describe("validation", () => {
    it("accepts a complete invoice", () => expect(validateInvoice(invoice(), [])).toEqual({}));
    it("rejects a number that belongs to another invoice", () => {
        expect(validateInvoice(invoice(), [invoice({ id: "b" })])).toHaveProperty("number");
        expect(validateInvoice(invoice(), [invoice()])).toEqual({});
    });
    it("reports half-filled products instead of dropping them", () =>
        expect(
            validateInvoice(invoice({ items: [newItem({ id: "x", productName: "چوب" })] }), [])
        ).toEqual({ "x.price": expect.any(String), "x.quantity": expect.any(String) }));
});

describe("PDF pages", () => {
    const items = (n) => Array.from({ length: n }, (_, i) => newItem({ productName: `P${i}` }));
    it("pads a short invoice to seven rows", () => {
        const pages = paginate(items(2));
        expect(pages).toHaveLength(1);
        expect(pages[0]).toHaveLength(7);
    });
    it("keeps every product, in order, whatever the count", () => {
        for (let n = 1; n < 60; n++) {
            const list = items(n);
            const pages = paginate(list, { reserved: 100, sidebar: 200 });
            expect(pages.flat().filter(Boolean)).toEqual(list);
            expect(pages.every((page) => page.some(Boolean))).toBe(true);
        }
    });
});

describe("reports", () => {
    it("groups sales by month across a new year", () => {
        const months = salesByMonth(
            [invoice({ date: "1404/12/5" }), invoice({ date: "1405/1/5" }), invoice({ date: "1403/1/1" })],
            "1405/1/20",
            3
        );
        expect(months.map((m) => [m.year, m.name, m.total])).toEqual([
            [1404, "بهمن", 0],
            [1404, "اسفند", 2500],
            [1405, "فروردین", 2500],
        ]);
    });
    it("lists newest first per month, with full month totals", () => {
        const groups = groupByMonth(
            [
                invoice({ id: "old", date: "1405/9/30" }),
                invoice({ id: "early", date: "1405/10/2" }),
                invoice({ id: "late", date: "1405/10/12" }),
                invoice({ id: "canceled", date: "1405/10/1", status: "canceled" }),
            ],
            1
        );
        expect(groups).toHaveLength(1);
        expect(groups[0]).toMatchObject({ label: "دی ۱۴۰۵", total: 5000 });
        expect(groups[0].invoices.map((i) => i.id)).toEqual(["late"]);
    });
    it("ranks products", () =>
        expect(topProducts([invoice(), invoice()])).toEqual([{ name: "ترمووود", total: 5000 }]));
    it("escapes text in the CSV file", () => {
        const csv = toCsv([invoice({ name: '=1+"2"' })], { pending: "در انتظار" });
        expect(csv).toContain(`"'=1+""2"""`);
    });
});

it("search ignores Arabic letters, half-spaces and digit style", () => {
    expect(matches("علي ۴۰", ["علی نادری", "05-10-40"])).toBe(true);
    expect(matches("رضا", ["علی نادری"])).toBe(false);
});

describe("bank details", () => {
    it("catches a mistyped card or sheba number", () => {
        expect(isValidCard("6037 9911 1111 1115")).toBe(false);
        expect(isValidCard("۴۱۱۱ ۱۱۱۱ ۱۱۱۱ ۱۱۱۱")).toBe(true);
        expect(isValidCard("4111 1111 1111 1112")).toBe(false);
        expect(isValidSheba("IR06 2960 0000 0010 0324 2000 01")).toBe(true);
        expect(isValidSheba("062960000000100324200010")).toBe(false);
    });
    it("prints only what is filled in", () => {
        expect(formatSheba("062960000000100324200001")).toBe("IR06 2960 0000 0010 0324 2000 01");
        const empty = { accountOwner: "", bankName: " ", cardNumber: "", accountNumber: "", sheba: "" };
        expect(paymentLines(empty)).toEqual([]);
        expect(paymentLines({ ...empty, cardNumber: "4111111111111111" })).toMatchObject([
            { label: "شماره کارت", value: "4111 1111 1111 1111" },
        ]);
    });
});
