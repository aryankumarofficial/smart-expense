import { useEffect, useState } from 'react'
import { api } from './api.js'
import LedgerDialog from './LedgerForms.jsx'
import { formatMoney } from './money.js'
import { ErrorNotice } from './ui.jsx'

const repaymentDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

function Transfer({ payment, memberName }) {
  return <span className="transfer"><strong>{memberName(payment.fromParticipantId)}</strong><span aria-label="to" className="transfer-arrow">→</span><strong>{memberName(payment.toParticipantId)}</strong></span>
}

function Expenses({ expenses, memberName, open }) {
  return (
    <section className="panel ledger-panel" aria-labelledby="expenses-heading">
      <div className="section-heading"><h2 id="expenses-heading">Expense history</h2></div>
      {!expenses.length ? <p className="panel-empty">No expenses yet. Add an expense to start the ledger.</p> : (
        <table className="expense-table" aria-labelledby="expenses-heading">
          <thead><tr><th scope="col">Expense</th><th scope="col">Paid by</th><th scope="col">Split</th><th scope="col">Amount</th><th scope="col">Actions</th></tr></thead>
          <tbody>
            {[...expenses].reverse().map(expense => (
              <tr key={expense.id}>
                <th scope="row">{expense.description}</th>
                <td className="paid-cell"><span className="mobile-label">Paid by </span>{memberName(expense.payerParticipantId)}</td>
                <td className="split-cell">
                  <details>
                    <summary>{expense.splitType === 'exact' ? 'Exact' : 'Equal'} · {expense.splits.length}</summary>
                    <ul className="share-list">
                      {expense.splits.map(share => <li key={share.participantId}>{memberName(share.participantId)} <span>{formatMoney(share.sharePaise)}</span></li>)}
                    </ul>
                  </details>
                </td>
                <td className="money expense-amount">{formatMoney(expense.amountPaise)}</td>
                <td><div className="row-actions">
                  <button className="text-button" aria-label={`Edit ${expense.description}`} onClick={() => open({ kind: 'edit', expense })}>Edit</button>
                  <button className="text-button quiet" aria-label={`Delete ${expense.description}`} onClick={() => open({ kind: 'delete', expense })}>Delete</button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

function Members({ members, balances, open, refreshing }) {
  const balancesByMember = new Map(balances.map(balance => [balance.participantId, balance]))
  return (
    <section className="panel ledger-panel members-panel" aria-labelledby="members-heading">
      <div className="section-heading">
        <h2 id="members-heading">Members</h2>
        <button className="button button-small" onClick={() => open({ kind: 'member' })}>Add member</button>
      </div>
      {!members.length ? <p className="panel-empty">Add members before creating an expense.</p> : (
        <ul className="member-list">
          {members.map(member => {
            const balance = balancesByMember.get(member.id)
            return (
              <li key={member.id}>
                <div className="member-heading">
                  <span className="member-name"><span className="member-initial" aria-hidden="true">{Array.from(member.displayName)[0]?.toUpperCase()}</span>{member.displayName}</span>
                  {member.archived && <span className="member-status">Archived</span>}
                </div>
                {balance && (
                  <dl className="member-balances">
                    <div><dt>Paid</dt><dd className="money">{formatMoney(balance.paidPaise)}</dd></div>
                    <div><dt>Share</dt><dd className="money">{formatMoney(balance.sharePaise)}</dd></div>
                    <div><dt>Net</dt><dd className={`money${BigInt(balance.netPaise) > 0n ? ' credit' : ''}`}>{formatMoney(balance.netPaise, true)}</dd></div>
                  </dl>
                )}
                <div className="row-actions member-actions">
                  <button className="text-button" aria-label={`Rename ${member.displayName}`} disabled={refreshing} onClick={() => open({ kind: 'renameMember', member })}>Rename</button>
                  {!member.archived && <button className="text-button quiet" aria-label={`Archive ${member.displayName}`} disabled={refreshing} onClick={() => open({ kind: 'archiveMember', member })}>Archive</button>}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export default function GroupLedger({ group, onUnauthorized, onGroupRenamed }) {
  const [ledger, setLedger] = useState(null)
  const [readError, setReadError] = useState('')
  const [request, setRequest] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const [dialog, setDialog] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const base = `/groups/${group._id}`

  useEffect(() => {
    const controller = new AbortController()
    const read = resource => api(`${base}/${resource}`, { signal: controller.signal })
    Promise.all(['members', 'expenses', 'balances', 'settlements'].map(read))
      .then(([members, expenses, balances, settlements]) => {
        if (!controller.signal.aborted) setLedger({ members, expenses, balances, settlements })
      })
      .catch(error => {
        if (controller.signal.aborted) return
        if (error.status === 401) onUnauthorized()
        else setReadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setRefreshing(false)
      })
    return () => controller.abort()
  }, [base, request, onUnauthorized])

  function refresh() {
    setReadError('')
    setRefreshing(true)
    setRequest(value => value + 1)
  }

  function open(nextDialog) {
    setError('')
    setDialog(nextDialog)
  }

  async function save(buildBody) {
    setBusy(true)
    setError('')
    try {
      const body = buildBody()
      const { kind, expense, member } = dialog
      if (kind === 'renameGroup') onGroupRenamed(await api(base, { method: 'PATCH', body }))
      if (kind === 'renameMember' || kind === 'archiveMember') {
        await api(`${base}/members/${member.id}`, { method: 'PATCH', body })
      }
      if (kind === 'member') await api(`${base}/members`, { method: 'POST', body })
      if (kind === 'repay') await api(`${base}/settlements`, { method: 'POST', body })
      if (kind === 'add') await api(`${base}/expenses`, { method: 'POST', body })
      if (kind === 'edit') await api(`${base}/expenses/${expense.id}`, { method: 'PATCH', body })
      if (kind === 'delete') await api(`${base}/expenses/${expense.id}`, { method: 'DELETE' })
      setDialog(null)
      if (kind !== 'renameGroup') refresh()
    } catch (error) {
      if (error.status === 401) onUnauthorized()
      else setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  const names = new Map(ledger?.members.map(member => [member.id, member.displayName]))
  const memberName = id => names.get(id) ?? 'Unknown member'

  return (
    <main className="page">
      <a className="back-link" href="#/groups">← Your groups</a>
      <div className="page-heading ledger-heading">
        <div>
          <h1>{group.name}</h1>
          {ledger && <p>Group spending <strong className="money">{formatMoney(ledger.balances.totalSpendingPaise)}</strong></p>}
        </div>
        <div className="ledger-heading-actions">
          <button className="button" onClick={() => open({ kind: 'renameGroup', group })}>Rename group</button>
          <button className="button primary" disabled={!ledger?.members.some(member => !member.archived) || refreshing} onClick={() => open({ kind: 'add' })}>+ Add expense</button>
        </div>
      </div>
      <ErrorNotice message={readError} onRetry={refresh} />
      {(!ledger && !readError) && <p className="loading" role="status">Loading the ledger…</p>}
      {ledger && (
        <div className="ledger-layout" aria-busy={refreshing}>
          <div className="ledger-main">
            <section className="panel ledger-panel" aria-labelledby="outstanding-heading">
              <div className="section-heading">
                <h2 id="outstanding-heading">Who owes whom</h2>
                <button className="button button-small" disabled={ledger.members.length < 2} onClick={() => open({ kind: 'repay' })}>Record repayment</button>
              </div>
              {ledger.balances.suggestedPayments.length ? (
                <ul className="transfer-list">
                  {ledger.balances.suggestedPayments.map((payment, index) => (
                    <li key={`${payment.fromParticipantId}-${payment.toParticipantId}-${index}`}>
                      <Transfer payment={payment} memberName={memberName} />
                      <strong className="money">{formatMoney(payment.amountPaise)}</strong>
                      <button className="text-button" aria-label={`Record payment from ${memberName(payment.fromParticipantId)} to ${memberName(payment.toParticipantId)}`} onClick={() => open({ kind: 'repay', payment })}>Record</button>
                    </li>
                  ))}
                </ul>
              ) : <p className="panel-empty">{ledger.expenses.length || ledger.settlements.length ? 'All settled up. There are no outstanding payments.' : 'Outstanding payments will appear here after you add an expense.'}</p>}
            </section>
            <Expenses expenses={ledger.expenses} memberName={memberName} open={open} />
            <section className="panel ledger-panel" aria-labelledby="history-heading">
              <div className="section-heading"><h2 id="history-heading">Repayment history</h2></div>
              {ledger.settlements.length ? (
                <ul className="transfer-list history-list">
                  {[...ledger.settlements].reverse().map(payment => (
                    <li key={payment.id}>
                      <div><Transfer payment={payment} memberName={memberName} /><time dateTime={payment.createdAt}>{repaymentDate.format(new Date(payment.createdAt))}</time></div>
                      <strong className="money">{formatMoney(payment.amountPaise)}</strong>
                    </li>
                  ))}
                </ul>
              ) : <p className="panel-empty">No repayments recorded yet.</p>}
            </section>
          </div>
          <Members members={ledger.members} balances={ledger.balances.members} open={open} refreshing={refreshing} />
        </div>
      )}
      {dialog && <LedgerDialog dialog={dialog} members={ledger?.members ?? []} onDismiss={() => setDialog(null)} onSubmit={save} error={error} busy={busy} />}
    </main>
  )
}
