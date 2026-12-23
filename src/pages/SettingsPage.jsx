import { faDownload, faMobileScreen, faRotateLeft, faTable } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRef, useState } from "react";
import { quietButton, solidButton } from "../components/admin";
import AdminShell from "../components/AdminShell";
import Input, { DecimalInput, TextArea } from "../components/Input";
import { formatCard, formatSheba, isValidCard, isValidSheba } from "../lib/bank";
import { cleanNumber, formatNumber, parseNumber } from "../lib/digits";
import { DEFAULT_SETTINGS, STATUSES } from "../lib/invoice";
import { install, isInstalled, isIos, useInstallOffer } from "../lib/install";
import { todayJalali } from "../lib/jalali";
import { downloadFile } from "../lib/pdf";
import { toCsv } from "../lib/reports";
import { exportBackup, getState, importBackup, saveSettings, useStore } from "../store";
import { clearToasts, showToast } from "../toast";

const Section = ({ title, text, children }) => (
    <section className="grid gap-5 lg:grid-cols-[16rem_1fr] lg:gap-12 py-8 first:pt-0 border-b border-sage last:border-0">
        <div>
            <h2 className="font-dana font-extrabold text-lg">{title}</h2>
            <p className="text-sm text-moss leading-relaxed mt-1.5">{text}</p>
        </div>
        <div className="flex flex-col gap-5 max-w-xl min-w-0">{children}</div>
    </section>
);

export default function SettingsPage() {
    const { settings } = useStore();
    const [form, setForm] = useState(settings);
    const [errors, setErrors] = useState({});
    const installOffer = useInstallOffer();
    const fileInput = useRef(null);
    const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));
    const changed = Object.keys(form).some((key) => form[key] !== settings[key]);
    const stamp = todayJalali().replaceAll("/", "-");

    function submit(e) {
        e.preventDefault();
        const problems = {};
        if (parseNumber(form.taxPercent) > 100) problems.taxPercent = "بیشتر از ۱۰۰ درصد نمی‌شود";
        if (form.cardNumber && !isValidCard(form.cardNumber))
            problems.cardNumber = "شماره کارت درست نیست. ۱۶ رقم آن را دوباره بررسی کنید.";
        if (form.sheba && !isValidSheba(form.sheba))
            problems.sheba = "شماره شبا درست نیست. ۲۴ رقم بعد از IR را دوباره بررسی کنید.";
        setErrors(problems);
        clearToasts();
        const [first] = Object.keys(problems);
        if (first) {
            const input = document.getElementById(first);
            input.focus({ preventScroll: true });
            input.scrollIntoView?.({ block: "center", behavior: "smooth" });
            return showToast(problems[first], { error: true });
        }
        try {
            saveSettings(form);
            showToast("تنظیمات ذخیره شد");
        } catch {
            showToast("ذخیره نشد. حافظهٔ مرورگر پر یا غیرفعال است.", { error: true });
        }
    }

    async function restore(e) {
        const [file] = e.target.files;
        // Lets the same file be chosen again.
        e.target.value = "";
        if (!file) return;
        try {
            const { added, updated } = importBackup(await file.text());
            setForm(getState().settings);
            showToast(`${formatNumber(added)} فاکتور اضافه و ${formatNumber(updated)} فاکتور به‌روز شد`);
        } catch (error) {
            const full = error.name === "QuotaExceededError";
            showToast(full ? "حافظهٔ مرورگر پر است." : error.message, { error: true });
        }
    }

    return (
        <AdminShell title="تنظیمات" figure={<p className="text-sm">اطلاعات چاپی، شماره‌گذاری و پشتیبان</p>}>
            {!isInstalled() && (installOffer || isIos()) && (
                <Section title="نصب روی گوشی" text="برنامه مثل بقیهٔ برنامه‌ها باز می‌شود و بدون اینترنت هم کار می‌کند.">
                    {installOffer ? (
                        <button type="button" className={solidButton + " w-full lg:w-fit"} onClick={install}>
                            <FontAwesomeIcon icon={faMobileScreen} />
                            نصب برنامه
                        </button>
                    ) : (
                        <p className="text-sm leading-loose">
                            در Safari دکمهٔ Share و بعد Add to Home Screen را بزنید. اگر نصب نکنید، آیفون ممکن است
                            اطلاعات سایتی را که چند روز باز نشده پاک کند. اگر از قبل فاکتور دارید، اول پشتیبان بگیرید
                            و بعد از نصب، آن را بازیابی کنید.
                        </p>
                    )}
                </Section>
            )}
            <form onSubmit={submit} noValidate>
                <Section title="اطلاعات فروشگاه" text="هر کدام را پر کنید، پایین صفحهٔ PDF چاپ می‌شود.">
                    <div className="flex gap-4">
                        <Input className="flex-1 min-w-0" id="phone" type="tel" ltr label="تلفن" value={form.phone} onChange={set("phone")} />
                        <Input className="flex-1 min-w-0" id="website" latin label="سایت یا اینستاگرام" value={form.website} onChange={set("website")} />
                    </div>
                    <Input id="address" label="آدرس" value={form.address} onChange={set("address")} />
                </Section>

                <Section title="شماره و مالیات" text="شمارهٔ فاکتورها هر ماه از این عدد شروع می‌شود. مالیات در هر فاکتور قابل تغییر است.">
                    <div className="flex gap-4">
                        <Input
                            className="flex-1 min-w-0"
                            id="firstNumber"
                            type="tel"
                            ltr
                            label="اولین شماره هر ماه"
                            value={form.firstNumber}
                            onChange={(e) =>
                                setForm((f) => ({ ...f, firstNumber: cleanNumber(e.target.value, { decimals: false }) }))
                            }
                        />
                        <DecimalInput
                            className="flex-1 min-w-0"
                            id="taxPercent"
                            label="مالیات (درصد)"
                            placeholder="0"
                            value={form.taxPercent}
                            error={errors.taxPercent}
                            onChange={(taxPercent) => setForm((f) => ({ ...f, taxPercent }))}
                        />
                    </div>
                </Section>

                <Section
                    title="اطلاعات پرداخت"
                    text="هر کدام را پر کنید، زیر مجموع کل در PDF چاپ می‌شود تا مشتری بتواند پرداخت کند."
                >
                    <div className="flex gap-4">
                        <Input className="flex-1 min-w-0" id="accountOwner" label="به نام" value={form.accountOwner} onChange={set("accountOwner")} />
                        <Input className="flex-1 min-w-0" id="bankName" label="بانک" value={form.bankName} onChange={set("bankName")} />
                    </div>
                    <Input
                        id="cardNumber"
                        inputMode="numeric"
                        autoComplete="off"
                        ltr
                        label="شماره کارت"
                        value={form.cardNumber}
                        error={errors.cardNumber}
                        onChange={set("cardNumber")}
                        onBlur={() => setForm((f) => ({ ...f, cardNumber: formatCard(f.cardNumber) }))}
                    />
                    <Input id="accountNumber" autoComplete="off" ltr label="شماره حساب" value={form.accountNumber} onChange={set("accountNumber")} />
                    <Input
                        id="sheba"
                        inputMode="numeric"
                        autoComplete="off"
                        ltr
                        label="شماره شبا"
                        placeholder="IR"
                        value={form.sheba}
                        error={errors.sheba}
                        onChange={set("sheba")}
                        onBlur={() => setForm((f) => ({ ...f, sheba: formatSheba(f.sheba) }))}
                    />
                </Section>

                <Section title="متن فاکتور" text="متن تشکر زیر مجموع کل و شرایط فروش در ستون کناری PDF چاپ می‌شود. هر خط یک مورد است.">
                    <TextArea id="thanks" rows={2} label="متن زیر مجموع کل" value={form.thanks} onChange={set("thanks")} />
                    <TextArea id="terms" rows={6} label="شرایط فروش" value={form.terms} onChange={set("terms")} />
                    {form.terms !== DEFAULT_SETTINGS.terms && (
                        <button
                            type="button"
                            className="text-moss text-sm font-bold underline underline-offset-4 w-fit"
                            onClick={() => setForm((f) => ({ ...f, terms: DEFAULT_SETTINGS.terms }))}
                        >
                            بازگشت به متن پیش‌فرض
                        </button>
                    )}
                    <label className="flex items-center gap-2 text-sm">
                        <input
                            type="checkbox"
                            className="accent-primary w-4 h-4"
                            checked={form.amountInWords}
                            onChange={(e) => setForm((f) => ({ ...f, amountInWords: e.target.checked }))}
                        />
                        چاپ مبلغ به حروف
                    </label>
                </Section>

                {/* Stays in reach while there is something to save. */}
                <div className={changed ? "sticky bottom-20 lg:bottom-6 z-10 flex justify-end py-4" : "flex justify-end py-4"}>
                    <button type="submit" disabled={!changed} className={solidButton + " w-full lg:w-auto"}>
                        ذخیره تنظیمات
                    </button>
                </div>
            </form>

            <Section
                title="پشتیبان‌گیری"
                text="اطلاعات فقط روی همین دستگاه است. مرتب پشتیبان بگیرید و جای دیگری نگه دارید. بازیابی، فاکتورهای فعلی را پاک نمی‌کند."
            >
                <div className="flex flex-col lg:flex-row lg:flex-wrap gap-3">
                    <button
                        type="button"
                        className={quietButton}
                        onClick={() =>
                            downloadFile(new Blob([exportBackup()], { type: "application/json" }), `memarica-backup-${stamp}.json`)
                        }
                    >
                        <FontAwesomeIcon icon={faDownload} />
                        دریافت پشتیبان
                    </button>
                    <button type="button" className={quietButton} onClick={() => fileInput.current.click()}>
                        <FontAwesomeIcon icon={faRotateLeft} />
                        بازیابی از فایل
                    </button>
                    <button
                        type="button"
                        className={quietButton}
                        onClick={() =>
                            downloadFile(
                                new Blob([toCsv(getState().invoices, STATUSES)], { type: "text/csv" }),
                                `memarica-invoices-${stamp}.csv`
                            )
                        }
                    >
                        <FontAwesomeIcon icon={faTable} />
                        خروجی اکسل (CSV)
                    </button>
                    <input ref={fileInput} type="file" accept=".json,application/json" aria-label="فایل پشتیبان" className="hidden" onChange={restore} />
                </div>
            </Section>
        </AdminShell>
    );
}
