import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { api } from './api.js'
import GroupLedger from './GroupLedger.jsx'
import { Dialog, ErrorNotice, FormActions } from './ui.jsx'
import './App.css'

function subscribeToRoute(callback) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

function currentRoute() {
  return window.location.hash
}

function AccountMenu({ user, onSignedOut }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function signOut() {
    setBusy(true)
    setError('')
    try {
      await api('/auth/logout', { method: 'POST' })
      onSignedOut()
    } catch (error) {
      setError(error.message)
      setBusy(false)
    }
  }

  return (
    <details className="account-menu">
      <summary>Account</summary>
      <div className="panel account-panel">
        <div><strong>{user.name}</strong><p>{user.email}</p></div>
        <ErrorNotice message={error} />
        <button type="button" className="button button-small" disabled={busy} onClick={signOut}>
          {busy ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    </details>
  )
}

function Header({ user, onSignedOut }) {
  return (
    <header className="site-header">
      <div className="header-inner">
        <a href={user ? '#/groups' : '#/sign-in'} className="brand">
          <span className="brand-mark" aria-hidden="true">S</span>
          <span>SmartExpanse</span>
        </a>
        {user && <div className="header-actions">
          <nav aria-label="Main"><a href="#/groups">Groups</a></nav>
          <AccountMenu user={user} onSignedOut={onSignedOut} />
        </div>}
      </div>
    </header>
  )
}

function AuthView({ onAuthenticated }) {
  const [registering, setRegistering] = useState(false)
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function submit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const credentials = { email: email.trim(), password: fields.get('password') }
    setBusy(true)
    setError('')
    setNotice('')

    try {
      if (registering) {
        await api('/auth/register', {
          method: 'POST',
          body: { ...credentials, name: fields.get('name').trim() },
        })
        setRegistering(false)
        setNotice('Account created. Sign in to open your groups.')
      } else {
        const user = await api('/auth/login', { method: 'POST', body: credentials })
        onAuthenticated(user)
      }
    } catch (error) {
      setError(error.status === 401 ? 'The email or password is incorrect.' : error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-intro">
        <h1>Your group ledger</h1>
        <p>Keep expenses, balances, and repayments together in one group ledger.</p>
      </div>
      <section className="panel auth-panel">
        <h2>{registering ? 'Create an account' : 'Sign in'}</h2>
        <ErrorNotice message={error} />
        {notice && <p className="notice" role="status">{notice}</p>}
        <form key={String(registering)} className="form-stack" onSubmit={submit}>
          {registering && <label>Name<input name="name" autoComplete="name" maxLength={100} required /></label>}
          <label>Email<input type="email" name="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required /></label>
          <label>Password<input type="password" name="password" autoComplete={registering ? 'new-password' : 'current-password'} minLength={registering ? 6 : undefined} maxLength={128} required /></label>
          <button className="button primary" disabled={busy}>{busy ? 'Please wait…' : registering ? 'Register' : 'Sign in'}</button>
        </form>
        <p className="auth-switch">
          {registering ? 'Already have an account?' : 'New to SmartExpanse?'}{' '}
          <button className="text-button" disabled={busy} onClick={() => {
            setRegistering(!registering)
            setError('')
            setNotice('')
          }}>{registering ? 'Sign in' : 'Create an account'}</button>
        </p>
      </section>
    </main>
  )
}

const groupDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

function GroupsView({ groups, onCreate, onUnauthorized }) {
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function open() {
    setError('')
    setCreating(true)
  }

  async function create(event) {
    event.preventDefault()
    const name = new FormData(event.currentTarget).get('name').trim()
    if (!name) {
      setError('Enter a group name.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const group = await api('/groups', { method: 'POST', body: { name } })
      onCreate(group)
    } catch (error) {
      if (error.status === 401) onUnauthorized()
      else setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="page groups-page">
      <div className="page-heading">
        <div><h1>Your groups</h1><p>Open a group to view its shared ledger.</p></div>
        <button className="button primary" onClick={open}>Create group</button>
      </div>
      {groups.length ? (
        <ul className="panel group-list">
          {groups.map(group => (
            <li key={group._id}>
              <a href={`#/groups/${group._id}`} className="group-link">
                <div><strong>{group.name}</strong>{group.createdAt && <span>Created {groupDate.format(new Date(group.createdAt))}</span>}</div>
                <span aria-hidden="true" className="group-arrow">→</span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <section className="panel empty-state">
          <h2>No groups yet</h2>
          <p>Create your first group to add members and start tracking expenses.</p>
        </section>
      )}
      {creating && (
        <Dialog title="Create group" onDismiss={() => setCreating(false)} busy={busy}>
          <form className="form-stack" onSubmit={create}>
            <label>Group name<input name="name" maxLength={100} required placeholder="e.g. Weekend trip" /></label>
            <ErrorNotice message={error} />
            <FormActions onDismiss={() => setCreating(false)} busy={busy} label="Create group" />
          </form>
        </Dialog>
      )}
    </main>
  )
}

function SignedInGroups({ route, onUnauthorized }) {
  const [groups, setGroups] = useState({ state: 'loading' })
  const [request, setRequest] = useState(0)

  function loadGroups() {
    setGroups({ state: 'loading' })
    setRequest(value => value + 1)
  }

  useEffect(() => {
    const controller = new AbortController()
    api('/groups', { signal: controller.signal }).then(data => {
      if (!controller.signal.aborted) setGroups({ state: 'ready', data })
    }).catch(error => {
      if (controller.signal.aborted) return
      if (error.status === 401) onUnauthorized()
      else setGroups({ state: 'error', message: error.message })
    })
    return () => controller.abort()
  }, [request, onUnauthorized])

  const groupId = route.match(/^#\/groups\/([^/]+)$/)?.[1]
  const selected = groups.data?.find(group => group._id === groupId)
  if (groups.state === 'loading') {
    return <main className="page"><p className="loading" role="status">Loading your groups…</p></main>
  }
  if (groups.state === 'error') {
    return <main className="page"><ErrorNotice message={groups.message} onRetry={loadGroups} /></main>
  }
  if (selected) {
    return <GroupLedger key={selected._id} group={selected} onUnauthorized={onUnauthorized} onGroupRenamed={updated => {
      setGroups(current => current.state === 'ready'
        ? { ...current, data: current.data.map(group => group._id === updated._id ? updated : group) }
        : current)
    }} />
  }
  if (groupId) {
    return <main className="page"><h1>Group unavailable</h1><p>This group could not be found.</p><a className="back-link" href="#/groups">← Your groups</a></main>
  }
  return <GroupsView groups={groups.data} onUnauthorized={onUnauthorized} onCreate={group => {
    setGroups(current => ({ state: 'ready', data: [group, ...current.data] }))
    window.location.hash = `/groups/${group._id}`
  }} />
}

export default function App() {
  const route = useSyncExternalStore(subscribeToRoute, currentRoute)
  const [auth, setAuth] = useState({ state: 'loading' })
  const [request, setRequest] = useState(0)
  const onUnauthorized = useCallback(() => {
    setAuth(current => current === auth ? { state: 'signed-out' } : current)
  }, [auth])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [route])

  useEffect(() => {
    const controller = new AbortController()
    api('/auth/me', { signal: controller.signal }).then(user => {
      if (!controller.signal.aborted) setAuth({ state: 'signed-in', user })
    }).catch(error => {
      if (controller.signal.aborted) return
      setAuth(error.status === 401 ? { state: 'signed-out' } : { state: 'error', message: error.message })
    })
    return () => controller.abort()
  }, [request])

  function onAuthenticated(user) {
    window.location.replace('#/groups')
    setAuth({ state: 'signed-in', user })
  }

  function onSignedOut() {
    window.location.replace('#/sign-in')
    onUnauthorized()
  }

  function retrySession() {
    setAuth({ state: 'loading' })
    setRequest(value => value + 1)
  }

  return <>
    <Header user={auth.user} onSignedOut={onSignedOut} />
    {auth.state === 'loading' && <main className="page"><p className="loading" role="status">Checking your session…</p></main>}
    {auth.state === 'error' && <main className="page"><ErrorNotice message={auth.message} onRetry={retrySession} /></main>}
    {auth.state === 'signed-out' && <AuthView onAuthenticated={onAuthenticated} />}
    {auth.state === 'signed-in' && <SignedInGroups key={auth.user.id} route={route} onUnauthorized={onUnauthorized} />}
    <footer className="site-footer">
      <p>Built by <a href="https://github.com/aryankumarofficial">Aryan Kumar</a></p>
    </footer>
  </>
}
