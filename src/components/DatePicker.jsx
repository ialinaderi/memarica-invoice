import { faChevronLeft, faChevronRight } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState } from "react";
import { toPersianDigits } from "../lib/digits";
import { firstWeekday, formatJalali, monthLength, MONTHS, parseJalali, todayJalali } from "../lib/jalali";
import { quietButton } from "./admin";
import Sheet from "./Sheet";

const WEEKDAYS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
const arrow = "w-12 h-12 flex items-center justify-center rounded-full text-moss text-lg active:bg-sage";

/** A month of the Persian calendar, for choosing a date without a keyboard. */
export default function DatePicker({ value, onSelect, onClose }) {
    const today = todayJalali();
    const selected = parseJalali(value);
    const [{ year, month }, setView] = useState(selected ?? parseJalali(today));
    const move = (step) => {
        const index = year * 12 + month - 1 + step;
        setView({ year: Math.floor(index / 12), month: (index % 12) + 1 });
    };

    return (
        <Sheet title="انتخاب تاریخ" onClose={onClose}>
            <div className="px-4 pt-3 pb-6 max-w-md w-full mx-auto">
                <div className="flex items-center justify-between">
                    <button type="button" aria-label="ماه قبل" className={arrow} onClick={() => move(-1)}>
                        <FontAwesomeIcon icon={faChevronRight} />
                    </button>
                    <p aria-live="polite" className="font-dana font-extrabold text-lg">
                        {MONTHS[month - 1]} {toPersianDigits(year)}
                    </p>
                    <button type="button" aria-label="ماه بعد" className={arrow} onClick={() => move(1)}>
                        <FontAwesomeIcon icon={faChevronLeft} />
                    </button>
                </div>
                <div className="grid grid-cols-7 text-center">
                    {WEEKDAYS.map((name) => (
                        <abbr key={name} title={name} className="py-2 text-xs text-moss no-underline">
                            {name[0]}
                        </abbr>
                    ))}
                    {Array.from({ length: monthLength(year, month) }, (_, i) => {
                        const date = formatJalali({ year, month, day: i + 1 });
                        const isSelected = selected && formatJalali(selected) === date;
                        return (
                            <button
                                key={date}
                                type="button"
                                aria-label={`${i + 1} ${MONTHS[month - 1]}`}
                                aria-pressed={Boolean(isSelected)}
                                style={i === 0 ? { gridColumnStart: firstWeekday(year, month) + 1 } : undefined}
                                className={
                                    "h-12 rounded-lg font-dana font-semibold " +
                                    (isSelected
                                        ? "bg-moss text-white"
                                        : date === today
                                          ? "bg-sage"
                                          : "active:bg-sage")
                                }
                                onClick={() => onSelect(date)}
                            >
                                {toPersianDigits(i + 1)}
                            </button>
                        );
                    })}
                </div>
                <button type="button" className={quietButton + " w-full mt-4"} onClick={() => onSelect(today)}>
                    امروز
                </button>
            </div>
        </Sheet>
    );
}
