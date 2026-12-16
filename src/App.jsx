import { useEffect, useState } from 'react'
import { InteractionStatus } from '@azure/msal-browser'
import { useIsAuthenticated, useMsal } from '@azure/msal-react'
import { isAuthConfigured, loginRequest } from './authConfig.js'

function Home({ account, onSignOut }) {
  return (
    <div className="home">
      <div className="userbar">
        <span>{account?.name || account?.username}</span>
        <button className="btn" onClick={onSignOut}>Sign out</button>
      </div>
      <h1>Home</h1>
      <p className="greeting">Hello, {account?.name || account?.username}</p>
      <div className="tiles">
        <div className="tile">Tile One</div>
        <div className="tile">Tile Two</div>
        <div className="tile">Tile Three</div>
        <div className="tile">Tile 4</div>
        <div className="tile">About Us</div>
      </div>
    </div>
  )
}

function App() {
  const { instance, inProgress, accounts } = useMsal()
  const isAuthenticated = useIsAuthenticated()
  const [error, setError] = useState(null)

  // Try silent SSO with the existing Entra session first; fall back to a
  // redirect sign-in when user interaction is needed.
  useEffect(() => {
    if (!isAuthConfigured || isAuthenticated || error || inProgress !== InteractionStatus.None) return
    let cancelled = false
    instance
      .ssoSilent(loginRequest)
      .then((result) => {
        if (!cancelled) instance.setActiveAccount(result.account)
      })
      .catch(() => {
        if (!cancelled) return instance.loginRedirect(loginRequest).catch(setError)
      })
    return () => {
      cancelled = true
    }
  }, [instance, inProgress, isAuthenticated, error])

  if (!isAuthConfigured) {
    return (
      <div className="home">
        <h1>Sign-in not configured</h1>
        <p>
          Set <code>VITE_AAD_CLIENT_ID</code> (and optionally <code>VITE_AAD_TENANT_ID</code>) in{' '}
          <code>.env.local</code>, then restart the dev server. See the README.
        </p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="home">
        <h1>Sign-in failed</h1>
        <p>{error.message}</p>
        <button className="btn" onClick={() => setError(null)}>Try again</button>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="home">
        <p>Signing you in…</p>
      </div>
    )
  }

  return (
    <Home
      account={instance.getActiveAccount() || accounts[0]}
      onSignOut={() => instance.logoutRedirect({ account: instance.getActiveAccount() })}
    />
  )
}

export default App
