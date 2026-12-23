import { toEnglishDigits } from "./digits";

/** Makes different spellings of the same Persian text compare equal. */
export const searchable = (text) =>
    toEnglishDigits(text)
        .toLowerCase()
        .replace(/ي|ى/g, "ی")
        .replace(/ك/g, "ک")
        .replace(/[آأإ]/g, "ا")
        .replace(/[\u200c\s]+/g, " ")
        .trim();

/** True when every word of the query appears somewhere in the fields. */
export function matches(query, fields) {
    const haystack = searchable(fields.join(" "));
    return searchable(query)
        .split(" ")
        .every((word) => haystack.includes(word));
}
