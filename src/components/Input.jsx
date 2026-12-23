import { useLayoutEffect, useRef } from "react";
import { groupDigits, cleanNumber } from "../lib/digits";

export const labelClass = "block uppercase tracking-wide text-gray-700 text-xs font-bold mb-2";
const fieldClass =
    "block w-full text-gray-700 bg-white placeholder:text-gray-300 border focus:border-gray-500 rounded px-4 leading-tight focus:outline-none focus:bg-white ";
const border = (error) => (error ? "border-red-500" : "border-gray-300");

function Field({ id, label, error, className, children }) {
    return (
        <div className={className}>
            <label className={labelClass} htmlFor={id}>
                {label}
            </label>
            {children}
            {error && (
                <p id={`${id}-error`} className="text-red-600 text-xs mt-1.5">
                    {error}
                </p>
            )}
        </div>
    );
}

const describe = (id, error) =>
    error ? { "aria-invalid": true, "aria-describedby": `${id}-error` } : {};

export default function Input({ className, ltr, id, label, error, type = "text", inputRef, ...rest }) {
    return (
        <Field {...{ id, label, error, className }}>
            <input
                {...rest}
                {...describe(id, error)}
                ref={inputRef}
                id={id}
                name={id}
                type={type}
                dir={ltr ? "ltr" : "rtl"}
                className={fieldClass + "appearance-none py-3 " + border(error)}
            />
        </Field>
    );
}

export function TextArea({ className, id, label, error, ...rest }) {
    return (
        <Field {...{ id, label, error, className }}>
            <textarea
                rows={3}
                {...rest}
                {...describe(id, error)}
                id={id}
                name={id}
                className={fieldClass + "py-3 leading-relaxed " + border(error)}
            />
        </Field>
    );
}

export function Select({ className, id, label, options, ...rest }) {
    return (
        <div className={className}>
            <label className={labelClass} htmlFor={id}>
                {label}
            </label>
            <select {...rest} id={id} className={fieldClass + "border-gray-300 py-[0.57rem]"}>
                {options.map(([value, text]) => (
                    <option key={value} value={value}>
                        {text}
                    </option>
                ))}
            </select>
        </div>
    );
}

/** A whole-Toman amount, shown with separators. Gives plain digits to onChange. */
export function MoneyInput({ value, onChange, ...rest }) {
    const ref = useRef(null);
    const digitsAfterCaret = useRef(null);

    // Adding separators would otherwise throw the caret to the end.
    useLayoutEffect(() => {
        if (digitsAfterCaret.current === null) return;
        const { current: input } = ref;
        let position = input.value.length;
        for (let left = digitsAfterCaret.current; left > 0 && position > 0; position--) {
            if (input.value[position - 1] !== ",") left--;
        }
        // Before a separator, so the next backspace removes a digit.
        if (input.value[position - 1] === ",") position--;
        input.setSelectionRange(position, position);
        digitsAfterCaret.current = null;
    });

    return (
        <Input
            {...rest}
            inputRef={ref}
            ltr
            type="tel"
            value={groupDigits(value)}
            onChange={(e) => {
                const { value: typed, selectionStart } = e.target;
                digitsAfterCaret.current = cleanNumber("1" + typed.slice(selectionStart), {
                    decimals: false,
                }).length - 1;
                onChange(cleanNumber(typed, { decimals: false }));
            }}
        />
    );
}

/** A number that may have decimals, such as an area or a percentage. */
export function DecimalInput({ onChange, ...rest }) {
    return (
        <Input
            {...rest}
            ltr
            inputMode="decimal"
            // Some phone keyboards only offer a comma as the decimal sign.
            onChange={(e) =>
                onChange(
                    cleanNumber(
                        /^\D*\d{1,3}(,\d{3})+\D*$/.test(e.target.value)
                            ? e.target.value
                            : e.target.value.replace(/[,،]/g, ".")
                    )
                )
            }
        />
    );
}
