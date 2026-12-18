import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../../lib/api.js'
import { errorText } from '../../lib/errors.js'
import { checkAmount } from '../../lib/paymentForm.js'
import { formatMoney } from '../../lib/money.js'
import Dialog from '../../components/Dialog.jsx'
import Button from '../../components/Button.jsx'
import { Input } from '../../components/Field.jsx'
import RadioGroup from '../../components/RadioGroup.jsx'
import StudentPicker from '../../components/StudentPicker.jsx'
import Alert from '../../components/Alert.jsx'
import { useToast } from '../../components/toastContext.js'

/** Secretary records a payment made at the desk: saved directly as valid. */
export default function InPersonPaymentDialog({ open, onClose, onDone, initialStudent = null }) {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const [student, setStudent] = useState(initialStudent)
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState('cash')
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [busy, setBusy] = useState(false)

  function close() {
    setStudent(initialStudent)
    setAmount('')
    setMethod('cash')
    setErrors({})
    setServerError('')
    onClose()
  }

  async function submit(e) {
    e.preventDefault()
    setServerError('')
    const next = {}
    if (!student) next.student = t('payments.pickStudent')
    const { cents, error } = checkAmount(amount, t, i18n.language, student?.balance?.remaining_cents)
    if (error) next.amount = error
    setErrors(next)
    if (Object.keys(next).length) return
    setBusy(true)
    try {
      await api.post('/payments/in-person', { student_id: student.id, amount_cents: cents, method })
      toast.success(t('payments.recorded'))
      close()
      onDone?.()
    } catch (err) {
      if (err.status === 422) {
        const fe = {}
        if (err.field('amount_cents')) fe.amount = err.field('amount_cents')
        if (err.field('student_id')) fe.student = err.field('student_id')
        if (err.field('method')) fe.method = err.field('method')
        setErrors(fe)
        if (!Object.keys(fe).length) setServerError(err.message)
      } else setServerError(errorText(t, err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      size="lg"
      title={t('payments.inPersonTitle')}
      description={t('payments.inPersonSub')}
      footer={
        <>
          <Button variant="ghost" onClick={close}>{t('common.cancel')}</Button>
          <Button type="submit" form="in-person-form" loading={busy} icon="check">{t('payments.record')}</Button>
        </>
      }
    >
      <form id="in-person-form" noValidate onSubmit={submit} className="flex flex-col gap-4">
        {serverError ? <Alert tone="bad" role="alert">{serverError}</Alert> : null}
        {initialStudent ? (
          <p className="font-semibold">{initialStudent.name} <span className="text-muted" dir="ltr">{initialStudent.cin}</span></p>
        ) : (
          <StudentPicker label={t('payments.student')} value={student} onChange={setStudent} error={errors.student} />
        )}
        {student?.balance ? (
          <p className="text-meta text-muted">{t('payments.remainingFor', { amount: formatMoney(student.balance.remaining_cents, i18n.language) })}</p>
        ) : null}
        <Input label={t('payments.amount')} inputMode="decimal" autoComplete="off" value={amount} onChange={(e) => setAmount(e.target.value)} error={errors.amount} hint={t('payments.amountHint')} required inputClassName="tabular" />
        <RadioGroup
          legend={t('payments.method')}
          value={method}
          onChange={setMethod}
          error={errors.method}
          options={[
            { value: 'cash', label: t('payments.methods.cash') },
            { value: 'transfer', label: t('payments.methods.transfer') },
          ]}
        />
      </form>
    </Dialog>
  )
}
