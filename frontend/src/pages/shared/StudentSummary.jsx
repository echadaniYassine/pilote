import { useTranslation } from 'react-i18next'
import { formatMoney } from '../../lib/money.js'
import Card, { CardTitle } from '../../components/Card.jsx'
import ProgressBar from '../../components/ProgressBar.jsx'

export function HoursCard({ hours, className }) {
  const { t } = useTranslation()
  if (!hours) return null
  return (
    <Card className={className}>
      <CardTitle>{t('students.trainingHours')}</CardTitle>
      <div className="mt-3 flex flex-col gap-3">
        <ProgressBar
          label={t('students.theory')}
          value={hours.theory_done}
          max={hours.theory_required}
          tone="primary"
          valueText={t('common.hours', { done: hours.theory_done, required: hours.theory_required })}
        />
        <ProgressBar
          label={t('students.practice')}
          value={hours.practice_done}
          max={hours.practice_required}
          valueText={t('common.hours', { done: hours.practice_done, required: hours.practice_required })}
        />
      </div>
    </Card>
  )
}

export function BalanceCard({ balance, className }) {
  const { t, i18n } = useTranslation()
  if (!balance) return null
  const lang = i18n.language
  return (
    <Card className={className}>
      <CardTitle>{t('payments.balance')}</CardTitle>
      <dl className="mt-3 grid grid-cols-[1fr_auto] gap-y-1.5 text-meta">
        <dt className="text-muted">{t('payments.price')}</dt>
        <dd className="tabular text-end">{formatMoney(balance.price_cents, lang)}</dd>
        <dt className="text-muted">{t('payments.paidValid')}</dt>
        <dd className="tabular text-end">{formatMoney(balance.paid_cents, lang)}</dd>
        <dt className="font-semibold">{t('payments.remaining')}</dt>
        <dd className="tabular text-end text-base font-bold">{formatMoney(balance.remaining_cents, lang)}</dd>
      </dl>
      <p className="mt-2 text-xs text-muted">{t('payments.onlyValidCount')}</p>
    </Card>
  )
}
