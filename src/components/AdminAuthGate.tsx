'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Lock, ArrowLeft } from 'lucide-react';
import { DashboardApp } from './DashboardApp';

export function AdminAuthGate() {
  const [ready, setReady] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data: { authenticated?: boolean }) => {
        if (active) {
          setAuthenticated(Boolean(data.authenticated));
        }
      })
      .catch(() => {
        if (active) setAuthenticated(false);
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      if (res.ok) {
        setAuthenticated(true);
        setPassword('');
      } else {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error || 'Tên đăng nhập hoặc mật khẩu không đúng');
      }
    } catch {
      setError('Không thể kết nối tới máy chủ xác thực');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setAuthenticated(false);
    setUsername('');
    setPassword('');
  };

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#f6f7f9] flex items-center justify-center p-4">
        <div className="text-sm text-slate-500">Đang kiểm tra phiên đăng nhập...</div>
      </div>
    );
  }

  if (authenticated) {
    return <DashboardApp onLogout={handleLogout} />;
  }

  return (
    <div className="min-h-screen bg-[#f6f7f9] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-6 py-5 bg-[#0f2438] text-white flex items-center gap-3.5">
          <img
            src="/images/logo-phu-tho.png"
            alt="Logo Phường Phú Thọ"
            className="w-10 h-10 object-contain shrink-0"
          />
          <div>
            <div className="text-base font-semibold">Phú Thọ Smart</div>
            <div className="text-xs text-slate-300">
              Đăng nhập hệ thống quản trị
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="admin-user"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Tên đăng nhập
            </label>
            <input
              id="admin-user"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Nhập tên đăng nhập"
              autoComplete="username"
              required
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f4c81]/25"
            />
          </div>

          <div>
            <label
              htmlFor="admin-pass"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Mật khẩu
            </label>
            <input
              id="admin-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              autoComplete="current-password"
              required
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f4c81]/25"
            />
          </div>

          {error && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0f4c81] hover:bg-[#0c3c66] rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
          >
            <Lock className="w-4 h-4" strokeWidth={1.5} />
            {submitting ? 'Đang xác thực...' : 'Đăng nhập'}
          </button>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
              Màn hình TV
            </Link>
            <span>UBND Phường Phú Thọ</span>
          </div>
        </form>
      </div>
    </div>
  );
}
