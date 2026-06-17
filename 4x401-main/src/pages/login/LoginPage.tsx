import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ExternalLink, Shield, ChevronDown, ChevronUp, Lock } from 'lucide-react';

export function LoginPage() {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Admin form state
  const [adminUserId, setAdminUserId] = useState('');
  const [adminFullName, setAdminFullName] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [adminMobile, setAdminMobile] = useState('');
  const [adminError, setAdminError] = useState('');
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminSuccess, setAdminSuccess] = useState('');
  const [showAdminForm, setShowAdminForm] = useState(false);

  const { signIn, hasSuperAdmin, signupAdmin } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { error } = await signIn(userId, password);
      if (error) {
        setError(error.message);
      } else {
        navigate('/');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError('');
    setAdminSuccess('');

    if (adminPassword.length < 6) {
      setAdminError('Password must be at least 6 characters');
      return;
    }

    if (adminPassword !== adminConfirmPassword) {
      setAdminError('Passwords do not match');
      return;
    }

    if (adminUserId.length < 3) {
      setAdminError('User ID must be at least 3 characters');
      return;
    }

    if (!adminFullName.trim()) {
      setAdminError('Full name is required');
      return;
    }

    setAdminLoading(true);

    try {
      const { error } = await signupAdmin(adminUserId, adminFullName, adminPassword, adminMobile);
      if (error) {
        setAdminError(error);
      } else {
        setAdminSuccess('Super Admin account created! You can now sign in.');
        setAdminUserId('');
        setAdminFullName('');
        setAdminPassword('');
        setAdminConfirmPassword('');
        setAdminMobile('');
      }
    } finally {
      setAdminLoading(false);
    }
  };

  const openWebsite = () => {
    window.open('https://bawri-online.odoo.com/', '_blank');
  };

  const adminExists = hasSuperAdmin === true;

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4 dark:from-slate-900 dark:to-slate-800">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-border bg-card p-8 shadow-xl">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-xl bg-primary text-primary-foreground text-2xl font-bold">
              B
            </div>
            <h1 className="text-2xl font-bold">Bawri Online</h1>
            <p className="mt-1 text-sm text-muted-foreground">ERP + CRM + Distributor Network</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="User ID"
              placeholder="Enter your User ID"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              required
            />
            <Input
              label="Password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {error && (
              <div className="rounded-md bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" isLoading={loading}>
              Sign In
            </Button>
          </form>

          {/* Admin Creation Section - always visible, disabled when super_admin exists */}
          <div className="mt-6 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => !adminExists && setShowAdminForm(!showAdminForm)}
              disabled={adminExists}
              className={`flex w-full items-center justify-between rounded-lg p-3 text-sm font-medium transition-colors ${
                adminExists
                  ? 'cursor-not-allowed text-slate-400 dark:text-slate-500'
                  : 'text-amber-700 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-900/20'
              }`}
            >
              <span className="flex items-center gap-2">
                {adminExists ? (
                  <Lock className="h-4 w-4" />
                ) : (
                  <Shield className="h-4 w-4" />
                )}
                {adminExists ? 'Super Admin Already Created' : 'Create Super Admin Account'}
              </span>
              {adminExists ? null : showAdminForm ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {adminExists && (
              <p className="mt-2 text-center text-xs text-slate-400 dark:text-slate-500">
                A Super Admin account already exists. This option is disabled for security.
              </p>
            )}

            {showAdminForm && !adminExists && (
              <form onSubmit={handleAdminSubmit} className="mt-3 space-y-3 rounded-lg border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-800 dark:bg-amber-900/10">
                <p className="text-xs text-amber-700 dark:text-amber-400">
                  No Super Admin account found. Create one now to manage the system. This option will be disabled after the first admin is created.
                </p>

                <Input
                  label="User ID"
                  placeholder="Choose a User ID (e.g., admin001)"
                  value={adminUserId}
                  onChange={(e) => setAdminUserId(e.target.value)}
                  required
                />
                <Input
                  label="Full Name"
                  placeholder="Enter full name"
                  value={adminFullName}
                  onChange={(e) => setAdminFullName(e.target.value)}
                  required
                />
                <Input
                  label="Mobile"
                  placeholder="Enter mobile number"
                  value={adminMobile}
                  onChange={(e) => setAdminMobile(e.target.value)}
                />
                <Input
                  label="Password"
                  type="password"
                  placeholder="Choose a password (min 6 chars)"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  required
                />
                <Input
                  label="Confirm Password"
                  type="password"
                  placeholder="Confirm your password"
                  value={adminConfirmPassword}
                  onChange={(e) => setAdminConfirmPassword(e.target.value)}
                  required
                />

                {adminError && (
                  <div className="rounded-md bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                    {adminError}
                  </div>
                )}

                {adminSuccess && (
                  <div className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400">
                    {adminSuccess}
                  </div>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  className="w-full bg-amber-600 hover:bg-amber-700"
                  isLoading={adminLoading}
                >
                  Create Super Admin
                </Button>
              </form>
            )}
          </div>

          <div className="mt-6 border-t border-border pt-4">
            <button
              onClick={openWebsite}
              className="flex w-full items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground"
            >
              <ExternalLink className="h-4 w-4" />
              Visit Bawri Online Website
            </button>
          </div>

          <div className="mt-4 text-center text-xs text-muted-foreground">
            <p>Founder: Nitin Rathod</p>
            <p>WhatsApp: 8866934855</p>
          </div>
        </div>
      </div>
    </div>
  );
}
