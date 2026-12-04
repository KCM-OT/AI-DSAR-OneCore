/**
 * Downloads the rows a data grid currently matches (every page, after search and filters) as a
 * CSV, with its visible data columns in order. Helper columns (checkbox, row menu) have no
 * accessor and are left out. Local only: the prototype has no export service.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function downloadGridCsv(table: any, filename: string): void {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns = table.getVisibleLeafColumns().filter((c: any) => c.accessorFn);
  const cell = (v: unknown) => `"${String(v ?? '').replaceAll('"', '""')}"`;
  const lines = [
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    columns.map((c: any) => cell(typeof c.columnDef.header === 'string' ? c.columnDef.header : c.id)).join(','),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ...table.getPrePaginatedRowModel().rows.map((r: any) => columns.map((c: any) => cell(r.getValue(c.id))).join(',')),
  ];
  const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}
