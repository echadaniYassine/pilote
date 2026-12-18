import cx from './cx.js'
import EmptyState from './EmptyState.jsx'
import ErrorState from './ErrorState.jsx'
import Pagination from './Pagination.jsx'
import { LoadingBlock } from './Spinner.jsx'

/**
 * columns: [{ key, header, cell(row), className, headerClassName }]
 * Rows can be selected (side panels) with onSelect + selectedKey.
 */
export default function DataTable({
  columns,
  rows,
  caption,
  loading,
  error,
  onRetry,
  empty,
  meta,
  onPage,
  rowKey = (row) => row.id,
  selectedKey,
  compact = false,
  className,
}) {
  const hasRows = Array.isArray(rows) && rows.length > 0
  return (
    <div className={cx('overflow-hidden rounded-card border border-border bg-surface shadow-card', className)}>
      {error ? (
        <div className="p-4">
          <ErrorState error={error} onRetry={onRetry} />
        </div>
      ) : null}
      {loading && !hasRows ? <LoadingBlock /> : null}
      {!loading && !error && !hasRows ? empty ?? <EmptyState /> : null}
      {hasRows ? (
        <div className="overflow-x-auto">
          <table className={cx('w-full border-collapse text-sm', loading && 'opacity-60')} aria-busy={loading || undefined}>
            {caption ? <caption className="sr-only">{caption}</caption> : null}
            <thead>
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    scope="col"
                    className={cx('border-b border-border bg-surface-2 px-3.5 py-2.5 text-start text-xs font-semibold whitespace-nowrap text-muted', col.headerClassName)}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const key = rowKey(row)
                const selected = selectedKey !== undefined && selectedKey === key
                return (
                  <tr key={key} aria-selected={selectedKey !== undefined ? selected : undefined} className={cx(selected && 'bg-primary-soft')}>
                    {columns.map((col) => (
                      <td key={col.key} className={cx('border-b border-border px-3.5 align-middle', compact ? 'py-2' : 'py-3', col.className)}>
                        {col.cell ? col.cell(row) : row[col.key]}
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : null}
      {hasRows && onPage ? <Pagination meta={meta} onPage={onPage} /> : null}
    </div>
  )
}
