import { useOnline } from '../hooks/useOnline'

export default function OfflineBanner() {
  const online = useOnline()
  if (online) return null

  return (
    <div role="status" className="bg-amber-500 p-2 text-center text-sm font-medium text-white">
      You're offline. The menu is still available.
    </div>
  )
}