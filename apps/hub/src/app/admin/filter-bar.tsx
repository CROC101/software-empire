import Link from "next/link";

const field = "min-h-11 rounded-lg border bg-background px-3 text-sm";

export type FilterField =
  | { kind: "search"; name: string; label: string; placeholder?: string }
  | { kind: "select"; name: string; label: string; options: readonly (readonly [string, string])[] }
  | { kind: "date"; name: string; label: string };

/**
 * The back office's filter row: a plain GET form, so every filter is in the URL (shareable,
 * back button works, no client code). Each admin section passes its own fields.
 */
export function FilterBar({
  path,
  fields,
  values,
  count,
}: {
  path: string;
  fields: readonly FilterField[];
  values: Readonly<Record<string, string>>;
  /** shown next to the buttons, e.g. "12 จาก 40" */
  count?: string;
}) {
  const active = fields.some(
    (f) => values[f.name] && !(f.kind === "select" && f.options[0]?.[0] === values[f.name]),
  );
  return (
    <form
      method="get"
      action={path}
      className="cw-glass flex flex-wrap items-end gap-2 rounded-2xl p-4"
    >
      {fields.map((f) => (
        <label
          key={f.name}
          className={`grid gap-1 text-sm ${f.kind === "search" ? "min-w-48 flex-1" : ""}`}
        >
          <span className="font-semibold">{f.label}</span>
          {f.kind === "select" ? (
            <select name={f.name} defaultValue={values[f.name] ?? ""} className={field}>
              {f.options.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          ) : (
            <input
              name={f.name}
              type={f.kind === "date" ? "date" : "search"}
              defaultValue={values[f.name] ?? ""}
              placeholder={f.kind === "search" ? f.placeholder : undefined}
              className={field}
            />
          )}
        </label>
      ))}
      <button type="submit" className="cw-btn-blue min-h-11 rounded-lg px-5 font-bold">
        กรอง
      </button>
      {active && (
        <Link
          href={path}
          className="inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-semibold hover:bg-accent"
        >
          ล้างตัวกรอง
        </Link>
      )}
      {count && <p className="min-h-11 content-center text-sm text-muted-foreground">{count}</p>}
    </form>
  );
}
