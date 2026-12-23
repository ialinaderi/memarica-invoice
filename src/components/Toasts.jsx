import { dismissToast, useToasts } from "../toast";

export default function Toasts() {
    const toasts = useToasts();
    return (
        <div
            role="status"
            className="fixed top-16 inset-x-0 z-40 flex flex-col items-center gap-2 px-4 pointer-events-none"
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
