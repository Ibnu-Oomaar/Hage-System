import { useEffect, useRef, useState } from 'react'

let googleScriptPromise

function loadGoogleIdentity() {
  if (window.google?.accounts?.id) return Promise.resolve()
  if (!googleScriptPromise) {
    googleScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.defer = true
      script.onload = () => resolve()
      script.onerror = () => reject(new Error('Google sign-in could not be loaded.'))
      document.head.appendChild(script)
    })
  }
  return googleScriptPromise
}

export default function GoogleSignInButton({ onCredential }) {
  const containerRef = useRef(null)
  const [error, setError] = useState('')
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

  useEffect(() => {
    if (!clientId || !containerRef.current) return undefined

    let active = true
    loadGoogleIdentity()
      .then(() => {
        if (!active || !containerRef.current || !window.google?.accounts?.id) return
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => {
            if (response.credential) onCredential(response.credential)
          },
        })
        containerRef.current.replaceChildren()
        window.google.accounts.id.renderButton(containerRef.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          width: Math.min(360, Math.max(120, containerRef.current.clientWidth)),
        })
      })
      .catch(() => {
        if (active) setError('Google sign-in could not be loaded right now.')
      })

    return () => {
      active = false
    }
  }, [clientId, onCredential])

  if (!clientId) {
    return (
      <p className="google-setup-note">
        Google sign-in is unavailable until <code>VITE_GOOGLE_CLIENT_ID</code> is configured.
      </p>
    )
  }

  return (
    <div className="google-signin">
      <div ref={containerRef} className="google-button-slot" />
      {error && <p className="inline-error" role="status">{error}</p>}
    </div>
  )
}
