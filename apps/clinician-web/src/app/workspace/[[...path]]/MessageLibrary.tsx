'use client';

import { useState } from 'react';
import { useClinicianAuth } from '../../../context/ClinicianAuthContext';

const endpoint = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1') + '/visits/templates';
type Entry = { id: string; name: string; status: string; formType: string };
type Version = { status: string; sections: { questions: { text: string }[] }[] };

export function MessageLibrary({ remaining, insert }: { remaining: number; insert: (content: string) => void }) {
  const { authFetch } = useClinicianAuth();
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [content, setContent] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    setBusy(true);
    setError('');
    try {
      const response = await authFetch(endpoint);
      if (!response.ok) throw new Error();
      const records: Entry[] = await response.json();
      setEntries(records.filter(entry => entry.status === 'ACTIVE' && ['MESSAGE', 'HANDOUT'].includes(entry.formType)));
    } catch { setError('Could not load the message library. Reopen it to retry.'); }
    finally { setBusy(false); }
  }

  async function preview(id: string) {
    setContent('');
    setError('');
    if (!id) return;
    setBusy(true);
    try {
      const response = await authFetch(endpoint + '/' + encodeURIComponent(id));
      if (!response.ok) throw new Error();
      const entry: Entry & { versions: Version[] } = await response.json();
      const version = entry.versions.find(version => version.status === 'ACTIVE');
      if (entry.status !== 'ACTIVE' || !version) throw new Error();
      setContent(version.sections[0]?.questions[0]?.text || '');
    } catch { setError('Could not load the selected template.'); }
    finally { setBusy(false); }
  }

  return <details onToggle={event => { if (event.currentTarget.open && !entries && !busy) void load(); }}>
    <summary>Use a message template or handout</summary>
    <label>Published item <select defaultValue="" disabled={busy} onChange={event => void preview(event.target.value)}>
      <option value="">Choose an item</option>
      {entries?.map(entry => <option key={entry.id} value={entry.id}>{entry.name}{entry.formType === 'HANDOUT' ? ' (handout)' : ''}</option>)}
    </select></label>
    {busy && <p role="status">Loading…</p>}
    {entries?.length === 0 && <p>Publish a message template or handout in Library to use it here.</p>}
    {error && <p role="alert">{error}</p>}
    {content && <>
      <p style={{ whiteSpace: 'pre-wrap' }}>{content}</p>
      {content.length > remaining && <p>This item exceeds the space remaining in the draft.</p>}
      <button type="button" disabled={busy || content.length > remaining} onClick={() => insert(content)}>Insert into draft</button>
    </>}
  </details>;
}
