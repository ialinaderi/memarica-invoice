import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useRef } from "react";

/** A dialog that rises from the bottom on phones and opens at the side on desktop. */
export default function Sheet({ title, subtitle, onClose, children }) {
    const ref = useRef(null);
    useEffect(() => {
        const dialog = ref.current;
        dialog.showModal();
        return () => dialog.close();
    }, []);

    return (
        <dialog
            ref={ref}
            aria-label={title}
            className="sheet fixed bg-white font-iran text-ink rounded-t-3xl lg:rounded-none overflow-y-auto p-0"
            onCancel={(e) => {
                e.preventDefault();
                onClose();
            }}
            // Only the backdrop: everything visible is inside the inner box.
            onClick={(e) => e.target === ref.current && onClose()}
        >
            <div className="min-h-full flex flex-col">
                <div className="sticky top-0 z-10 bg-sage px-5 py-4 lg:px-7 lg:py-6 flex justify-between items-start gap-4">
                    <div className="min-w-0">
                        <h2 className="font-dana font-extrabold text-xl break-words">{title}</h2>
                        {subtitle && <p className="text-sm text-moss mt-1">{subtitle}</p>}
                    </div>
                    <button type="button" aria-label="بستن" className="p-2 -m-1 text-moss text-xl leading-none rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" onClick={onClose}>
                        <FontAwesomeIcon icon={faXmark} />
                    </button>
                </div>
                {children}
            </div>
        </dialog>
    );
}
