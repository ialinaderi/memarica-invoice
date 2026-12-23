import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import App from "../App";
import { createPdf } from "../lib/pdf";
import { getState } from "../store";

vi.mock("../lib/pdf", () => ({
    createPdf: vi.fn(async () => new File(["pdf"], "invoice.pdf")),
    downloadFile: vi.fn(),
    canShare: () => false,
    canPreview: () => true,
    warmUp: vi.fn(),
    shareFile: vi.fn(),
}));

const open = (path = "/") =>
    render(
        <MemoryRouter initialEntries={[path]}>
            <App />
        </MemoryRouter>
    );
const click = (name) => userEvent.click(screen.getByRole("button", { name }));
const cards = () => screen.getAllByTestId("product-card");
const productNames = () => getState().invoices[0].items.map((i) => i.productName);

async function fillProduct(index, name, price, quantity) {
    const card = within(cards()[index]);
    await userEvent.type(card.getByLabelText("نام محصول"), name);
    await userEvent.type(card.getByLabelText("قیمت"), price);
    await userEvent.type(card.getByLabelText(/^مقدار/), quantity);
}

async function createInvoice(customer, products) {
    const view = open();
    await userEvent.type(screen.getByLabelText("نام و نام خانوادگی مشتری"), customer);
    for (const [index, product] of products.entries()) {
        if (index) await click("افزودن محصول");
        await fillProduct(index, ...product);
    }
    await click("ساخت PDF");
    await screen.findByRole("button", { name: "دانلود" });
    view.unmount();
}

it("saves products in the order they were entered", async () => {
    await createInvoice("Ali", [["AAA", "۱۵۰۰", "2"], ["BBB", "500", "3"]]);
    expect(getState().invoices[0].items).toMatchObject([
        { productName: "AAA", price: "1500", quantity: "2" },
        { productName: "BBB", price: "500", quantity: "3" },
    ]);
});

it("gives each new invoice its own number", async () => {
    await createInvoice("first", [["A", "10", "1"]]);
    await createInvoice("second", [["B", "10", "1"]]);
    const [a, b] = getState().invoices;
    expect([a.name, b.name]).toEqual(["first", "second"]);
    expect(b.number).not.toBe(a.number);
});

it("editing one product leaves the others and the title alone", async () => {
    await createInvoice("Ali", [["AAA", "1000", "2"], ["BBB", "500", "3"]]);
    open(`/invoices/${getState().invoices[0].id}`);
    expect(within(cards()[0]).getByText("۲٬۰۰۰ تومان")).toBeVisible();

    const name = within(cards()[1]).getByLabelText("نام محصول");
    await userEvent.clear(name);
    await userEvent.type(name, "EDITED");
    await click("ذخیره");
    expect(getState().invoices).toHaveLength(1);
    expect(productNames()).toEqual(["AAA", "EDITED"]);
    expect(getState().invoices[0].gender).toBe("آقا");
});

it("removes and reorders products", async () => {
    await createInvoice("Ali", [["A", "1", "1"], ["B", "1", "1"], ["C", "1", "1"]]);
    open(`/invoices/${getState().invoices[0].id}`);
    await userEvent.click(within(cards()[0]).getByRole("button", { name: "حذف محصول" }));
    await userEvent.click(within(cards()[1]).getByRole("button", { name: "انتقال به بالا" }));
    await click("ذخیره");
    expect(productNames()).toEqual(["C", "B"]);
});

it("the keyboard's next key moves on instead of submitting", async () => {
    open();
    const number = screen.getByLabelText("شماره صورتحساب");
    await userEvent.type(number, "{Enter}");
    expect(createPdf).not.toHaveBeenCalled();
    expect(screen.queryByText("نام مشتری را وارد کنید")).toBeNull();
});

it("starts typing in a product as soon as it is added", async () => {
    open();
    await click("افزودن محصول");
    expect(within(cards()[1]).getByLabelText("نام محصول")).toHaveFocus();
});

it("reads a comma as the decimal sign of a quantity", async () => {
    open();
    const card = within(cards()[0]);
    await userEvent.type(card.getByLabelText("نام محصول"), "A");
    await userEvent.type(card.getByLabelText(/^مقدار/), "12,5");
    expect(card.getByLabelText(/^مقدار/)).toHaveValue("12.5");
});

it("does not save an incomplete invoice", async () => {
    open();
    await click("ساخت PDF");
    expect(screen.getByText("نام مشتری را وارد کنید")).toBeVisible();
    expect(createPdf).not.toHaveBeenCalled();
    expect(getState().invoices).toEqual([]);
});

it("withdraws the PDF as soon as something changes", async () => {
    open();
    await userEvent.type(screen.getByLabelText("نام و نام خانوادگی مشتری"), "Ali");
    await fillProduct(0, "A", "10", "1");
    await click("ساخت PDF");
    await screen.findByRole("button", { name: "دانلود" });
    await userEvent.type(within(cards()[0]).getByLabelText("قیمت"), "0");
    expect(screen.queryByRole("button", { name: "دانلود" })).toBeNull();
    expect(screen.getByRole("button", { name: "ساخت PDF" })).toBeVisible();
});

it("brings back unsaved work after the app was closed", async () => {
    const view = open();
    await userEvent.type(screen.getByLabelText("نام و نام خانوادگی مشتری"), "Ali");
    view.unmount();
    open();
    expect(screen.getByLabelText("نام و نام خانوادگی مشتری")).toHaveValue("Ali");
    await click("شروع از نو");
    expect(screen.getByLabelText("نام و نام خانوادگی مشتری")).toHaveValue("");
});

it("keeps the caret in place while typing inside a price", async () => {
    open();
    const card = within(cards()[0]);
    await userEvent.type(card.getByLabelText("نام محصول"), "A");
    const price = card.getByLabelText("قیمت");
    await userEvent.type(price, "1234567");
    expect(price).toHaveValue("1,234,567");
    await userEvent.type(price, "9", { initialSelectionStart: 1, initialSelectionEnd: 1 });
    expect(price).toHaveValue("19,234,567");
    expect(price.selectionStart).toBe(2);
});

it("finds, deletes and restores an invoice in the history", async () => {
    await createInvoice("Ali", [["AAA", "10", "1"]]);
    await createInvoice("Reza", [["BBB", "10", "1"]]);
    open("/history");
    expect(screen.getAllByTestId("invoice-row")).toHaveLength(2);
    await userEvent.type(screen.getByLabelText("جستجو"), "bbb");
    await userEvent.click(screen.getByTestId("invoice-row"));
    const sheet = within(screen.getByRole("dialog", { name: "آقای Reza" }));
    await userEvent.click(sheet.getByRole("radio", { name: "پرداخت شده" }));
    expect(getState().invoices[1].status).toBe("paid");
    await userEvent.click(sheet.getByRole("button", { name: "حذف" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(getState().invoices).toHaveLength(1);
    await click("بازگردانی");
    await waitFor(() => expect(getState().invoices).toHaveLength(2));
});

it("edits and adds customers", async () => {
    await createInvoice("Ali", [["AAA", "10", "1"]]);
    open("/customers");
    await userEvent.click(screen.getByRole("button", { name: /آقای Ali/ }));
    await userEvent.type(screen.getByLabelText("تلفن"), "۰۹۱۲");
    await click("ذخیره");
    expect(getState().customers).toMatchObject([{ name: "Ali", phone: "0912" }]);

    await click("افزودن مشتری");
    await click("ذخیره");
    expect(screen.getByText("این قسمت را کامل کنید")).toBeVisible();
    await userEvent.type(screen.getByLabelText("نام و نام خانوادگی"), "Reza");
    await click("ذخیره");
    expect(getState().customers).toHaveLength(2);
});

it("saves payment details, but not a mistyped sheba", async () => {
    open("/settings");
    const thanks = screen.getByLabelText("متن زیر مجموع کل");
    await userEvent.clear(thanks);
    await userEvent.type(thanks, "سپاس");
    const sheba = screen.getByLabelText("شماره شبا");
    await userEvent.type(sheba, "۰۶۲۹۶۰۰۰۰۰۰۰۱۰۰۳۲۴۲۰۰۰۰۲");
    await click("ذخیره تنظیمات");
    expect(getState().settings.sheba).toBe("");
    await userEvent.clear(sheba);
    await userEvent.type(sheba, "۰۶۲۹۶۰۰۰۰۰۰۰۱۰۰۳۲۴۲۰۰۰۰۱");
    await click("ذخیره تنظیمات");
    expect(getState().settings).toMatchObject({
        thanks: "سپاس",
        sheba: "IR06 2960 0000 0010 0324 2000 01",
    });
});

it.each(["/history", "/customers", "/products", "/reports", "/settings", "/nowhere"])(
    "opens %s without any data",
    (path) => {
        open(path);
        expect(screen.getByRole("heading", { level: 1 })).toBeVisible();
    }
);
