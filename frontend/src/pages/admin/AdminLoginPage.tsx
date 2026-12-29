import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Lock, Loader2, Stethoscope } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { HospitalBackground } from '../../components/HospitalBackground';
import { SeoHead } from '../../components/SeoHead';

export const AdminLoginPage: React.FC = () => {
  const { admin, login } = useAdminAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (admin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      setSubmitting(true);
      await login(email.trim(), password);
      navigate('/admin/dashboard', { replace: true });
    } catch (err: any) {
      if (!err?.response) {
        setError('Unable to reach the authentication server. Please verify the backend is running.');
      } else {
        setError(err.response.data?.message || 'Invalid administrator credentials.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#F8FAFA]/35 px-4 py-12">
      <SeoHead title="Admin Login | Hardik Enterprises" description="Private admin portal." noindex />
      <HospitalBackground />
      <div className="medical-card relative z-10 w-full max-w-md p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#30B0C0] text-white">
            <Stethoscope className="h-6 w-6" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-[#243B3B]">
            Admin Portal Sign In
          </h1>
          <p className="mt-1 text-xs text-[#647878]">
            Hardik Enterprises Internal Management
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
              Administrator Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter administrator email"
              className="medical-input"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-[#243B3B]">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="medical-input"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full gap-2 py-3 font-semibold">
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing In...
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" />
                Sign In to Dashboard
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
