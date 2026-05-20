"use client";
import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiUrl } from '@/lib/api';

type Mode = 'login' | 'signup';

function AuthFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [tableNumber, setTableNumber] = useState('');

  useEffect(() => {
    // Read table from the QR parameters string hook securely on load
    const tableFromUrl = searchParams.get('table');
    if (tableFromUrl) {
      setTableNumber(tableFromUrl);
      sessionStorage.setItem('waiter_table', tableFromUrl);
    } else {
      const savedTable = sessionStorage.getItem('waiter_table');
      if (savedTable) setTableNumber(savedTable);
    }

    const saved = sessionStorage.getItem('waiter_phone');
    if (saved) router.replace('/');
  }, [searchParams, router]);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(val);
    setError('');
    setSuccess('');
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value);
    setError('');
    setSuccess('');
  };

  const handleSubmit = async () => {
    if (mode === 'signup' && name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (phone.length !== 10) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const endpoint = mode === 'login'
        ? apiUrl('/api/auth/login')
        : apiUrl('/api/auth/signup');

      const body = mode === 'signup'
        ? { name: name.trim(), phone }
        : { phone };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Something went wrong.');
        if (res.status === 404) {
          setTimeout(() => { setMode('signup'); setError(''); }, 1500);
        }
        return;
      }

      if (mode === 'signup') {
        console.log('Signup successful:', data);
        setSuccess('Signup successful! You can now login.');
        setPhone('');
        setName('');
        setTimeout(() => { setSuccess(''); setMode('login'); }, 1800);
      } else {
        sessionStorage.setItem('waiter_phone', data.phone);
        sessionStorage.setItem('waiter_name', data.name);
        if (tableNumber) sessionStorage.setItem('waiter_table', tableNumber);
        setSuccess(`Welcome, ${data.name}! Redirecting...`);
        setTimeout(() => router.replace('/'), 800);
      }

    } catch (err) {
      setError('Cannot connect to server. Please verify network configuration.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSubmit();
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    setError('');
    setSuccess('');
    setPhone('');
    setName('');
  };

  return (
    <div className="relative z-10 w-full max-w-sm mx-auto touch-manipulation">
      {/* Logo */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-green-600 mb-4 shadow-lg shadow-green-900/50">
          <span className="text-2xl">🍽️</span>
        </div>
        <h1 className="text-3xl font-bold text-white tracking-tight">Foodzone</h1>
        <p className="text-slate-500 text-sm mt-1">Restaurant Order System</p>
        
        {tableNumber && (
          <div className="mt-3 inline-flex items-center gap-2 bg-green-600/20 border border-green-600/30 rounded-full px-4 py-1.5 animate-bounce">
            <span className="text-green-400 text-xs font-bold uppercase tracking-widest">
              📍 Table {tableNumber}
            </span>
          </div>
        )}
      </div>

      {/* Card Form */}
      <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-6 shadow-2xl">
        {/* Tabs */}
        <div className="flex bg-[#0f0f0f] rounded-xl p-1 mb-6">
          {(['login', 'signup'] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => switchMode(m)}
              className={`flex-1 min-h-[44px] py-2 rounded-lg text-sm font-semibold transition-all duration-200 capitalize ${
                mode === m
                  ? 'bg-green-600 text-white shadow-md'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="mb-5">
          <h2 className="text-white text-lg font-semibold">
            {mode === 'login' ? 'Welcome back' : 'Create account'}
          </h2>
          <p className="text-slate-500 text-xs mt-0.5">
            {mode === 'login'
              ? 'Enter your registered phone number to continue.'
              : 'Register with your name and phone number.'}
          </p>
        </div>

        {/* Name Input — signup only */}
        {mode === 'signup' && (
          <div className="mb-4">
            <label className="block text-slate-400 text-xs font-semibold uppercase tracking-widest mb-2">
              Full Name
            </label>
            <input
              type="text"
              placeholder="Eg: Arjun Kumar"
              value={name}
              onChange={handleNameChange}
              onKeyDown={handleKeyDown}
              className="w-full bg-[#0f0f0f] border border-white/10 rounded-xl px-4 py-3 text-white text-sm font-semibold placeholder:text-slate-600 placeholder:font-normal focus:outline-none focus:border-green-500 transition-colors"
            />
          </div>
        )}

        {/* Phone Input */}
        <div className="mb-4">
          <label className="block text-slate-400 text-xs font-semibold uppercase tracking-widest mb-2">
            Phone Number
          </label>
          <div className="flex items-center bg-[#0f0f0f] border border-white/10 rounded-xl overflow-hidden focus-within:border-green-500 transition-colors">
            <span className="px-3 text-slate-500 text-sm font-bold border-r border-white/10 py-3 select-none">+91</span>
            <input
              type="tel"
              inputMode="numeric"
              placeholder="98765 43210"
              value={phone}
              onChange={handlePhoneChange}
              onKeyDown={handleKeyDown}
              maxLength={10}
              className="flex-1 bg-transparent px-3 py-3 text-white text-base font-semibold placeholder:text-slate-600 placeholder:font-normal focus:outline-none tracking-widest"
            />
            {phone.length === 10 && <span className="px-3 text-green-500 text-lg">✓</span>}
          </div>
        </div>

        {error && (
          <div className="mb-4 px-3 py-2.5 bg-red-500/10 border border-red-500/30 rounded-lg">
            <p className="text-red-400 text-xs font-medium">{error}</p>
          </div>
        )}
        {success && (
          <div className="mb-4 px-3 py-2.5 bg-green-500/10 border border-green-500/30 rounded-lg">
            <p className="text-green-400 text-xs font-medium">{success}</p>
          </div>
        )}

        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading || phone.length !== 10 || (mode === 'signup' && name.trim().length < 2)}
          className="w-full min-h-[48px] bg-green-600 hover:bg-green-500 disabled:bg-slate-700 disabled:text-slate-500 text-white font-bold py-3.5 rounded-xl transition-all duration-200 active:scale-95 flex items-center justify-center gap-2 text-sm shadow-lg shadow-green-900/30"
        >
          {loading ? (
            <>
              <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
              </svg>
              {mode === 'login' ? 'Verifying...' : 'Registering...'}
            </>
          ) : (
            mode === 'login' ? 'Login →' : 'Create Account →'
          )}
        </button>

        <p className="text-center text-slate-600 text-xs mt-4">
          {mode === 'login' ? (
            <>New here?{' '}
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="text-green-500 hover:text-green-400 font-semibold min-h-[44px] min-w-[44px] inline-flex items-center justify-center px-1 -mx-1"
              >
                Sign up
              </button>
            </>
          ) : (
            <>Already registered?{' '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="text-green-500 hover:text-green-400 font-semibold min-h-[44px] min-w-[44px] inline-flex items-center justify-center px-1 -mx-1"
              >
                Login
              </button>
            </>
          )}
        </p>
      </div>

      <p className="text-center text-slate-700 text-xs mt-6">Foodzone © {new Date().getFullYear()}</p>
    </div>
  );
}

export default function AuthPage() {
  return (
    <div
      style={{ fontFamily: "'Georgia', serif" }}
      className="min-h-dvh min-h-[100dvh] bg-[#0f0f0f] flex items-center justify-center px-4 py-8 relative overflow-x-hidden"
    >
      {/* Decorative layers must not capture taps (fixes mobile “dead” controls) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
          backgroundSize: "32px 32px",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(100vw,500px)] h-[min(100vw,500px)] max-w-[500px] max-h-[500px] rounded-full bg-green-900/20 blur-[120px]"
      />

      <Suspense
        fallback={
          <div className="relative z-10 text-center text-slate-400 flex flex-col items-center gap-2">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500" />
            <p className="text-sm">Initializing Secure Interface...</p>
          </div>
        }
      >
        <AuthFormContent />
      </Suspense>
    </div>
  );
}