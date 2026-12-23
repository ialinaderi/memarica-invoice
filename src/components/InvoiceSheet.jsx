import { faCopy, faDownload, faPen, faShareNodes, faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { formatNumber, formatToman, parseNumber, toPersianDigits } from "../lib/digits";
import { computeTotals, customerTitle, itemTotal, STATUSES } from "../lib/invoice";
import { canShare, createPdf, downloadFile, shareFile, warmUp } from "../lib/pdf";
import { deleteInvoice, duplicateInvoice, setInvoiceStatus, useStore } from "../store";
import { showToast, trySave } from "../toast";
import { quietButton, solidButton, StatusIcon, statusLook } from "./admin";
import Sheet from "./Sheet";

const Line = ({ label, value }) => (
    <div className="flex justify-between text-sm text-moss">
        <span>{label}</span>
        <span>{value}</span>
    </div>
);

/** Everything about one saved invoice, and what can be done with it. */
export default function InvoiceSheet({ invoice, onClose }) {
    const { settings } = useStore();
    const navigate = useNavigate();
    const [building, setBuilding] = useState(false);
    // Kept with the invoice it was made from, so an outdated one is not shared.
    const [built, setBuilt] = useState(null);
    const file = built?.invoice === invoice ? built.file : null;
    const totals = computeTotals(invoice);

    useEffect(warmUp, []);

    async function withPdf(action) {
        setBuilding(true);
        try {
            const pdf = file ?? (await createPdf(invoice, settings));
            setBuilt({ invoice, file: pdf });
            await action(pdf);
        } catch (error) {
            console.error(error);
            showToast("آماده کردن PDF انجام نشد. دوباره تلاش کنید.", { error: true });
        } finally {
            setBuilding(false);
        }
    }

    const download = () => withPdf((pdf) => downloadFile(pdf));
    const share = () =>
        withPdf(async (pdf) => {
            if (!(await shareFile(pdf))) showToast("فایل آماده شد. یک بار دیگر «ارسال PDF» را بزنید.");
        });

    function remove() {
        const undo = trySave(() => deleteInvoice(invoice.id));
        if (!undo) return;
        onClose();
        showToast(`فاکتور ${toPersianDigits(invoice.number)} حذف شد`, {
            action: { label: "بازگردانی", run: () => trySave(undo) },
        });
    }

    function duplicate() {
        const copy = trySave(() => duplicateInvoice(invoice.id));
        if (!copy) return;
        showToast(`کپی با شماره ${toPersianDigits(copy.number)} ساخته شد`);
        navigate(`/invoices/${copy.id}`, { replace: true });
    }

    return (
        <Sheet
            title={customerTitle(invoice) || "بدون نام"}
            subtitle={
                <>
                    شماره <bdi dir="ltr">{toPersianDigits(invoice.number)}</bdi>، تاریخ{" "}
                    <bdi dir="ltr">{toPersianDigits(invoice.date)}</bdi>
                </>
            }
            onClose={onClose}
            footer={
                <div className="flex gap-3">
                    {canShare() && (
                        <button type="button" className={solidButton + " flex-1"} disabled={building} onClick={share}>
                            <FontAwesomeIcon icon={faShareNodes} />
                            {building ? "درحال ساخت..." : "ارسال PDF"}
                        </button>
                    )}
                    <button
                        type="button"
                        className={(canShare() ? quietButton : solidButton) + " flex-1"}
                        disabled={building}
                        onClick={download}
                    >
                        <FontAwesomeIcon icon={faDownload} />
                        {building && !canShare() ? "درحال ساخت..." : "دانلود PDF"}
                    </button>
                </div>
            }
        >
            <div className="px-5 lg:px-7 py-6 flex flex-col gap-7">
                <fieldset>
                    <legend className="text-sm font-bold mb-3">وضعیت</legend>
                    <div className="grid grid-cols-2 gap-2">
                        {Object.entries(STATUSES).map(([value, label]) => (
                            <label
                                key={value}
                                className={
                                    "flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 outline-primary " +
                                    (invoice.status === value ? `font-bold ${statusLook(value)}` : "bg-mist text-moss")
                                }
                            >
                                <input
                                    type="radio"
                                    name="status"
                                    className="sr-only"
                                    checked={invoice.status === value}
                                    onChange={() => trySave(() => setInvoiceStatus(invoice.id, value))}
                                />
                                <StatusIcon status={value} />
                                {label}
                            </label>
                        ))}
                    </div>
                </fieldset>

                {(invoice.phone || invoice.address || invoice.notes) && (
                    <div className="text-sm leading-loose">
                        {invoice.phone && (
                            <a dir="ltr" className="inline-block py-2 font-bold text-moss underline underline-offset-4" href={`tel:${invoice.phone}`}>
                                {toPersianDigits(invoice.phone)}
                            </a>
                        )}
                        {invoice.address && <p>{invoice.address}</p>}
                        {invoice.notes && <p className="whitespace-pre-line text-moss">{invoice.notes}</p>}
                    </div>
                )}

                <section>
                    <h3 className="text-sm font-bold mb-1">محصولات</h3>
                    <ul>
                        {invoice.items.map((item) => (
                            <li key={item.id} className="flex justify-between gap-4 py-3 border-b border-sage">
                                <div className="min-w-0">
                                    <p className="break-words">
                                        {item.productName}
                                        {item.brand && <span className="text-moss"> {item.brand}</span>}
                                    </p>
                                    <p className="text-xs text-moss mt-1.5">
                                        {formatNumber(parseNumber(item.quantity))} {item.unit} × {formatToman(parseNumber(item.price))}
                                    </p>
                                </div>
                                <span className="shrink-0 font-dana font-semibold">{formatNumber(itemTotal(item))}</span>
                            </li>
                        ))}
                    </ul>
                    {totals.total !== totals.subtotal || totals.discount > 0 ? (
                        <div className="flex flex-col gap-2 pt-4">
                            <Line label="جمع محصولات" value={formatNumber(totals.subtotal)} />
                            {totals.discount > 0 && <Line label="تخفیف" value={formatNumber(totals.discount)} />}
                            {totals.tax > 0 && <Line label="مالیات" value={formatNumber(totals.tax)} />}
                            {totals.shipping > 0 && <Line label="هزینه حمل" value={formatNumber(totals.shipping)} />}
                        </div>
                    ) : null}
                    {/* The total bar of the printed invoice, running off the left edge. */}
                    <p className="mt-6 -ml-5 lg:-ml-7 rounded-r-full bg-primary text-white flex justify-between items-center px-6 py-4 font-dana font-extrabold">
                        <span>مجموع کل</span>
                        <span className="text-lg">{formatToman(totals.total)}</span>
                    </p>
                </section>

                    <div className="grid grid-cols-3 gap-3">
                        <Link to={`/invoices/${invoice.id}`} className={quietButton}>
                            <FontAwesomeIcon icon={faPen} />
                            ویرایش
                        </Link>
                        <button type="button" className={quietButton} onClick={duplicate}>
                            <FontAwesomeIcon icon={faCopy} />
                            کپی
                        </button>
                        <button type="button" className={quietButton} onClick={remove}>
                            <FontAwesomeIcon icon={faTrash} />
                            حذف
                        </button>
                    </div>
            </div>
        </Sheet>
    );
}
