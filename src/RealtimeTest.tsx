import { useState } from 'react'
import { supabase } from './lib/supabase'
 
export default function RealtimeTest() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [log, setLog] = useState<string[]>([])
  const add = (line: string) =>
    setLog((prev) => [...prev, `${new Date().toLocaleTimeString()}  ${line}`])
 
  async function connect() {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      add(`Login failed: ${error.message}`)
      return
    }
    add('Signed in as staff')
 
    supabase
      .channel('kitchen-test')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (payload) =>
        add(`ORDERS ${payload.eventType}: table ${(payload.new as any).table_number}, status ${(payload.new as any).status}`)
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'service_requests' }, (payload) =>
        add(`SERVICE ${payload.eventType}: table ${(payload.new as any).table_number}, ${(payload.new as any).request_type}`)
      )
      .subscribe((status) => add(`Channel status: ${status}`))
  }

  function listenAnonymously() {
  supabase
    .channel('customer-test')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (payload) => {
  add(`(anon) RAW: ${JSON.stringify(payload)}`)
})
    .subscribe((status, err) => add(`(anon) Channel status: ${status}$${err ? ` (${err.message})` : ''}`))
}
 
  return (
<div style={{ padding: 16 }}>
<input placeholder="staff email" value={email} onChange={(e) => setEmail(e.target.value)} />{' '}
<input type="password" placeholder="staff password" value={password} onChange={(e) => setPassword(e.target.value)} />{' '}
<button onClick={connect}>Sign in and listen</button>
<button onClick={listenAnonymously}>Listen without login</button>
<pre>{log.join('\n')}</pre>
</div>
  )
}