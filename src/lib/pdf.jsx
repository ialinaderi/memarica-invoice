import { customerTitle } from "./invoice";

const loadLibrary = () => Promise.all([import("@react-pdf/renderer"), import("../document")]);

/** Starts loading what a PDF needs, so that making one feels immediate. */
export const warmUp = () => void loadLibrary().catch(() => {});

/** Builds the PDF. The heavy PDF library is only downloaded when first needed. */
export async function createPdf(invoice, settings) {
    const [{ pdf }, { default: InvoiceDocument }] = await loadLibrary();
    const blob = await pdf(
        <InvoiceDocument invoice={invoice} settings={settings} />
    ).toBlob();
    const name = `پیش فاکتور معماریکا - ${customerTitle(invoice)}`.replace(/[\\/:*?"<>|]/g, "-");
    return new File([blob], `${name}.pdf`, { type: "application/pdf" });
}

export function downloadFile(file, name = file.name) {
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    // Give the browser time to start reading the file.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export const canShare = () =>
    Boolean(navigator.canShare?.({ files: [new File([""], "a.pdf", { type: "application/pdf" })] }));

/** Android has no built-in viewer, and an installed iPhone app cannot open tabs. */
export const canPreview = () => navigator.pdfViewerEnabled !== false && !navigator.standalone;

/**
 * Opens the phone's share sheet (WhatsApp, Telegram, ...). Returns false when
 * the browser wants a new tap first, because making the file took too long.
 */
export async function shareFile(file) {
    try {
        await navigator.share({ files: [file] });
    } catch (error) {
        if (error.name === "NotAllowedError") return false;
        // Closing the share sheet is not a failure.
        if (error.name !== "AbortError") throw error;
    }
    return true;
}
