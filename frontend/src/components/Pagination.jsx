import { useTranslation } from 'react-i18next'
import { formatNumber } from '../lib/format.js'
import Button from './Button.jsx'

export default function Pagination({ meta, onPage }) {
  const { t, i18n } = useTranslation()
  if (!meta || !meta.total) return null
  const { current_page: page, last_page: last, per_page: per, total } = meta
  const from = (page - 1) * per + 1
  const to = Math.min(page * per, total)
  const n = (v) => formatNumber(v, i18n.language)
  return (
    <nav aria-label={t('common.pagination')} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3">
      <p className="text-xs text-muted">{t('common.range', { from: n(from), to: n(to), total: n(total) })}</p>
      <div className="flex gap-2">
        <Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          {t('common.previous')}
        </Button>
        <Button size="sm" variant="ghost" disabled={page >= last} onClick={() => onPage(page + 1)}>
          {t('common.next')}
        </Button>
      </div>
    </nav>
  )
}
