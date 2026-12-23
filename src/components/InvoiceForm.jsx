import { faAngleDown, faEye, faPlus, faShareNodes } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import AnimateHeight from "react-animate-height";
import { formatToman, numberToWords, toEnglishDigits, toPersianDigits } from "../lib/digits";
import {
    blankInvoice,
    computeTotals,
    GENDERS,
    newItem,
    nextInvoiceNumber,
    STATUSES,
    validateInvoice,
} from "../lib/invoice";
import { todayJalali } from "../lib/jalali";
import { canPreview, canShare, createPdf, downloadFile, shareFile, warmUp } from "../lib/pdf";
import { clearDraft, getState, readDraft, saveInvoice, useStore, writeDraft } from "../store";
import { showToast, trySave } from "../toast";
import Input, { DecimalInput, MoneyInput, Select, TextArea } from "./Input";
import { quietButton, solidButton } from "./admin";
import AdminShell from "./AdminShell";
import DatePicker from "./DatePicker";
import ProductCard from "./ProductCard";

const hasMoreInfo = (f) =>
    Boolean(
        f.phone || f.address || f.discount || f.taxPercent || f.shipping || f.notes || f.status !== "pending",
    );

const SummaryLine = ({ label, value }) => (
    <div className="flex justify-between">
        <span>{label}</span>
        <span>{value}</span>
    </div>
);

/** Creates a new invoice, or edits the given one. */
export default function InvoiceForm({ invoice, onNew }) {
    const { invoices, customers, products, settings } = useStore();
    const draftKey = invoice?.id ?? "new";

    const [initial] = useState(() => {
        const base = invoice ?? blankInvoice(getState().invoices, getState().settings);
        const draft = readDraft(draftKey);
        return { base, draft, form: draft ? { ...base, ...draft } : base };
    });
    const [form, setForm] = useState(initial.form);
    const [dirty, setDirty] = useState(Boolean(initial.draft));
    const [restored, setRestored] = useState(Boolean(initial.draft));
    const [showErrors, setShowErrors] = useState(false);
    const [showMore, setShowMore] = useState(() => hasMoreInfo(initial.form));
    const [file, setFile] = useState(null);
    const [building, setBuilding] = useState(false);
    const [pickingDate, setPickingDate] = useState(false);
    const formRef = useRef(null);
    // Identifies the latest edit, so a PDF of older data is never offered.
    const revision = useRef(0);

    const today = todayJalali();
    const touch = Boolean(window.matchMedia?.("(pointer: coarse)").matches);
    const totals = computeTotals(form);
    const errors = showErrors ? validateInvoice(form, invoices) : {};
    const saved = invoices.find((i) => i.id === form.id);

    useEffect(() => {
        if (dirty) writeDraft(draftKey, form);
    }, [dirty, draftKey, form]);

    useEffect(warmUp, []);

    function update(changes) {
        revision.current++;
        setForm((f) => ({ ...f, ...(typeof changes === "function" ? changes(f) : changes) }));
        setDirty(true);
        setFile(null);
    }
    const field = (name) => (e) => update({ [name]: e.target.value });

    const updateItem = (id, changes) =>
        update((f) => ({ items: f.items.map((i) => (i.id === id ? { ...i, ...changes } : i)) }));

    function addItem() {
        // Rendered at once: phones only open the keyboard during the tap itself.
        flushSync(() => update((f) => ({ items: [...f.items, newItem()] })));
        const cards = formRef.current.querySelectorAll("[data-testid=product-card]");
        const card = cards[cards.length - 1];
        card.querySelector("input").focus({ preventScroll: true });
        card.scrollIntoView?.({ block: "center", behavior: "smooth" });
    }

    /** The keyboard's "next" key walks through the fields instead of submitting. */
    function goToNextField(e) {
        if (e.key !== "Enter" || e.target.tagName !== "INPUT" || e.nativeEvent.isComposing) return;
        e.preventDefault();
        const fields = [...formRef.current.querySelectorAll("input, select, textarea")].filter(
            (field) => field.offsetParent !== null,
        );
        const next = fields[fields.indexOf(e.target) + 1];
        if (next) next.focus();
        else e.target.blur();
    }

    const removeItem = (id) => update((f) => ({ items: f.items.filter((i) => i.id !== id) }));

    const moveItem = (index, step) =>
        update((f) => {
            const items = [...f.items];
            [items[index], items[index + step]] = [items[index + step], items[index]];
            return { items };
        });

    function changeName(name) {
        const known = customers.find((c) => c.name === name);
        if (known && !form.phone && !form.address) {
            const { gender, phone, address } = known;
            update({ name, gender, phone, address });
            if (phone || address) setShowMore(true);
        } else update({ name });
    }

    function save() {
        const problems = validateInvoice(form, getState().invoices);
        if (Object.keys(problems).length) {
            setShowErrors(true);
            if (problems.discount || problems.taxPercent) setShowMore(true);
            showToast(problems.items ?? "لطفاً موارد مشخص‌شده را کامل کنید", { error: true });
            // Wait for the messages to be on screen.
            setTimeout(() => {
                const first = formRef.current?.querySelector("[aria-invalid]");
                first?.focus({ preventScroll: true });
                first?.scrollIntoView({ block: "center", behavior: "smooth" });
            }, 50);
            return null;
        }
        const result = trySave(() => saveInvoice(form));
        if (!result) return null;
        clearDraft(draftKey);
        setForm(result);
        setDirty(false);
        setRestored(false);
        setShowErrors(false);
        return result;
    }

    async function buildPdf() {
        const result = save();
        if (!result) return;
        const current = revision.current;
        setBuilding(true);
        try {
            const pdf = await createPdf(result, settings);
            if (current === revision.current) setFile(pdf);
        } catch (error) {
            console.error(error);
            showToast("ساخت PDF انجام نشد. فاکتور ذخیره شده است؛ دوباره تلاش کنید.", { error: true });
        } finally {
            setBuilding(false);
        }
    }

    function discardDraft() {
        const old = form;
        clearDraft(draftKey);
        if (invoice) {
            revision.current++;
            setForm(initial.base);
            setDirty(false);
            setRestored(false);
            setFile(null);
        } else onNew();
        showToast("تغییرات ذخیره‌نشده کنار گذاشته شد", {
            action: {
                label: "بازگردانی",
                run: () => {
                    writeDraft(draftKey, old);
                    if (!invoice) return onNew();
                    revision.current++;
                    setForm(old);
                    setDirty(true);
                    setRestored(true);
                    setFile(null);
                },
            },
        });
    }

    const breakdown = totals.total > 0 && (
        <div className="flex flex-col gap-2 text-sm text-moss">
            <SummaryLine label="جمع محصولات" value={formatToman(totals.subtotal)} />
            {totals.discount > 0 && <SummaryLine label="تخفیف" value={`${formatToman(totals.discount)} −`} />}
            {totals.tax > 0 && <SummaryLine label="مالیات" value={formatToman(totals.tax)} />}
            {totals.shipping > 0 && <SummaryLine label="هزینه حمل" value={formatToman(totals.shipping)} />}
            <p className="border-t border-primary/40 pt-2 text-ink leading-relaxed">
                {numberToWords(totals.total)} تومان
            </p>
        </div>
    );
    const wideButton = solidButton + " !px-5 whitespace-nowrap lg:flex-1";
    const iconButton = quietButton + " !px-0 w-11 shrink-0 lg:bg-white";
    const textButton = "font-bold underline underline-offset-4 relative after:absolute after:-inset-3";

    return (
        <AdminShell
            title={invoice ? "ویرایش فاکتور" : "صدور پیش‌فاکتور"}
            figure={
                <p className="text-sm flex flex-wrap gap-x-4 gap-y-2">
                    {restored ? (
                        <>
                            پیش‌نویس قبلی شما بازیابی شد
                            <button type="button" className={textButton} onClick={discardDraft}>
                                {invoice ? "لغو تغییرات" : "شروع از نو"}
                            </button>
                        </>
                    ) : saved ? (
                        <>
                            <span>
                                شماره <bdi dir="ltr">{toPersianDigits(saved.number)}</bdi>{" "}
                                {dirty ? "تغییر ذخیره‌نشده دارد" : "ذخیره شده است"}
                            </span>
                            {!dirty && (
                                <button type="button" className={textButton} onClick={onNew}>
                                    فاکتور جدید
                                </button>
                            )}
                        </>
                    ) : (
                        "مشتری و محصولات را وارد کنید و PDF بگیرید"
                    )}
                </p>
            }
        >
            <form
                ref={formRef}
                className="pb-32 lg:pb-0 lg:grid lg:grid-cols-[1fr_19rem] lg:gap-10 lg:items-start"
                noValidate
                onKeyDown={goToNextField}
                onSubmit={(e) => {
                    e.preventDefault();
                    if (!building && !file) buildPdf();
                }}
            >
                <div className="min-w-0">
                    <div className="flex gap-4 mb-5">
                        <div className="flex-1 min-w-0">
                            <Input
                                value={form.number}
                                autoComplete="off"
                                id="invoice_number"
                                label="شماره صورتحساب"
                                placeholder="1-2-3"
                                ltr
                                onChange={(e) => update({ number: toEnglishDigits(e.target.value) })}
                                error={errors.number}
                            />
                            {errors.number && (
                                <button
                                    type="button"
                                    className="text-primary text-xs font-bold mt-2"
                                    onClick={() =>
                                        update({
                                            number: nextInvoiceNumber(
                                                invoices,
                                                form.date,
                                                settings.firstNumber,
                                            ),
                                        })
                                    }
                                >
                                    استفاده از شماره بعدی
                                </button>
                            )}
                        </div>
                        <Input
                            value={form.date}
                            autoComplete="off"
                            // Number pads have no slash, so on touch screens a calendar opens.
                            readOnly={touch}
                            onClick={touch ? () => setPickingDate(true) : undefined}
                            id="date"
                            className="flex-1 min-w-0"
                            label="تاریخ"
                            placeholder={today}
                            ltr
                            onChange={(e) => update({ date: toEnglishDigits(e.target.value) })}
                            error={errors.date}
                        />
                    </div>
                    <div className="flex gap-4">
                        <Input
                            id="name"
                            className="flex-[3] min-w-0"
                            value={form.name}
                            label="نام و نام خانوادگی مشتری"
                            placeholder="علی نادری"
                            list="customer-names"
                            autoComplete="off"
                            onChange={(e) => changeName(e.target.value)}
                            error={errors.name}
                        />
                        <Select
                            id="gender"
                            className="flex-[2] min-w-0"
                            label="جنسیت"
                            value={form.gender}
                            onChange={field("gender")}
                            options={GENDERS.map((g) => [g, g])}
                        />
                    </div>
                    <datalist id="customer-names">
                        {[...new Set(customers.map((c) => c.name))].map((name) => (
                            <option key={name} value={name} />
                        ))}
                    </datalist>
                    <datalist id="product-names">
                        {[...new Set(products.map((p) => p.productName))].map((name) => (
                            <option key={name} value={name} />
                        ))}
                    </datalist>

                    <section className="mt-10">
                        <h2 className="font-dana font-extrabold text-lg mb-3">محصولات</h2>
                        <div className="flex flex-col gap-3">
                            {form.items.map((item, index) => (
                                <ProductCard
                                    key={item.id}
                                    item={item}
                                    index={index}
                                    count={form.items.length}
                                    catalog={products}
                                    errors={errors}
                                    onChange={(changes) => updateItem(item.id, changes)}
                                    onRemove={() => removeItem(item.id)}
                                    onMove={(step) => moveItem(index, step)}
                                />
                            ))}
                        </div>
                        <button type="button" className={quietButton + " w-full mt-3"} onClick={addItem}>
                            <FontAwesomeIcon icon={faPlus} />
                            افزودن محصول
                        </button>
                    </section>

                    <button
                        type="button"
                        aria-expanded={showMore}
                        aria-controls="more-info"
                        className="w-full flex items-center justify-between gap-3 mt-10 py-2 text-right font-dana font-extrabold text-lg border-b-2 border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                        onClick={() => setShowMore(!showMore)}
                    >
                        تخفیف، مالیات، حمل و اطلاعات بیشتر
                        <FontAwesomeIcon
                            icon={faAngleDown}
                            className={
                                "text-base text-primary transition-transform duration-300 " +
                                (showMore ? "rotate-180" : "")
                            }
                        />
                    </button>
                    <AnimateHeight id="more-info" height={showMore ? "auto" : 0}>
                        <div className="flex flex-col gap-5 pt-5 px-0.5 pb-1">
                            <div className="flex gap-4">
                                {form.discountType === "percent" ? (
                                    <DecimalInput
                                        className="flex-[3] min-w-0"
                                        id="discount"
                                        label="تخفیف (درصد)"
                                        placeholder="10"
                                        value={form.discount}
                                        onChange={(discount) => update({ discount })}
                                        error={errors.discount}
                                    />
                                ) : (
                                    <MoneyInput
                                        className="flex-[3] min-w-0"
                                        id="discount"
                                        label="تخفیف (تومان)"
                                        placeholder="500,000"
                                        value={form.discount}
                                        onChange={(discount) => update({ discount })}
                                        error={errors.discount}
                                    />
                                )}
                                <Select
                                    className="flex-[2] min-w-0"
                                    id="discount_type"
                                    label="نوع تخفیف"
                                    value={form.discountType}
                                    onChange={(e) => update({ discountType: e.target.value, discount: "" })}
                                    options={[
                                        ["amount", "مبلغ"],
                                        ["percent", "درصد"],
                                    ]}
                                />
                            </div>
                            <div className="flex gap-4">
                                <MoneyInput
                                    className="flex-[3] min-w-0"
                                    id="shipping"
                                    label="هزینه حمل (تومان)"
                                    placeholder="1,000,000"
                                    value={form.shipping}
                                    onChange={(shipping) => update({ shipping })}
                                />
                                <DecimalInput
                                    className="flex-[2] min-w-0"
                                    id="tax"
                                    label="مالیات (درصد)"
                                    placeholder="10"
                                    value={form.taxPercent}
                                    onChange={(taxPercent) => update({ taxPercent })}
                                    error={errors.taxPercent}
                                />
                            </div>
                            <div className="flex gap-4">
                                <Input
                                    className="flex-[3] min-w-0"
                                    id="phone"
                                    type="tel"
                                    ltr
                                    label="تلفن مشتری"
                                    placeholder="09120000000"
                                    value={form.phone}
                                    onChange={(e) => update({ phone: toEnglishDigits(e.target.value) })}
                                />
                                <Select
                                    className="flex-[2] min-w-0"
                                    id="status"
                                    label="وضعیت"
                                    value={form.status}
                                    onChange={field("status")}
                                    options={Object.entries(STATUSES)}
                                />
                            </div>
                            <TextArea
                                id="address"
                                rows={2}
                                label="آدرس مشتری"
                                value={form.address}
                                onChange={field("address")}
                            />
                            <TextArea
                                id="notes"
                                label="توضیحات (زیر جمع کل چاپ می‌شود)"
                                value={form.notes}
                                onChange={field("notes")}
                            />
                            <div className="lg:hidden">{breakdown}</div>
                        </div>
                    </AnimateHeight>
                </div>

                {/* Above the tabs on phones; a summary beside the form on desktop. */}
                <div className="fixed inset-x-0 bottom-0 z-10 bg-white border-t-2 border-primary px-5 pt-3 pb-[calc(4.6rem+env(safe-area-inset-bottom))] lg:sticky lg:top-8 lg:bg-sage lg:border-0 lg:rounded-2xl lg:p-6">
                    <div className="hidden lg:block">{breakdown}</div>
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 lg:flex-col lg:items-stretch lg:gap-5">
                        <p className="order-last lg:order-first mr-auto text-left lg:mr-0 lg:text-right lg:mt-4">
                            <span className="block text-xs text-moss">مجموع کل</span>
                            <span
                                data-testid="total"
                                className="font-dana font-extrabold text-lg lg:text-2xl whitespace-nowrap"
                            >
                                {formatToman(totals.total)}
                            </span>
                        </p>
                        <div className="flex items-center gap-2 lg:flex-wrap">
                            {file ? (
                                <>
                                    <button
                                        type="button"
                                        className={wideButton}
                                        onClick={() => downloadFile(file)}
                                    >
                                        دانلود
                                    </button>
                                    {canShare() && (
                                        <button
                                            type="button"
                                            aria-label="اشتراک‌گذاری"
                                            title="اشتراک‌گذاری"
                                            className={iconButton}
                                            onClick={() =>
                                                shareFile(file).catch(() =>
                                                    showToast(
                                                        "اشتراک‌گذاری انجام نشد. فایل را دانلود کنید.",
                                                        {
                                                            error: true,
                                                        },
                                                    ),
                                                )
                                            }
                                        >
                                            <FontAwesomeIcon icon={faShareNodes} />
                                        </button>
                                    )}
                                    {canPreview() && (
                                        <button
                                            type="button"
                                            aria-label="پیش‌نمایش"
                                            title="پیش‌نمایش"
                                            className={iconButton}
                                            onClick={() => {
                                                const url = URL.createObjectURL(file);
                                                window.open(url, "_blank");
                                                setTimeout(() => URL.revokeObjectURL(url), 60_000);
                                            }}
                                        >
                                            <FontAwesomeIcon icon={faEye} />
                                        </button>
                                    )}
                                </>
                            ) : (
                                <>
                                    <button type="submit" disabled={building} className={wideButton}>
                                        {building ? "درحال ساخت..." : "ساخت PDF"}
                                    </button>
                                    {!building && (dirty || !saved) && (
                                        <button
                                            type="button"
                                            className={quietButton + " !px-4 lg:bg-white"}
                                            onClick={() => save() && showToast("فاکتور ذخیره شد")}
                                        >
                                            ذخیره
                                        </button>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </form>
            {pickingDate && (
                <DatePicker
                    value={form.date}
                    onClose={() => setPickingDate(false)}
                    onSelect={(date) => {
                        update({ date });
                        setPickingDate(false);
                    }}
                />
            )}
        </AdminShell>
    );
}
