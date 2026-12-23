import { useEffect, useRef } from "react";
import { dismissToast, useToasts } from "../toast";

const canPopover = "showPopover" in HTMLElement.prototype;

export default function Toasts() {
    const toasts = useToasts();
    const ref = useRef(null);

    // Shown again on every change, so it lands above an open dialog.
    useEffect(() => {
        const box = ref.current;
        if (!canPopover) return;
        if (box.matches(":popover-open")) box.hidePopover();
        if (toasts.length) box.showPopover();
    }, [toasts]);

    return (
        <div
            ref={ref}
            role="status"
            popover={canPopover ? "manual" : undefined}
            className="fixed top-16 bottom-auto inset-x-0 w-full h-auto m-0 border-0 bg-transparent overflow-visible z-40 toasts flex-col items-center gap-2 px-4 py-0 pointer-events-none"
        >
            {toasts.map(({ id, message, action, error }) => (
                <div
                    key={id}
                    className={
                        "pointer-events-auto flex items-center gap-4 rounded-md shadow-lg px-4 py-3 text-sm text-white max-w-md " +
                        (error ? "bg-red-700" : "bg-gray-800")
                    }
                >
                    <span>{message}</span>
                    {action && (
                        <button
                            type="button"
                            className="font-bold underline shrink-0"
                            onClick={() => {
                                action.run();
                                dismissToast(id);
                            }}
                        >
                            {action.label}
                        </button>
                    )}
                </div>
            ))}
        </div>
    );
}
