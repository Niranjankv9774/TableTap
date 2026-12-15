import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function Login() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState(false)
  const navigate = useNavigate()

  const submit = () => {
    if (password === 'staff123') {
      sessionStorage.setItem('staff', '1')
      navigate('/kitchen')
    } else {
      setError(true)
    }
  }

  return (
    <div className="mx-auto mt-24 max-w-sm p-4">
      <h1 className="text-xl font-bold">Staff login</h1>
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password (staff123)"
        aria-label="Password"
        className="mt-4 min-h-11 w-full rounded-lg border px-3"
      />
      {error && <p className="mt-2 text-sm text-red-600">Wrong password.</p>}
      <button onClick={submit} className="mt-4 h-12 w-full rounded-xl bg-gray-900 font-semibold text-white">
        Log in
      </button>
    </div>
  )
}