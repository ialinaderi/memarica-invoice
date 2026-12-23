import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useRef } from "react";

const CLOSE_DISTANCE = 90;

/** Keeps the sheet above the on-screen keyboard, which covers fixed elements. */
function useKeyboardSpace(ref) {
    useEffect(() => {
        const viewport = window.visualViewport;
        if (!viewport) return;
        function update() {
            // Zooming in also shrinks the visible area; that is not a keyboard.
            const hidden =
                viewport.scale > 1.05 ? 0 : window.innerHeight - viewport.height - viewport.offsetTop;
            ref.current?.style.setProperty("--keyboard", `${Math.max(0, Math.round(hidden))}px`);
        }
        update();
        viewport.addEventListener("resize", update);
        viewport.addEventListener("scroll", update);
        return () => {
            viewport.removeEventListener("resize", update);
            viewport.removeEventListener("scroll", update);
        };
    }, [ref]);
}

/**
 * A dialog that rises from the bottom on phones, where it can be dragged down
 * to close, and opens at the side on desktop. `footer` always stays in reach.
 */
export default function Sheet({ title, subtitle, footer, onClose, children }) {
    const ref = useRef(null);
    const dragStart = useRef(null);
    const closing = useRef(false);
    useKeyboardSpace(ref);

    useEffect(() => {
        const dialog = ref.current;
        dialog.showModal();
        return () => {
            closing.current = true;
            dialog.close();
        };
    }, []);

    // Closing may go back in the history, so it must happen only once.
    function close() {
        if (closing.current) return;
        closing.current = true;
        onClose();
    }

    function drag(e) {
        if (dragStart.current === null) return;
        const distance = Math.max(0, e.clientY - dragStart.current);
        ref.current.style.transform = distance ? `translateY(${distance}px)` : "";
    }
    function endDrag(e) {
        if (dragStart.current === null) return;
        const distance = e.clientY - dragStart.current;
        dragStart.current = null;
        if (e.type === "pointerup" && distance > CLOSE_DISTANCE) close();
        else ref.current.style.transform = "";
    }

    return (
        <dialog
            ref={ref}
            aria-label={title}
            className="sheet fixed bg-white font-iran text-ink rounded-t-3xl lg:rounded-none overflow-hidden p-0"
            onCancel={(e) => {
                e.preventDefault();
                close();
            }}
            onClose={close}
            // Only the backdrop: everything visible is inside the inner boxes.
            onClick={(e) => e.target === ref.current && close()}
        >
            <div
                className="relative shrink-0 bg-sage px-5 pt-6 pb-4 lg:px-7 lg:py-6 flex justify-between items-start gap-4 touch-none lg:touch-auto"
                onPointerDown={(e) => {
                    if (e.pointerType !== "touch" || e.target.closest("button") || window.innerWidth >= 1024) return;
                    dragStart.current = e.clientY;
                    e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={drag}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
            >
                <span className="lg:hidden absolute top-2 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full bg-primary/50" />
                <div className="min-w-0">
                    <h2 className="font-dana font-extrabold text-xl break-words">{title}</h2>
                    {subtitle && <p className="text-sm text-moss mt-1">{subtitle}</p>}
                </div>
                <button
                    type="button"
                    aria-label="بستن"
                    className="w-11 h-11 -m-2 shrink-0 flex items-center justify-center text-moss text-xl rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                    onClick={close}
                >
                    <FontAwesomeIcon icon={faXmark} />
                </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">{children}</div>
            {footer && (
                <div className="shrink-0 px-5 lg:px-7 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] border-t border-sage">
                    {footer}
                </div>
            )}
        </dialog>
    );
}
