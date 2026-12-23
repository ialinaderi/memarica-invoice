import { expect, it, vi } from "vitest";
import { newItem } from "../lib/invoice";
import {
    deleteInvoice,
    duplicateInvoice,
    exportBackup,
    getState,
    importBackup,
    reload,
    saveInvoice,
    setInvoiceStatus,
} from "../store";

const form = (values) => ({
    id: "a",
    number: "05-10-40",
    date: "1405/10/2",
    name: "علی",
    gender: "آقا",
    items: [newItem({ productName: "ترمووود", price: "1000", quantity: "2" })],
    ...values,
});

it("migrates the history of older versions and leaves the original alone", () => {
    const old = JSON.stringify([
        {
            invoiceNumber: "05-10-40",
            date: "1405/10/2",
            name: "علی",
            gender: "آقای",
            // Repeated ids, as the old edit bug produced.
            products: [
                { id: "1", productName: "الف", price: 500, quantity: 3, unit: "عدد" },
                { id: "1", productName: "ب", brand: "فنلاندی", price: 1000, quantity: 2.5 },
            ],
        },
    ]);
    localStorage.setItem("history", old);
    reload();

    const { invoices, customers, products } = getState();
    expect(invoices).toHaveLength(1);
    expect(invoices[0]).toMatchObject({ number: "05-10-40", gender: "آقا", status: "pending" });
    expect(invoices[0].items.map((i) => [i.productName, i.price, i.quantity, i.unit])).toEqual([
        ["الف", "500", "3", "عدد"],
        ["ب", "1000", "2.5", "مترمربع"],
    ]);
    expect(new Set(invoices[0].items.map((i) => i.id)).size).toBe(2);
    expect(customers).toHaveLength(1);
    expect(products).toHaveLength(2);
    expect(localStorage.getItem("history")).toBe(old);
});

it("keeps damaged data aside instead of overwriting it", () => {
    localStorage.setItem("memarica:data", "{broken");
    reload();
    expect(getState().invoices).toEqual([]);
    const copy = Object.keys(localStorage).find((k) => k.startsWith("memarica:data:damaged:"));
    expect(localStorage.getItem(copy)).toBe("{broken");
});

it("updates an invoice in place and survives a reload", () => {
    saveInvoice(form());
    saveInvoice(form({ name: "رضا" }));
    reload();
    expect(getState().invoices.map((i) => i.name)).toEqual(["رضا"]);
});

it("remembers the latest price of a product once", () => {
    saveInvoice(form());
    saveInvoice(
        form({
            id: "b",
            number: "05-10-41",
            items: [newItem({ productName: "ترمووود", price: "2000", quantity: "1" })],
        })
    );
    expect(getState().products).toMatchObject([{ productName: "ترمووود", price: "2000" }]);
    expect(getState().customers).toHaveLength(1);
});

it("does not pretend to save when the storage is full", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new Error("full");
    });
    expect(() => saveInvoice(form())).toThrow("full");
    expect(getState().invoices).toEqual([]);
});

it("deletes with undo, back in the same place", () => {
    saveInvoice(form());
    saveInvoice(form({ id: "b", number: "05-10-41" }));
    const undo = deleteInvoice("a");
    expect(getState().invoices.map((i) => i.id)).toEqual(["b"]);
    undo();
    expect(getState().invoices.map((i) => i.id)).toEqual(["a", "b"]);
});

it("duplicates as a separate, pending invoice", () => {
    saveInvoice(form({ status: "paid" }));
    const copy = duplicateInvoice("a");
    expect(copy).toMatchObject({ name: "علی", status: "pending" });
    expect(copy.number).not.toBe("05-10-40");
    expect(copy.items[0].id).not.toBe(getState().invoices[0].items[0].id);
    expect(getState().invoices).toHaveLength(2);
});

it("restores a backup and merges without losing newer work", () => {
    saveInvoice(form());
    const backup = exportBackup();

    localStorage.clear();
    reload();
    expect(importBackup(backup)).toEqual({ added: 1, updated: 0 });

    vi.spyOn(Date, "now").mockReturnValue(Date.now() + 1000);
    setInvoiceStatus("a", "paid");
    saveInvoice(form({ id: "b", number: "05-10-41" }));
    expect(importBackup(backup)).toEqual({ added: 0, updated: 0 });
    expect(getState().invoices.map((i) => [i.id, i.status])).toEqual([
        ["a", "paid"],
        ["b", "pending"],
    ]);
    expect(getState().customers).toHaveLength(1);
});

it("refuses files that are not a backup", () => {
    expect(() => importBackup("hello")).toThrow("پشتیبان");
    expect(() => importBackup("{}")).toThrow("پشتیبان");
});
