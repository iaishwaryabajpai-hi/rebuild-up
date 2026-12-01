'use client';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { useClinicianAuth } from '../../context/ClinicianAuthContext';

const endpoint = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1') + '/doctor-profile/me';
type Contact = { firstName: string; lastName: string; phone: string };
type Account = { email: string; credentials: {registrationNumber: string; medicalCouncil: string; qualifications: string; specialties: string[]; isVerified: boolean; verifiedAt: string | null} | null };

export default function DoctorProfile() {
  const {user, authFetch, updateContact} = useClinicianAuth();
  const fetchRef = useRef(authFetch);
  fetchRef.current = authFetch;
  const [account, setAccount] = useState<Account | null>(null);
  const [contact, setContact] = useState<Contact>({firstName:'', lastName:'', phone:''});
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    if (user?.role === 'CLINICIAN') fetchRef.current(endpoint, {cache:'no-store'}).then(async response => {
      if (!response.ok) throw Error();
      const data = await response.json();
      if (active) {
        setAccount(data);
        setContact({firstName:data.profile?.firstName || '', lastName:data.profile?.lastName || '', phone:data.profile?.phone || ''});
      }
    }).catch(() => {if (active) setStatus('Unable to load your profile. Reload to try again.');});
    return () => {active = false};
  }, [user?.id, user?.role]);

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setStatus('');
    try {
      const response = await authFetch(endpoint,{method:'PUT', headers:{'Content-Type':'application/json'},body:JSON.stringify(contact)});
      if (!response.ok) throw Error();
      const saved = await response.json();
      updateContact(saved);
      setStatus('Profile saved.');
    } catch {setStatus('Could not save. Check your details and try again.');}
    finally {setBusy(false);}
  }

  if (user?.role !== 'CLINICIAN') return <p>This profile is available to doctors.</p>;
  return <main style={{maxWidth:680,padding:24}}>
    <h1>My profile</h1>
    {account ? <><p>{account.email}</p><form onSubmit={save} style={{display:'grid',gap:14}}>
      {(['firstName','lastName','phone'] as const).map((key,i)=><label key={key}>{['First name','Last name','Phone'][i]}<input style={{display:'block',width:'100%',padding:10}} type={key==='phone'?'tel':'text'} required={key!=='phone'} maxLength={key==='phone'?25:100} value={contact[key]} onChange={e=>setContact({...contact,[key]:e.target.value})}/></label>)}
      <button disabled={busy}>{busy?'Saving…':'Save profile'}</button></form>
      <h2>Professional credentials</h2>{account.credentials ? <><p>{account.credentials.qualifications} · {account.credentials.specialties.join(', ')}</p><p>{account.credentials.medicalCouncil} · {account.credentials.registrationNumber}</p><p>{account.credentials.isVerified?(account.credentials.verifiedAt ? 'Verified on ' + new Date(account.credentials.verifiedAt).toLocaleDateString('en-IN',{dateStyle:'medium'}) : 'Verified') : 'Awaiting verification'}</p></> : <p>Contact your administrator to add your registration details.</p>}</> : !status && <p>Loading profile…</p>}
    <p role="status">{status}</p></main>;
}
