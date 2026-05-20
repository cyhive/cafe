"use client";
import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiUrl } from '@/lib/api';

type Step = 'details' | 'otp';

function AuthFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [step, setStep] = useState<Step>('details');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [tableNumber, setTableNumber] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  const API_BASE = typeof window !== 'undefined'
    ? `http://${window.location.hostname}:5001`
    : 'http://localhost:5001';

  useEffect(() => {
    const tableFromUrl = searchParams.get('table');
    if (tableFromUrl) {
      setTableNumber(tableFromUrl);
      sessionStorage.setItem('waiter_table', tableFromUrl);
    } else {
      const saved = sessionStorage.getItem('waiter_table');
      if (saved) setTableNumber(saved);
    }
    const savedPhone = sessionStorage.getItem('waiter_phone');
    if (savedPhone) router.replace('/');
  }, [searchParams, router]);

  // Countdown timer for resend OTP
  useEffect(() => {
    if (resendTimer <= 0) return;
    const interval = setInterval(() => setResendTimer(t => t - 1), 1000);
    return () => clearInterval(interval);
  }, [resendTimer]);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(val);
    setError('');
  };

  const handleOtpChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 6);
    setOtp(val);
    setError('');
  };

  // STEP 1: Send OTP
  const handleSendOtp = async () => {
    if (name.trim().length < 2) { setError('Please enter your full name.'); return; }
    if (phone.length !== 10) { setError('Please enter a valid 10-digit phone number.'); return; }

    setLoading(true);
    setError('');

    try {
      const res = await fetch(`${API_BASE}/api/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), phone }),
      });

      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Failed to send OTP.'); return; }

      setSuccess(`OTP sent to +91 ${phone.slice(0, 5)}XXXXX`);
      setStep('otp');
      setResendTimer(30); // 30 second cooldown
      setTimeout(() => setSuccess(''), 3000);

    } catch {
      setError('Cannot connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // STEP 2: Verify OTP
  const handleVerifyOtp = async () => {
    if (otp.length !== 6) { setError('Please enter the 6-digit OTP.'); return; }

    setLoading(true);
    setError('');

    try {
      const res = await fetch(`${API_BASE}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, otp }),
      });

      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Verification failed.'); return; }

      // ✅ Save session and redirect
      sessionStorage.setItem('waiter_phone', data.phone);
      sessionStorage.setItem('waiter_name', data.name);
      if (tableNumber) sessionStorage.setItem('waiter_table', tableNumber);

      setSuccess(`Welcome, ${data.name}! Redirecting...`);
      setTimeout(() => router.replace('/'), 800);

    } catch {
      setError('Cannot connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0) return;
    setOtp('');
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), phone }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Failed to resend OTP.'); return; }
      setSuccess('New OTP sent!');
      setResendTimer(30);
      setTimeout(() => setSuccess(''), 2000);
    } catch {
      setError('Cannot connect to server.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') step === 'details' ? handleSendOtp() : handleVerifyOtp();
  };

  return (
    <div className="relative z-10 w-full max-w-sm mx-auto">

      {/* Logo */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-green-600 mb-4 shadow-lg shadow-green-900/50">
          <span className="text-2xl">🍽️</span>
        </div>
        <h1 className="text-3xl font-bold text-white tracking-tight">Foodzone</h1>
        <p className="text-slate-500 text-sm mt-1">Restaurant Order System</p>

        {tableNumber && (
          <div className="mt-3 inline-flex items-center gap-2 bg-green-600/20 border border-green-600/30 rounded-full px-4 py-1.5">
            <span className="text-green-400 text-xs font-bold uppercase tracking-widest">
              📍 Table {tableNumber}
            </span>
          </div>
        )}
      </div>

      {/* Card */}
      <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-6 shadow-2xl">

        {/* Step indicator */}
        <div className="flex items-center gap-3 mb-6">
          <div className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-black transition-colors ${step === 'details' ? 'bg-green-600 text-white' : 'bg-green-600 text-white'}`}>
            {step === 'otp' ? '✓' : '1'}
          </div>
          <div className={`flex-1 h-0.5 transition-colors ${step === 'otp' ? 'bg-green-600' : 'bg-white/10'}`} />
          <div className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-black transition-colors ${step === 'otp' ? 'bg-green-600 text-white' : 'bg-white/10 text-slate-500'}`}>
            2
          </div>
        </div>

        {step === 'details' ? (
          <>
            <div className="mb-5">
              <h2 className="text-white text-lg font-semibold">Welcome!</h2>
              <p className="text-slate-500 text-xs mt-0.5">Enter your details to receive an OTP on your phone.</p>
            </div>

            {/* Name */}
            <div className="mb-4">
              <label className="block text-slate-400 text-xs font-semibold uppercase tracking-widest mb-2">Full Name</label>
              <input
                type="text"
                placeholder="Eg: Arjun Kumar"
                value={name}
                onChange={(e) => { setName(e.target.value); setError(''); }}
                onKeyDown={handleKeyDown}
                className="w-full bg-[#0f0f0f] border border-white/10 rounded-xl px-4 py-3 text-white text-sm font-semibold placeholder:text-slate-600 placeholder:font-normal focus:outline-none focus:border-green-500 transition-colors"
              />
            </div>

            {/* Phone */}
            <div className="mb-4">
              <label className="block text-slate-400 text-xs font-semibold uppercase tracking-widest mb-2">Phone Number</label>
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
          </>
        ) : (
          <>
            <div className="mb-5">
              <h2 className="text-white text-lg font-semibold">Enter OTP</h2>
              <p className="text-slate-500 text-xs mt-0.5">
                A 6-digit code was sent to <span className="text-green-400 font-semibold">+91 {phone}</span>
              </p>
            </div>

            {/* OTP input */}
            <div className="mb-4">
              <label className="block text-slate-400 text-xs font-semibold uppercase tracking-widest mb-2">6-Digit OTP</label>
              <input
                type="tel"
                inputMode="numeric"
                placeholder="● ● ● ● ● ●"
                value={otp}
                onChange={handleOtpChange}
                onKeyDown={handleKeyDown}
                maxLength={6}
                autoFocus
                className="w-full bg-[#0f0f0f] border border-white/10 rounded-xl px-4 py-4 text-white text-2xl font-black placeholder:text-slate-700 focus:outline-none focus:border-green-500 transition-colors text-center tracking-[0.5em]"
              />
            </div>

            {/* Resend */}
            <p className="text-center text-slate-600 text-xs mb-4">
              Didn't receive it?{' '}
              {resendTimer > 0 ? (
                <span className="text-slate-500">Resend in {resendTimer}s</span>
              ) : (
                <span onClick={handleResendOtp} className="text-green-500 hover:text-green-400 font-semibold cursor-pointer touch-manipulation">
                  Resend OTP
                </span>
              )}
            </p>

            {/* Change number */}
            <p className="text-center text-slate-600 text-xs mb-2">
              <span onClick={() => { setStep('details'); setOtp(''); setError(''); }} className="text-slate-400 hover:text-slate-300 cursor-pointer touch-manipulation">
                ← Change number
              </span>
            </p>
          </>
        )}

        {/* Error / Success */}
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

        {/* Submit button */}
        <button
          type="button"
          onClick={step === 'details' ? handleSendOtp : handleVerifyOtp}
          disabled={
            loading ||
            (step === 'details' && (name.trim().length < 2 || phone.length !== 10)) ||
            (step === 'otp' && otp.length !== 6)
          }
          className="w-full bg-green-600 hover:bg-green-500 disabled:bg-slate-700 disabled:text-slate-500 text-white font-bold py-4 rounded-xl transition-colors duration-200 flex items-center justify-center gap-2 text-sm shadow-lg shadow-green-900/30 touch-manipulation"
        >
          {loading ? (
            <>
              <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
              </svg>
              {step === 'details' ? 'Sending OTP...' : 'Verifying...'}
            </>
          ) : (
            step === 'details' ? 'Send OTP →' : 'Verify & Continue →'
          )}
        </button>
      </div>

      <p className="text-center text-slate-700 text-xs mt-6">Foodzone © {new Date().getFullYear()}</p>
    </div>
  );
}

export default function AuthPage() {
  return (
    <div
      style={{ fontFamily: "'Georgia', serif" }}
      className="min-h-[100dvh] bg-[#0f0f0f] flex items-center justify-center p-4 relative overflow-y-auto"
    >
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{
        backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
        backgroundSize: '32px 32px'
      }} />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-green-900/20 blur-[120px] pointer-events-none" />

      <Suspense fallback={
        <div className="text-center text-slate-400 flex flex-col items-center gap-2">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500"></div>
          <p className="text-sm">Loading...</p>
        </div>
      }>
        <AuthFormContent />
      </Suspense>
    </div>
  );
}