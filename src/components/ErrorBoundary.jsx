import { Component } from "react";

export default class ErrorBoundary extends Component {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    render() {
        if (!this.state.failed) return this.props.children;
        return (
            <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
                <p className="text-gray-700">مشکلی پیش آمد. فاکتورهای ذخیره‌شده سر جایشان هستند.</p>
                <button
                    type="button"
                    className="rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-white"
                    onClick={() => window.location.assign("/")}
                >
                    شروع دوباره
                </button>
            </div>
        );
    }
}
