import { toEnglishDigits } from "./digits";

const digitsOf = (value) => toEnglishDigits(value).replace(/\D/g, "");

export const formatCard = (value) => digitsOf(value).replace(/(\d{4})(?=\d)/g, "$1 ");

/** "062960..." or "IR06 2960..." -> "IR06 2960 ...", as banks print it. */
export function formatSheba(value) {
    const digits = digitsOf(value);
    return digits && `IR${digits}`.replace(/(.{4})(?=.)/g, "$1 ");
}

/** Card numbers end in a check digit, which catches most typing mistakes. */
export function isValidCard(value) {
    const digits = digitsOf(value);
    if (digits.length !== 16) return false;
    const sum = [...digits].reduce((total, digit, index) => {
        const n = digit * (index % 2 ? 1 : 2);
        return total + (n > 9 ? n - 9 : n);
    }, 0);
    return sum > 0 && sum % 10 === 0;
}

export function isValidSheba(value) {
    const digits = digitsOf(value);
    if (digits.length !== 24) return false;
    // "IR" counts as 1827 and moves to the end together with the check digits.
    return BigInt(`${digits.slice(2)}1827${digits.slice(0, 2)}`) % 97n === 1n;
}

/** What to print about the shop's account; only the parts that are filled in. */
export const paymentLines = (settings) =>
    [
        { label: "به نام", value: settings.accountOwner.trim(), rtl: true },
        { label: "بانک", value: settings.bankName.trim(), rtl: true },
        { label: "شماره کارت", value: formatCard(settings.cardNumber) },
        { label: "شماره حساب", value: toEnglishDigits(settings.accountNumber).trim() },
        { label: "شماره شبا", value: formatSheba(settings.sheba) },
    ].filter(({ value }) => value);
