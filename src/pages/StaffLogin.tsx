import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { getMyRole } from '../lib/api'
import { supabase } from '../lib/supabase'

export default function StaffLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')

    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setBusy(false)
      return setError('Wrong email or password.')
    }

    const role = await getMyRole()
    if (role !== 'staff') {
      await supabase.auth.signOut()
      setBusy(false)
      return setError(
        role === 'admin'
          ? 'This is an admin account. Please use the admin login.'
          : 'This account does not have staff access.',
      )
    }

    setBusy(false)
    navigate('/kitchen')
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-24 max-w-sm p-4">
      <p className="text-4xl">👨‍🍳</p>
      <h1 className="mt-2 text-xl font-bold">Staff login</h1>
      {/* <p className="text-sm text-stone-500">Kitchen and waiter access</p> */}

      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" aria-label="Email" required className="mt-4 min-h-11 w-full rounded-lg border px-3" />
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" aria-label="Password" required className="mt-3 min-h-11 w-full rounded-lg border px-3" />
      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
      <button disabled={busy} className="mt-4 h-12 w-full rounded-xl bg-gray-900 font-semibold text-white disabled:opacity-60">
        {busy ? 'Signing in…' : 'Log in'}
      </button>
    </form>
  )
}