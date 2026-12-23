import { useSyncExternalStore } from "react";

let toasts = [];
let nextId = 1;
const listeners = new Set();

function set(next) {
    toasts = next;
    listeners.forEach((listener) => listener());
}

export const dismissToast = (id) => set(toasts.filter((t) => t.id !== id));

export const clearToasts = () => set([]);

/** Shows a short message; `action` is an optional { label, run } button. */
export function showToast(message, { action, error = false } = {}) {
    const id = nextId++;
    set([...toasts, { id, message, action, error }].slice(-3));
    setTimeout(() => dismissToast(id), action || error ? 7000 : 3500);
}

/**
 * Runs something that saves data. Returns its result, or undefined after
 * telling the user that it failed (in practice: the storage is full).
 */
export function trySave(run) {
    try {
        return run();
    } catch (error) {
        console.error(error);
        showToast("ذخیره نشد. حافظهٔ مرورگر پر یا غیرفعال است.", { error: true });
        return undefined;
    }
}

const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};
export const useToasts = () => useSyncExternalStore(subscribe, () => toasts);
