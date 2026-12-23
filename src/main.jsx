import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { registerSW } from "virtual:pwa-register";
import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary";
import "./lib/install";
import "./index.css";

createRoot(document.getElementById("root")).render(
    <ErrorBoundary>
        <BrowserRouter>
            <App />
        </BrowserRouter>
    </ErrorBoundary>
);

registerSW({ immediate: true });
// Left behind by versions before 1.0.
globalThis.caches?.delete("cache-v1").catch(() => {});
// Ask the browser not to clear the invoices when the device runs low on space.
navigator.storage?.persist?.().catch(() => {});
