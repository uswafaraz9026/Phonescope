import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumb } from '../components/Common';
import { SeoHead } from '../components/SeoHead';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-6">
      <SeoHead title="About PhoneScope" description="Learn how PhoneScope verifies smartphone specifications and Pakistan retail pricing." />
      <Breadcrumb items={[{ label: 'About Us' }]} />
      <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">About PhoneScope</h1>
      <p className="text-base leading-relaxed text-slate-600">
        PhoneScope is an independent mobile technology reference built for global readers with dedicated focus on Pakistan’s smartphone market, official PTA-approved pricing, and side-by-side specification comparisons.
      </p>
      <p className="text-base leading-relaxed text-slate-600">
        Every published listing separates confirmed specifications from preliminary pre-launch rumors, records real market price updates over time, and avoids fabricated benchmark rankings.
      </p>
    </div>
  );
}

export function ContactPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    setStatus(null);
    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'contact', contactEmail: email, message }),
      });
      const json = await res.json();
      setStatus(res.ok ? json.message : json.error || 'Could not send message.');
      if (res.ok) {
        setEmail('');
        setMessage('');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <SeoHead title="Contact PhoneScope" description="Send editorial inquiries, specification corrections, or Pakistan retail price updates." />
      <Breadcrumb items={[{ label: 'Contact' }]} />
      <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">Contact & Corrections</h1>
      <p className="mt-2 text-sm text-slate-600">Spot an outdated retail price or specification detail? Let our editorial desk know.</p>
      <form onSubmit={handleSubmit} className="mt-6 space-y-4 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Your Email</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Message</label>
          <textarea required minLength={8} rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-lg border border-slate-200 p-3 text-sm" />
        </div>
        <button type="submit" disabled={sending} className="h-11 rounded-lg bg-brand-600 px-6 text-sm font-medium text-white hover:bg-brand-700 cursor-pointer disabled:opacity-60">
          {sending ? 'Sending...' : 'Send Message'}
        </button>
        {status && <p className="text-xs text-brand-700">{status}</p>}
      </form>
    </div>
  );
}

export function LegalPage({ type }: { type: 'privacy' | 'terms' | 'cookies' }) {
  const meta = {
    privacy: {
      title: 'Privacy Policy',
      body: 'PhoneScope collects only the account information needed to authenticate you via Google Sign-In, store your saved smartphones and comparisons, and process user submissions. We never sell personal email addresses.',
    },
    terms: {
      title: 'Terms & Conditions',
      body: 'Smartphone specifications and retail prices in Pakistan are provided for informational reference and may change without notice at authorized dealers. Preliminary upcoming phone specs represent unconfirmed estimates.',
    },
    cookies: {
      title: 'Cookie Policy',
      body: 'PhoneScope uses minimal local browser storage for recent search terms and comparison tray selections. Essential session tokens are managed securely in memory by Firebase Authentication.',
    },
  }[type];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-5">
      <SeoHead title={`${meta.title} | PhoneScope`} description={meta.body} />
      <Breadcrumb items={[{ label: meta.title }]} />
      <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">{meta.title}</h1>
      <p className="text-base leading-relaxed text-slate-600">{meta.body}</p>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <p className="font-mono text-sm font-semibold text-brand-700">404</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-2 text-sm text-slate-600">The page you requested could not be located.</p>
      <Link to="/" className="mt-6 inline-flex h-11 items-center rounded-lg bg-brand-600 px-5 text-sm font-medium text-white hover:bg-brand-700">
        Back to Homepage
      </Link>
    </div>
  );
}
