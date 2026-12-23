import { customerTitle } from "./invoice";

/** Builds the PDF. The heavy PDF library is only downloaded when first needed. */
export async function createPdf(invoice, settings) {
    const [{ pdf }, { default: InvoiceDocument }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("../document"),
    ]);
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

export const canShare = (file) => Boolean(navigator.canShare?.({ files: [file] }));

/** Opens the phone's share sheet (WhatsApp, Telegram, ...). */
export async function shareFile(file) {
    try {
        await navigator.share({ files: [file], title: file.name });
    } catch (error) {
        // Closing the share sheet is not a failure.
        if (error.name !== "AbortError") throw error;
    }
}
