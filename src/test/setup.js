import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { reload } from "../store";
import { clearToasts } from "../toast";

afterEach(() => {
    cleanup();
    localStorage.clear();
    reload();
    clearToasts();
});

// jsdom has the <dialog> element but not its methods.
HTMLDialogElement.prototype.showModal ??= function () {
    this.open = true;
};
HTMLDialogElement.prototype.close ??= function () {
    this.open = false;
};
