import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useAction } from '../hooks/useAsync';
import { isValidPhone, normalisePhone } from '../lib/format';
import { ErrorNote } from '../components/Feedback';
import { IconHeart, IconPhone, IconShield, IconSpinner } from '../components/Icons';
import type { AccountRole } from '../lib/types';

export function Login() {
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [localError, setLocalError] = useState('');
  const { sendOtp, verifyOtp } = useAuth();
  const navigate = useNavigate();

  const send = useAction(async () => {
    setLocalError('');
    const normalised = normalisePhone(phone);
    if (!isValidPhone(normalised)) {
      setLocalError('Please enter a valid mobile number.');
      return;
    }
    await sendOtp(normalised);
    setStep('otp');
  });

  const verify = useAction(async () => {
    setLocalError('');
    if (!/^\d{6}$/.test(otp)) {
      setLocalError('Enter the 6-digit code.');
      return;
    }
    const normalised = normalisePhone(phone);
    let role: AccountRole;
    try {
      role = await verifyOtp(normalised, otp);
    } catch (err) {
      setLocalError('That code did not match. Check and try again.');
      return;
    }
    if (role !== 'caretaker') {
      setLocalError('This number is registered as a different role. Use the Family app.');
      return;
    }
    navigate('/', { replace: true });
  });

  const resend = useAction(async () => {
    const normalised = normalisePhone(phone);
    await sendOtp(normalised);
    setOtp('');
    setLocalError('');
  });

  return (
    <div className="login-bg">
      <div className="stack stack-lg panel-enter" style={{ maxWidth: 440, width: '100%' }}>
        <header className="stack stack-sm stagger-enter" style={{ alignItems: 'center', textAlign: 'center' }}>
          <div
            className="scale-in"
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: 'var(--gradient-primary)',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              boxShadow: 'var(--shadow-primary)',
            }}
          >
            <IconHeart size={26} />
          </div>
          <h1>CareLink for Caretakers</h1>
          <p className="muted">Sign in to manage your availability and visits.</p>
        </header>

        <div className="card card-glass stack stack-md">
        {step === 'phone' ? (
          <>
            <div className="field">
              <label className="label" htmlFor="phone">Mobile number</label>
              <div className="row" style={{ position: 'relative' }}>
                <input
                  id="phone"
                  className="input"
                  type="tel"
                  placeholder="e.g. 74988 10048"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete="tel"
                  autoFocus
                />
                <span style={{ position: 'absolute', right: 14, color: 'var(--text-faint)' }}>
                  <IconPhone size={18} />
                </span>
              </div>
              <span className="hint">We'll send a one-time code to this number.</span>
            </div>

            <ErrorNote error={localError ? new Error(localError) : send.error} />
            <button
              className="btn btn-block btn-lg"
              onClick={() => void send.run()}
              disabled={send.pending}
            >
              {send.pending ? <IconSpinner size={18} /> : <IconShield size={18} />}
              {send.pending ? 'Sending…' : 'Send verification code'}
            </button>
          </>
        ) : (
          <>
            <p className="small muted">Sent to <span className="strong mono">{normalisePhone(phone)}</span></p>
            <div className="field">
              <label className="label" htmlFor="otp">6-digit code</label>
              <input
                id="otp"
                className="input input-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="······"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                autoFocus
              />
            </div>

            <ErrorNote error={localError ? new Error(localError) : verify.error} />
            <button
              className="btn btn-block btn-lg"
              onClick={() => void verify.run()}
              disabled={verify.pending}
            >
              {verify.pending ? <IconSpinner size={18} /> : null}
              {verify.pending ? 'Verifying…' : 'Verify & continue'}
            </button>

            <button
              className="btn btn-ghost btn-sm btn-block"
              onClick={() => void resend.run()}
              disabled={resend.pending}
            >
              Didn't get it? Resend code
            </button>
          </>
        )}
      </div>
    </div>
    </div>
  );
}
