/** A spreadsheet export, turned into the typed rows that tables and charts are drawn from. */

/** Cells by row. Takes commas, semicolons or tabs, and quoted cells with any of them inside. */
export function csv(text: string): string[][] {
  const head = text.slice(0, text.indexOf("\n") + 1 || text.length);
  const sep = head.includes("\t") ? "\t" : !head.includes(",") && head.includes(";") ? ";" : ",";
  const rows: string[][] = [[]];
  let cell = "";
  let quoted = false;
  const end = () => {
    rows.at(-1)?.push(cell.trim());
    cell = "";
  };
  for (let i = 0; i < text.length; i++) {
    const c = text.charAt(i);
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text.charAt(i + 1) === '"') {
        cell += c;
        i++;
      } else quoted = false;
    } else if (c === '"' && !cell) quoted = true;
    else if (c === sep) end();
    else if (c === "\n") {
      end();
      rows.push([]);
    } else if (c !== "\r" && c !== "\uFEFF") cell += c;
  }
  end();
  return rows.filter((row) => row.some(Boolean));
}

const flat = (cell: string) => cell.replace(/[|\n]+/g, " ");

export const tableText = (rows: string[][]) =>
  rows
    .slice(0, 12)
    .map((row) => row.slice(0, 8).map(flat).join("|"))
    .join("\n");

/** "name,value": the first column names each row, the last number in it is charted. */
export const chartText = (rows: string[][]) =>
  rows
    .flatMap((row) => {
      const value = row
        .slice(1)
        .map((cell) => cell.replace(/[,%฿$ ]/g, ""))
        .findLast((cell) => cell && Number.isFinite(Number(cell)));
      return value ? [`${flat(row[0] ?? "")},${value}`] : [];
    })
    .slice(0, 12)
    .join("\n");

/** Thai Excel still writes CSV in the Windows code page. */
export function decode(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-874").decode(bytes);
  }
}
