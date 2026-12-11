import { useCallback, useEffect, useState } from 'react'

const base = import.meta.env.VITE_API_URL || '/api'

export async function api(path, { method = 'GET', body, blob } = {}) {
  const token = localStorage.getItem('token')
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body)
  })
  if (res.status === 401 && !path.startsWith('/auth')) {
    localStorage.clear()
    location.href = '/login'
  }
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message || 'Request failed')
  return blob ? res.blob() : res.json()
}

export function useFetch(path) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => {
    api(path).then(setData).catch(e => setError(e.message))
  }, [path])
  useEffect(() => { setData(null); load() }, [load])
  return [data, load, error]
}
