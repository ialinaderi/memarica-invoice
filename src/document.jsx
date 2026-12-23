import { Document, Font, Page, StyleSheet, View } from "@react-pdf/renderer";
import { toPersianDigits } from "./lib/digits";
import { paymentLines } from "./lib/bank";
import { computeTotals } from "./lib/invoice";
import { countLines, EXTRA_LINE_HEIGHT, paginate, PAYMENT_LINE_HEIGHT, sidebarHeight } from "./lib/pagination";
import Footer from "./templates/modern/footer";
import Header from "./templates/modern/header";
import Main from "./templates/modern/main";
import Sidebar from "./templates/modern/sidebar";

const dana = (name, fontWeight) => ({
    src: `/fonts/dana-fanum/Dana-FaNum-${name}.ttf`,
    fontWeight,
});

Font.register({
    family: "Dana",
    fonts: [
        dana("Thin", 100),
        dana("ExtraLight", 200),
        dana("Light", 300),
        dana("Regular", 400),
        dana("Medium", 500),
        dana("DemiBold", 600),
        dana("Bold", 700),
        dana("UltraBold", 800),
        dana("Black", 900),
    ],
});

const styles = StyleSheet.create({
    body: {
        fontFamily: "Dana",
        flexDirection: "column",
        backgroundColor: "#ffffff",
    },
});

const lines = (text) =>
    text
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

export default function InvoiceDocument({ invoice, settings }) {
    const totals = computeTotals(invoice);
    const money = (value) => value.toLocaleString("en-US");
    const extraLines = [
        totals.discount && { label: "تخفیف", value: money(totals.discount) },
        totals.tax && { label: `مالیات (${invoice.taxPercent} درصد)`, value: money(totals.tax) },
        totals.shipping && { label: "هزینه حمل", value: money(totals.shipping) },
    ].filter(Boolean);
    if (extraLines.length) extraLines.unshift({ label: "جمع محصولات", value: money(totals.subtotal) });

    const notes = lines(invoice.notes);
    const thanks = lines(settings.thanks);
    // The design already has room for one line of thanks.
    const thanksLines = thanks.reduce((sum, line) => sum + countLines(line, 45), 0);
    const payment = paymentLines(settings);
    const smallLines =
        notes.reduce((sum, line) => sum + countLines(line, 55), 0) +
        (settings.amountInWords ? 2 : 0);
    const terms = lines(settings.terms);
    const pages = paginate(invoice.items, {
        reserved: extraLines.length * EXTRA_LINE_HEIGHT + smallLines * 18 +
            Math.max(0, thanksLines - 1) * 20 +
            (payment.length ? payment.length * PAYMENT_LINE_HEIGHT + 8 : 0),
        sidebar: sidebarHeight(invoice, terms),
    });
    const contact = [settings.phone, settings.website, settings.address]
        .map((text) => toPersianDigits(text.trim()))
        .filter(Boolean);

    let firstRow = 1;
    return (
        <Document title={`پیش فاکتور ${invoice.number}`} language="fa">
            {pages.map((rows, index) => {
                const start = firstRow;
                firstRow += rows.length;
                return (
                    <Page key={index} size="A4" style={styles.body}>
                        <Header invoiceNumber={invoice.number} date={invoice.date} />
                        <View style={{ flexDirection: "row-reverse", flex: 1 }}>
                            <Sidebar customer={invoice} terms={terms} />
                            <View>
                                <Main
                                    rows={rows}
                                    firstRow={start}
                                    totals={index === pages.length - 1 ? totals : null}
                                    extraLines={extraLines}
                                    thanks={thanks}
                                    payment={payment}
                                    notes={notes}
                                    amountInWords={settings.amountInWords}
                                />
                                <Footer
                                    contact={contact}
                                    page={index + 1}
                                    pageCount={pages.length}
                                />
                            </View>
                        </View>
                    </Page>
                );
            })}
        </Document>
    );
}
