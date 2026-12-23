// All sizes are in PDF points and describe the "modern" template on A4.
export const ROW_HEIGHT = 40;
export const EXTRA_LINE_HEIGHT = 18;
export const PAYMENT_LINE_HEIGHT = 16;
const TEXT_LINE_HEIGHT = 16;
const MIN_ROWS = 7;

// Height left for product rows, between the table heading and the footer.
const PLAIN_PAGE = 505;
// The grand total and thank-you line under the last row.
const TOTALS_BLOCK = 134;

// Height between the table heading and the bottom edge of the page.
const TABLE_AREA = 585;

/** How many lines a text wraps to when it breaks between words. */
export function countLines(text, charsPerLine) {
    let lines = 1;
    let used = 0;
    for (const word of String(text).split(/\s+/).filter(Boolean)) {
        if (used && used + word.length + 1 > charsPerLine) {
            lines++;
            used = 0;
        }
        used += word.length + (used ? 1 : 0);
        while (used > charsPerLine) {
            lines++;
            used -= charsPerLine;
        }
    }
    return lines;
}

export const rowHeight = (item) =>
    Math.max(
        ROW_HEIGHT,
        TEXT_LINE_HEIGHT * Math.max(countLines(item.productName, 18), countLines(item.brand, 6)) + 6
    );

/**
 * Height of the customer and terms text at the bottom of the sidebar. The row
 * numbers run over the sidebar, so the table has to stop above it.
 */
export function sidebarHeight(customer, terms) {
    const block = (text, charsPerLine, lineHeight, margin) =>
        text ? countLines(text, charsPerLine) * lineHeight + margin : 0;
    return (
        50 +
        block(customer.name, 12, 24, 10) +
        block(customer.phone, 28, 13, 5) +
        block(customer.address, 24, 13, 8) +
        terms.reduce((sum, term) => sum + block(term, 36, 13, 5), 0)
    );
}

/**
 * Splits products over pages so that nothing is cut off and the totals always
 * sit under at least one product. Short invoices are padded with empty rows
 * (null), as the design has always done.
 *
 * `reserved` is the height of extra lines around the totals.
 */
export function paginate(items, { reserved = 0, sidebar = 0 } = {}) {
    const plainPage = Math.max(Math.min(PLAIN_PAGE, TABLE_AREA - sidebar), 3 * ROW_HEIGHT);
    const lastPage = Math.min(plainPage, PLAIN_PAGE - TOTALS_BLOCK - reserved);
    const heights = items.map(rowHeight);
    const pages = [];
    let start = 0;
    const remaining = () => heights.slice(start).reduce((a, b) => a + b, 0);

    while (remaining() > lastPage && start < items.length - 1) {
        let end = start;
        let used = 0;
        while (end < items.length - 1 && used + heights[end] <= plainPage) used += heights[end++];
        end = Math.max(end, start + 1);
        pages.push(items.slice(start, end));
        start = end;
    }

    const last = items.slice(start);
    if (pages.length === 0) {
        let used = remaining();
        while (last.length < MIN_ROWS && used + ROW_HEIGHT <= lastPage) {
            last.push(null);
            used += ROW_HEIGHT;
        }
    }
    pages.push(last);
    return pages;
}
