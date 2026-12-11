import { useState } from 'react'
import { formatMoney, parseRupees, rupeeInput } from './money.js'
import { Dialog, ErrorNotice, FormActions } from './ui.jsx'

function positiveAmount(value) {
  const amountPaise = parseRupees(value)
  if (amountPaise === 0) throw new Error('Enter an amount greater than ₹0.00.')
  return amountPaise
}

function participantLabel(member) {
  return member.archived ? `${member.displayName} (archived)` : member.displayName
}

function ParticipantSelect({ name, label, value, members }) {
  return (
    <label>{label}
      <select name={name} defaultValue={value || ''} required>
        <option value="" disabled>Select a member</option>
        {members.map(member => <option key={member.id} value={member.id}>{participantLabel(member)}</option>)}
      </select>
    </label>
  )
}

function ExpenseForm({ expense, members, onSubmit, actions, error }) {
  const payerChoices = members.filter(member => !member.archived || member.id === expense?.payerParticipantId)
  const splitChoices = members.filter(member => !member.archived || expense?.splits.some(share => share.participantId === member.id))
  const [split, setSplit] = useState(expense?.splitType || 'equal')
  const [selected, setSelected] = useState(
    () => new Set(expense ? expense.splits.map(share => share.participantId) : splitChoices.map(member => member.id)),
  )
  const [shares, setShares] = useState(() => Object.fromEntries(
    (expense?.splits ?? []).map(({ participantId, sharePaise }) => [participantId, rupeeInput(sharePaise)]),
  ))

  function toggle(id) {
    setSelected(current => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function submit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    onSubmit(() => {
      const description = fields.get('description').trim()
      if (!description) throw new Error('Enter an expense description.')
      const amountPaise = positiveAmount(fields.get('amount'))
      const payerParticipantId = fields.get('payer')
      const participantIds = [...selected]
      if (!participantIds.length) throw new Error('Select at least one member for the split.')

      const body = { description, amountPaise, payerParticipantId }
      if (split === 'equal') return { ...body, participantIds }

      const splits = participantIds.map(participantId => {
        const name = members.find(member => member.id === participantId).displayName
        try {
          return { participantId, sharePaise: parseRupees(shares[participantId] || '') }
        } catch (error) {
          throw new Error(`The share for ${name} is invalid. ${error.message}`, { cause: error })
        }
      })
      const total = splits.reduce((sum, { sharePaise }) => sum + BigInt(sharePaise), 0n)
      if (total !== BigInt(amountPaise)) {
        throw new Error(`Shares total ${formatMoney(total)}. They must add up to ${formatMoney(amountPaise)}.`)
      }
      return { ...body, splits }
    })
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      <label>Description<input name="description" required defaultValue={expense?.description} placeholder="e.g. Dinner" /></label>
      <div className="field-pair">
        <label>Amount (₹)<input name="amount" inputMode="decimal" required defaultValue={expense && rupeeInput(expense.amountPaise)} placeholder="0.00" /></label>
        <ParticipantSelect name="payer" label="Paid by" value={expense?.payerParticipantId || payerChoices[0]?.id} members={payerChoices} />
      </div>
      <fieldset>
        <legend>Split method</legend>
        <div className="split-options">
          <label><input type="radio" name="split" checked={split === 'equal'} onChange={() => setSplit('equal')} /> Equally</label>
          <label><input type="radio" name="split" checked={split === 'exact'} onChange={() => setSplit('exact')} /> Exact amounts</label>
        </div>
      </fieldset>
      <fieldset>
        <legend>Split among</legend>
        <div className="split-members">
          {splitChoices.map(member => (
            <div className="split-member" key={member.id}>
              <label><input type="checkbox" checked={selected.has(member.id)} onChange={() => toggle(member.id)} /> {participantLabel(member)}</label>
              {split === 'exact' && <input
                aria-label={`Share for ${member.displayName} (₹)`}
                inputMode="decimal"
                placeholder="0.00"
                disabled={!selected.has(member.id)}
                value={shares[member.id] || ''}
                onChange={event => setShares({ ...shares, [member.id]: event.target.value })}
              />}
            </div>
          ))}
        </div>
      </fieldset>
      <ErrorNotice message={error} />
      {actions}
    </form>
  )
}

export default function LedgerDialog({ dialog, members, onDismiss, onSubmit, busy, error }) {
  const { kind, group, member, expense, payment } = dialog
  const titles = {
    member: 'Add member',
    renameGroup: 'Rename group',
    renameMember: 'Rename member',
    archiveMember: 'Archive member',
    add: 'Add expense',
    edit: 'Edit expense',
    delete: 'Delete expense',
    repay: 'Record repayment',
  }
  const title = titles[kind]
  const actionLabel = ['edit', 'renameGroup', 'renameMember'].includes(kind) ? 'Save changes' : title
  const actions = <FormActions onDismiss={onDismiss} busy={busy} label={actionLabel} />
  let form

  if (kind === 'add' || kind === 'edit') {
    form = <ExpenseForm expense={expense} members={members} onSubmit={onSubmit} actions={actions} error={error} />
  } else {
    form = (
      <form className="form-stack" onSubmit={event => {
        event.preventDefault()
        const fields = new FormData(event.currentTarget)
        onSubmit(() => {
          if (kind === 'member' || kind === 'renameMember' || kind === 'renameGroup') {
            const name = fields.get('name').trim()
            if (kind === 'renameGroup') {
              if (!name) throw new Error('Enter a group name.')
              return { name }
            }
            if (!name) throw new Error('Enter a member name.')
            return { displayName: name }
          }
          if (kind === 'archiveMember') return { archived: true }
          if (kind === 'repay') {
            const fromParticipantId = fields.get('from')
            const toParticipantId = fields.get('to')
            if (fromParticipantId === toParticipantId) throw new Error('Choose two different members.')
            return { fromParticipantId, toParticipantId, amountPaise: positiveAmount(fields.get('amount')) }
          }
        })
      }}>
        {kind === 'renameGroup' && <label>Group name<input name="name" maxLength={100} required defaultValue={group.name} /></label>}
        {(kind === 'member' || kind === 'renameMember') && <label>Display name<input name="name" maxLength={100} required defaultValue={member?.displayName} placeholder="e.g. Asha" /></label>}
        {kind === 'archiveMember' && <p>Archive <strong>{member.displayName}</strong>? Their expense history and balance will stay visible, and you can still record repayments.</p>}
        {kind === 'delete' && <p>Delete <strong>{expense.description}</strong> from the ledger? Recorded repayments will stay in the history.</p>}
        {kind === 'repay' && (
          <>
            <div className="field-pair">
              <ParticipantSelect name="from" label="From" value={payment?.fromParticipantId} members={members} />
              <ParticipantSelect name="to" label="To" value={payment?.toParticipantId} members={members} />
            </div>
            <label>Amount (₹)<input name="amount" inputMode="decimal" required defaultValue={payment && rupeeInput(payment.amountPaise)} placeholder="0.00" /></label>
          </>
        )}
        <ErrorNotice message={error} />
        {actions}
      </form>
    )
  }

  return <Dialog title={title} onDismiss={onDismiss} busy={busy}>{form}</Dialog>
}
