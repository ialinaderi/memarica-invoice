import { useSyncExternalStore } from "react";
import { toEnglishDigits } from "./lib/digits";
import {
    DEFAULT_SETTINGS,
    fromLegacy,
    newId,
    newItem,
    nextInvoiceNumber,
    normalizeInvoice,
} from "./lib/invoice";
import { todayJalali } from "./lib/jalali";

const KEY = "memarica:data";
const LEGACY_KEY = "history";
const DRAFT_PREFIX = "memarica:draft:";
const VERSION = 2;

const emptyState = () => ({
    version: VERSION,
    invoices: [],
    customers: [],
    products: [],
    settings: { ...DEFAULT_SETTINGS },
});

const list = (value) =>
    (Array.isArray(value) ? value : []).filter((x) => x && typeof x === "object");

const normalizeCustomer = (c) => ({
    id: String(c.id || newId()),
    name: String(c.name ?? "").trim(),
    gender: c.gender || "هیچکدام",
    phone: toEnglishDigits(c.phone).trim(),
    address: String(c.address ?? "").trim(),
});

const normalizeProduct = (p) => {
    const { productName, brand, price, unit } = newItem(p);
    return {
        id: String(p.id || newId()),
        productName: String(productName).trim(),
        brand: String(brand ?? "").trim(),
        price: String(price ?? ""),
        unit,
    };
};

function normalizeSettings(raw) {
    const settings = { ...DEFAULT_SETTINGS };
    for (const key of Object.keys(DEFAULT_SETTINGS)) {
        if (typeof raw?.[key] === typeof DEFAULT_SETTINGS[key]) settings[key] = raw[key];
    }
    return settings;
}

const normalizeState = (raw) => ({
    version: VERSION,
    invoices: list(raw.invoices).map(normalizeInvoice),
    customers: list(raw.customers).map(normalizeCustomer).filter((c) => c.name),
    products: list(raw.products).map(normalizeProduct).filter((p) => p.productName),
    settings: normalizeSettings(raw.settings),
});

/** Remembers the customer and products of an invoice for autocomplete. */
function remember(state, invoice) {
    let { customers, products } = state;
    if (invoice.name) {
        const match = customers.find(
            (c) =>
                c.name === invoice.name &&
                (!c.phone || !invoice.phone || c.phone === invoice.phone)
        );
        const customer = {
            id: match?.id ?? newId(),
            name: invoice.name,
            gender: invoice.gender,
            phone: invoice.phone || match?.phone || "",
            address: invoice.address || match?.address || "",
        };
        customers = [customer, ...customers.filter((c) => c !== match)];
    }
    for (const item of invoice.items) {
        const match = products.find(
            (p) =>
                p.productName === item.productName &&
                p.brand === item.brand &&
                p.unit === item.unit
        );
        products = [
            normalizeProduct({ ...item, id: match?.id ?? newId() }),
            ...products.filter((p) => p !== match),
        ];
    }
    return { ...state, customers, products };
}

function fromLegacyHistory(history) {
    const invoices = list(history).map(fromLegacy);
    return invoices.reduce(remember, { ...emptyState(), invoices });
}

function load() {
    const saved = localStorage.getItem(KEY);
    if (saved) {
        try {
            return normalizeState(JSON.parse(saved));
        } catch {
            // Keep the unreadable data aside instead of overwriting it.
            localStorage.setItem(`${KEY}:damaged:${Date.now()}`, saved);
        }
    }
    try {
        // The old list is only read, never changed, so it remains as a backup.
        return fromLegacyHistory(JSON.parse(localStorage.getItem(LEGACY_KEY)));
    } catch {
        return emptyState();
    }
}

let state = load();
const listeners = new Set();
const notify = () => listeners.forEach((listener) => listener());

/** Saves first and only then updates the screen: throws if storage is full. */
function commit(next) {
    localStorage.setItem(KEY, JSON.stringify(next));
    state = next;
    notify();
}

export function reload() {
    state = load();
    notify();
}

if (typeof window !== "undefined") {
    // Another tab saved something.
    window.addEventListener("storage", (e) => {
        if (e.key === KEY || e.key === null) reload();
    });
}

const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};
export const getState = () => state;
export const useStore = () => useSyncExternalStore(subscribe, getState);

export function saveInvoice(form) {
    const now = Date.now();
    const old = state.invoices.find((i) => i.id === form.id);
    const invoice = {
        ...normalizeInvoice(form),
        createdAt: old?.createdAt ?? now,
        updatedAt: now,
    };
    const invoices = old
        ? state.invoices.map((i) => (i === old ? invoice : i))
        : [...state.invoices, invoice];
    commit(remember({ ...state, invoices }, invoice));
    return invoice;
}

export function setInvoiceStatus(id, status) {
    commit({
        ...state,
        invoices: state.invoices.map((i) =>
            i.id === id ? { ...i, status, updatedAt: Date.now() } : i
        ),
    });
}

export function duplicateInvoice(id) {
    const source = state.invoices.find((i) => i.id === id);
    const date = todayJalali();
    return saveInvoice({
        ...source,
        id: newId(),
        items: source.items.map((item) => ({ ...item, id: newId() })),
        date,
        number: nextInvoiceNumber(state.invoices, date, state.settings.firstNumber),
        status: "pending",
    });
}

/** Removes an entry and returns a function that puts it back. */
function remove(collection, id) {
    const index = state[collection].findIndex((x) => x.id === id);
    const entry = state[collection][index];
    commit({ ...state, [collection]: state[collection].filter((x) => x.id !== id) });
    return () => {
        if (state[collection].some((x) => x.id === id)) return;
        const entries = [...state[collection]];
        entries.splice(index, 0, entry);
        commit({ ...state, [collection]: entries });
    };
}

export function deleteInvoice(id) {
    clearDraft(id);
    return remove("invoices", id);
}
export const deleteCustomer = (id) => remove("customers", id);
export const deleteProduct = (id) => remove("products", id);

function upsert(collection, entry) {
    const exists = state[collection].some((x) => x.id === entry.id);
    commit({
        ...state,
        [collection]: exists
            ? state[collection].map((x) => (x.id === entry.id ? entry : x))
            : [entry, ...state[collection]],
    });
}
export const saveCustomer = (customer) => upsert("customers", normalizeCustomer(customer));
export const saveProduct = (product) => upsert("products", normalizeProduct(product));

export const saveSettings = (settings) =>
    commit({ ...state, settings: normalizeSettings(settings) });

export const exportBackup = () =>
    JSON.stringify({ app: "memarica-invoice", ...state }, null, 2);

/**
 * Adds the contents of a backup file to what is already here. For an invoice
 * found in both, the most recently changed one wins, so nothing is lost.
 */
export function importBackup(fileText) {
    let raw;
    try {
        raw = JSON.parse(fileText);
    } catch {
        throw new Error("این فایل، پشتیبان معتبر نیست.");
    }
    if (raw?.app !== "memarica-invoice" || !Array.isArray(raw.invoices))
        throw new Error("این فایل، پشتیبان معتبر نیست.");

    const incoming = normalizeState(raw);
    const byId = new Map(state.invoices.map((i) => [i.id, i]));
    let added = 0;
    let updated = 0;
    for (const invoice of incoming.invoices) {
        const mine = byId.get(invoice.id);
        if (!mine) added++;
        else if (invoice.updatedAt > mine.updatedAt) updated++;
        else continue;
        byId.set(invoice.id, invoice);
    }
    const key = {
        customers: (c) => `${c.name}|${c.phone}`,
        products: (p) => `${p.productName}|${p.brand}|${p.unit}`,
    };
    const merge = (name) => {
        const mine = new Set(state[name].flatMap((x) => [x.id, key[name](x)]));
        return [
            ...state[name],
            ...incoming[name].filter((x) => !mine.has(x.id) && !mine.has(key[name](x))),
        ];
    };
    const isFresh =
        state.invoices.length === 0 &&
        JSON.stringify(state.settings) === JSON.stringify(DEFAULT_SETTINGS);
    commit({
        ...state,
        invoices: [...byId.values()].sort((a, b) => a.createdAt - b.createdAt),
        customers: merge("customers"),
        products: merge("products"),
        settings: isFresh ? incoming.settings : state.settings,
    });
    return { added, updated };
}

/* Unsaved work, so closing the app in the middle of an invoice loses nothing. */

export function readDraft(key) {
    try {
        const draft = JSON.parse(localStorage.getItem(DRAFT_PREFIX + key));
        return draft && Array.isArray(draft.items) ? draft : null;
    } catch {
        return null;
    }
}

export function writeDraft(key, invoice) {
    try {
        localStorage.setItem(DRAFT_PREFIX + key, JSON.stringify(invoice));
    } catch {
        // A draft is only a convenience; saving reports a full storage itself.
    }
}

export const clearDraft = (key) => localStorage.removeItem(DRAFT_PREFIX + key);
