import { faEdit, faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState } from "react";
import { matches } from "../lib/search";
import { showToast, trySave } from "../toast";
import Header from "./Header";
import Input from "./Input";

function Editor({ entry, nameField, renderFields, onSave, onClose }) {
    const [values, setValues] = useState(entry);
    const [error, setError] = useState("");
    const set = (changes) => setValues((v) => ({ ...v, ...changes }));
    return (
        <form
            className="bg-gray-100 border border-primary rounded-lg p-5 flex flex-col gap-4"
            onSubmit={(e) => {
                e.preventDefault();
                if (!values[nameField].trim()) return setError("این قسمت را کامل کنید");
                const done = trySave(() => {
                    onSave(values);
                    return true;
                });
                if (done) onClose();
            }}
        >
            {renderFields(values, set, error)}
            <div className="flex gap-2">
                <button type="submit" className="rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-white">
                    ذخیره
                </button>
                <button type="button" className="px-5 py-2.5 text-sm text-gray-600" onClick={onClose}>
                    انصراف
                </button>
            </div>
        </form>
    );
}

/** A searchable list whose entries can be added, edited and deleted in place. */
export default function ListPage({
    title,
    addLabel,
    emptyText,
    entries,
    blank,
    nameField,
    searchFields,
    renderEntry,
    renderFields,
    onSave,
    onDelete,
}) {
    const [query, setQuery] = useState("");
    const [editing, setEditing] = useState(null);
    const found = entries.filter((entry) => matches(query, searchFields.map((f) => entry[f])));
    const editorProps = { nameField, renderFields, onSave, onClose: () => setEditing(null) };

    function remove(entry) {
        const undo = trySave(() => onDelete(entry.id));
        if (undo)
            showToast(`«${entry[nameField]}» حذف شد`, {
                action: { label: "بازگردانی", run: () => trySave(undo) },
            });
    }

    return (
        <>
            <Header back textHeader={title} />
            <main className="container max-w-xl flex flex-col gap-4 pt-20 pb-10">
                {entries.length > 0 && (
                    <Input id="search" type="search" label="جستجو" value={query} onChange={(e) => setQuery(e.target.value)} />
                )}
                {editing === "new" ? (
                    <Editor entry={blank()} {...editorProps} />
                ) : (
                    <button
                        type="button"
                        className="rounded-md w-fit bg-white text-primary border border-primary px-4 py-2 text-xs"
                        onClick={() => setEditing("new")}
                    >
                        + {addLabel}
                    </button>
                )}
                {found.length === 0 && (
                    <p className="py-8 text-center text-gray-500 text-sm leading-loose">
                        {entries.length ? "موردی پیدا نشد." : emptyText}
                    </p>
                )}
                {found.map((entry) =>
                    editing === entry.id ? (
                        <Editor key={entry.id} entry={entry} {...editorProps} />
                    ) : (
                        <div key={entry.id} className="bg-gray-100 border rounded-lg p-4 flex justify-between gap-3">
                            <div className="min-w-0 break-words text-sm text-gray-700">{renderEntry(entry)}</div>
                            <div className="flex shrink-0 gap-1 text-gray-500 items-start">
                                <button type="button" className="p-2" aria-label={`ویرایش ${entry[nameField]}`} onClick={() => setEditing(entry.id)}>
                                    <FontAwesomeIcon icon={faEdit} />
                                </button>
                                <button type="button" className="p-2" aria-label={`حذف ${entry[nameField]}`} onClick={() => remove(entry)}>
                                    <FontAwesomeIcon icon={faTrash} />
                                </button>
                            </div>
                        </div>
                    )
                )}
            </main>
        </>
    );
}
