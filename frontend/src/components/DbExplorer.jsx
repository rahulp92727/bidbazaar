import { useState } from 'react'
import useFetch from '../hooks/useFetch.js'

/* Read-only view of the live MongoDB database – handy for demos. */
export default function DbExplorer() {
  const { data, error, loading, reload } = useFetch('/admin/database')
  const [open, setOpen] = useState('users')

  if (loading) return <p className="muted center-text">Reading database…</p>
  if (error) return <p className="form-error">{error}</p>

  const active = data.collections.find((c) => c.collection === open) || data.collections[0]
  return (
    <div className="db-explorer">
      <div className="db-banner">
        <span className="db-leaf">🍃</span>
        <div>
          <strong>MongoDB · {data.database}</strong>
          <span className="muted small">Connected at {data.host} · same data you see in MongoDB Compass</span>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={reload}>↻ Refresh</button>
      </div>
      <div className="db-body">
        <ul className="db-cols">
          {data.collections.map((c) => (
            <li key={c.collection}>
              <button type="button" className={c.collection === active.collection ? 'active' : ''} onClick={() => setOpen(c.collection)}>
                <span>{c.collection}</span><b>{c.count}</b>
              </button>
            </li>
          ))}
        </ul>
        <div className="db-docs">
          <p className="muted small">db.{active.collection}.find().sort({'{_id:-1}'}).limit(3) — {active.count} document{active.count !== 1 && 's'} total (passwords are stored as bcrypt hashes and hidden here)</p>
          <pre>{JSON.stringify(active.sample, null, 2)}</pre>
        </div>
      </div>
    </div>
  )
}
