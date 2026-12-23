import { useSyncExternalStore } from "react";

// Android offers installation through an event that comes once, early on.
let offer = null;
const listeners = new Set();
const set = (value) => {
    offer = value;
    listeners.forEach((listener) => listener());
};

if (typeof window !== "undefined") {
    window.addEventListener("beforeinstallprompt", (e) => {
        e.preventDefault();
        set(e);
    });
    window.addEventListener("appinstalled", () => set(null));
}

export const useInstallOffer = () =>
    useSyncExternalStore(
        (listener) => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        () => offer
    );

export async function install() {
    const event = offer;
    // The browser accepts each offer only once.
    set(null);
    await event.prompt();
}

export const isInstalled = () =>
    navigator.standalone === true ||
    Boolean(window.matchMedia?.("(display-mode: standalone)").matches);

export const isIos = () =>
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    // iPads present themselves as Macs.
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
