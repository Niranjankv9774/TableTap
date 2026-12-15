export default function Status({ loading, error }: { loading: boolean; error: string }) {
  if (loading) return <p className="py-8 text-center text-gray-500">Loading…</p>
  if (error) return <p className="py-8 text-center text-red-600">Could not load: {error}</p>
  return null
}