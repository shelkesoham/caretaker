import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useAction } from '../hooks/useAsync';
import { isValidPhone, normalisePhone } from '../lib/format';
import { ErrorNote } from '../components/Feedback';
import { IconArrowLeft, IconHeart, IconShield, IconSpinner } from '../components/Icons';

/**
 * Two-step OTP login, matching the backend's @Public auth routes.
 *
 * In dev the code is only printed to the backend console
 * (`[DEV ONLY] OTP for +91…: 123456`). There is deliberately no "show me the
 * code" shortcut in the UI — that's exactly the kind of convenience that
 * survives into production.
 */
export function Login() {
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [wrongRole, setWrongRole] = useState<string | null>(null);

  const { sendOtp, verifyOtp, logout } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const expired = params.get('expired') === '1';

  // Computed live so the hint can show the user exactly what we'll send.
  const normalised = normalisePhone(phone);
  const phoneValid = isValidPhone(normalised);

  const send = useAction(async () => {
    await sendOtp(normalised);
    setStep('code');
  });

  const verify = useAction(async () => {
    const role = await verifyOtp(normalised, code.trim());

    // This app is care_seeker only. Without this check, a caretaker token
    // would sign in "successfully" and then hit confusing 403s on every
    // seeker-scoped route instead of a clear explanation.
    if (role !== 'care_seeker') {
      logout();
      setWrongRole(role);
      return;
    }
    navigate('/', { replace: true });
  });

  const busy = send.pending || verify.pending;

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 24,
        background:
          'radial-gradient(1200px 600px at 50% -10%, #eaf3f2 0%, var(--bg) 55%)',
      }}
    >
      <div className="stack stack-lg" style={{ width: '100%', maxWidth: 420 }}>
        <div className="stack stack-sm" style={{ alignItems: 'center', textAlign: 'center' }}>
          <span
            style={{
              width: 52,
              height: 52,
              borderRadius: 15,
              background: 'var(--primary)',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              boxShadow: 'var(--shadow)',
            }}
          >
            <IconHeart size={26} />
          </span>
          <h1 style={{ marginTop: 6 }}>CareLink</h1>
          <p className="muted">Trusted care for the people you love</p>
        </div>

        <div className="card stack stack-md">
          {expired && (
            <div className="alert alert-warning">
              <span>Your session expired. Please sign in again.</span>
            </div>
          )}

          {wrongRole && (
            <div className="alert alert-warning">
              <div className="stack stack-xs">
                <span className="strong">This is the family app</span>
                <span className="small">
                  That number is registered as <span className="mono">{wrongRole}</span>. Caretakers
                  should use the caretaker app instead.
                </span>
              </div>
            </div>
          )}

          {step === 'phone' ? (
            <form
              className="stack stack-md"
              onSubmit={(e) => {
                e.preventDefault();
                setWrongRole(null);
                void send.run();
              }}
            >
              <div className="field">
                <label className="label" htmlFor="phone">
                  Mobile number
                </label>
                <input
                  id="phone"
                  className="input"
                  type="tel"
                  autoComplete="tel"
                  placeholder="98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoFocus
                  required
                />
                {phoneValid ? (
                  // Echo the exact string we'll send, so a mis-typed number is
                  // obvious before the request rather than after a 400.
                  <span className="hint">
                    We'll text a 6-digit code to <span className="mono">{normalised}</span>
                  </span>
                ) : (
                  <span className="hint">
                    Enter your 10-digit mobile number. Spaces, dashes, a leading 0 or +91 are all
                    fine.
                  </span>
                )}
              </div>

              <ErrorNote error={send.error} />

              <button className="btn btn-lg btn-block" disabled={busy || !phoneValid}>
                {send.pending ? <IconSpinner size={17} /> : null}
                {send.pending ? 'Sending code' : 'Continue'}
              </button>
            </form>
          ) : (
            <form
              className="stack stack-md"
              onSubmit={(e) => {
                e.preventDefault();
                setWrongRole(null);
                void verify.run();
              }}
            >
              <div className="field">
                <label className="label" htmlFor="code">
                  Enter the 6-digit code
                </label>
                <input
                  id="code"
                  className="input input-otp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="······"
                  value={code}
                  // Strip non-digits as they type: a stray space in the OTP
                  // was a real time-waster during Phase 5 manual testing.
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  autoFocus
                  required
                />
                <span className="hint">
                  Sent to <span className="mono">{normalised}</span>. In development the code is
                  printed in the backend console.
                </span>
              </div>

              <ErrorNote error={verify.error} />

              <button className="btn btn-lg btn-block" disabled={busy || code.length !== 6}>
                {verify.pending ? <IconSpinner size={17} /> : null}
                {verify.pending ? 'Verifying' : 'Sign in'}
              </button>

              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setStep('phone');
                  setCode('');
                }}
                disabled={busy}
              >
                <IconArrowLeft size={15} />
                Use a different number
              </button>
            </form>
          )}
        </div>

        <p className="tiny faint row" style={{ gap: 7, justifyContent: 'center' }}>
          <IconShield size={13} />
          Every caretaker is ID-verified and background-checked
        </p>
      </div>
    </div>
  );
}
