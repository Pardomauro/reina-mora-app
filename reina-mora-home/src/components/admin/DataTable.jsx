import { cn } from '../../utils/cn'

/**
 * Tabla de texto con líneas finas.
 * columns: [{ key, header, render?(row), align?: 'right', className? }]
 */
export default function DataTable({ columns, rows = [], rowKey = 'id', loading = false, empty = 'Sin resultados.', minWidth = 720 }) {
  return (
    <div className="overflow-x-auto">
      <table
        className={cn('w-full border-collapse text-left text-body transition-opacity', loading && rows.length > 0 && 'opacity-60')}
        style={{ minWidth }}
      >
        <thead>
          <tr className="border-b border-ink">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn(
                  'px-s12 py-s12 text-caption uppercase text-muted first:pl-0 last:pr-0',
                  column.align === 'right' && 'text-right',
                  column.className,
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="py-s36 text-center text-muted">
                {loading ? 'Cargando…' : empty}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row[rowKey]} className="border-b border-bone align-middle">
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cn(
                      'px-s12 py-s12 first:pl-0 last:pr-0',
                      column.align === 'right' && 'text-right tabular-nums',
                      column.className,
                    )}
                  >
                    {column.render ? column.render(row) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
