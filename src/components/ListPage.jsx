import { faPlus, faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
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
        <Sheet
            title={title}
            onClose={onClose}
            footer={
                <div className="flex gap-3">
                    <button type="submit" form="entry-form" className={solidButton + " flex-1"}>
                        ذخیره
                    </button>
                    {onDelete && (
                        <button type="button" className={quietButton} onClick={onDelete}>
                            <FontAwesomeIcon icon={faTrash} />
                            حذف
                        </button>
                    )}
                </div>
            }
        >
            <form id="entry-form" className="px-5 lg:px-7 py-6 flex flex-col gap-5" onSubmit={submit} noValidate>
                {renderFields(values, set, error)}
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
    // Kept in the history, so the phone's back button closes the editor.
    const navigate = useNavigate();
    const editingId = useLocation().state?.editing;
    const isNew = editingId === "new";
    const edited = isNew ? blank() : entries.find((entry) => entry.id === editingId);
    const edit = (id) => navigate(".", { state: { editing: id } });
    const closeEditor = () => navigate(-1);
    const found = entries.filter((entry) => matches(query, searchFields.map((f) => entry[f])));

    function remove(entry) {
        const undo = trySave(() => onDelete(entry.id));
        if (!undo) return;
        closeEditor();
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
                    onClick={() => edit("new")}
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
                                    onClick={() => edit(entry.id)}
                                >
                                    {renderEntry(entry)}
                                </button>
                            </li>
                        ))}
                    </ul>
                </>
            )}
            {edited && (
                <Editor
                    key={editingId}
                    title={isNew ? addLabel : edited[nameField]}
                    entry={edited}
                    nameField={nameField}
                    renderFields={(...args) => renderFields(...args, edited)}
                    onSave={onSave}
                    onDelete={isNew ? null : () => remove(edited)}
                    onClose={closeEditor}
                />
            )}
        </AdminShell>
    );
}
