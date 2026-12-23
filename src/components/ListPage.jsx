import { faPlus, faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState } from "react";
import { formatNumber } from "../lib/digits";
import { matches } from "../lib/search";
import { showToast, trySave } from "../toast";
import { Empty, quietButton, SearchBox, solidButton } from "./admin";
import AdminShell from "./AdminShell";
import Sheet from "./Sheet";

function Editor({ title, entry, nameField, renderFields, onSave, onDelete, onClose }) {
    const [values, setValues] = useState(entry);
    const [error, setError] = useState("");
    const set = (changes) => setValues((v) => ({ ...v, ...changes }));

    function submit(e) {
        e.preventDefault();
        if (!values[nameField].trim()) return setError("این قسمت را کامل کنید");
        const saved = trySave(() => {
            onSave(values);
            return true;
        });
        if (saved) onClose();
    }

    return (
        <Sheet title={title} onClose={onClose}>
            <form className="px-5 lg:px-7 py-6 flex flex-col gap-5 flex-1" onSubmit={submit} noValidate>
                {renderFields(values, set, error)}
                <div className="mt-auto pt-4 flex gap-3">
                    <button type="submit" className={solidButton + " flex-1"}>
                        ذخیره
                    </button>
                    {onDelete && (
                        <button type="button" className={quietButton} onClick={onDelete}>
                            <FontAwesomeIcon icon={faTrash} />
                            حذف
                        </button>
                    )}
                </div>
            </form>
        </Sheet>
    );
}

/** A searchable list; choosing an entry opens it for editing. */
export default function ListPage({
    title,
    addLabel,
    countLabel,
    searchPlaceholder,
    emptyTitle,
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
    // null, or { entry, isNew }
    const [editing, setEditing] = useState(null);
    const found = entries.filter((entry) => matches(query, searchFields.map((f) => entry[f])));

    function remove(entry) {
        const undo = trySave(() => onDelete(entry.id));
        if (!undo) return;
        setEditing(null);
        showToast(`«${entry[nameField]}» حذف شد`, {
            action: { label: "بازگردانی", run: () => trySave(undo) },
        });
    }

    return (
        <AdminShell
            title={title}
            figure={
                <p className="text-sm">
                    {formatNumber(entries.length)} {countLabel}
                </p>
            }
            action={
                <button
                    type="button"
                    className={solidButton + " w-full lg:w-auto"}
                    onClick={() => setEditing({ entry: blank(), isNew: true })}
                >
                    <FontAwesomeIcon icon={faPlus} />
                    {addLabel}
                </button>
            }
        >
            {entries.length === 0 ? (
                <Empty title={emptyTitle}>{emptyText}</Empty>
            ) : (
                <>
                    <div className="lg:w-80 mb-4">
                        <SearchBox value={query} onChange={setQuery} placeholder={searchPlaceholder} />
                    </div>
                    {found.length === 0 && <Empty title="موردی با این مشخصات پیدا نشد" />}
                    <ul>
                        {found.map((entry) => (
                            <li key={entry.id} className="border-b border-sage">
                                <button
                                    type="button"
                                    className="w-full text-right py-4 lg:px-3 hover:bg-mist focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                                    onClick={() => setEditing({ entry })}
                                >
                                    {renderEntry(entry)}
                                </button>
                            </li>
                        ))}
                    </ul>
                </>
            )}
            {editing && (
                <Editor
                    title={editing.isNew ? addLabel : editing.entry[nameField]}
                    entry={editing.entry}
                    nameField={nameField}
                    renderFields={(...args) => renderFields(...args, editing.entry)}
                    onSave={onSave}
                    onDelete={editing.isNew ? null : () => remove(editing.entry)}
                    onClose={() => setEditing(null)}
                />
            )}
        </AdminShell>
    );
}
