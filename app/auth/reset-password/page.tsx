
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function ResetPassword() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [sessionReady, setSessionReady] = useState(false);
  const [updated, setUpdated] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSessionReady(!!data.session);
      setChecking(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
          setSessionReady(!!session);
        }
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  async function handleReset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("The passwords do not match.");
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setMessage(error.message);
    } else {
      setUpdated(true);
      setPassword("");
      setConfirmPassword("");
      setMessage("Your password has been updated successfully.");
    }

    setLoading(false);
  }

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        Checking password recovery session...
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 p-5">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <h1 className="text-3xl font-bold text-slate-900">BRIECH UAS</h1>

        <p className="mt-2 text-sm text-blue-700">
          TASK & DATA MANAGEMENT SYSTEM
        </p>

        <h2 className="mt-8 text-xl font-bold text-slate-800">
          Reset Password
        </h2>

        {updated ? (
          <>
            <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">
              {message}
            </p>
            <Link href="/" className="mt-6 block rounded-lg bg-blue-700 px-5 py-3 text-center font-semibold text-white">
              Return to Staff Login
            </Link>
          </>
        ) : !sessionReady ? (
          <>
            <p className="mt-4 text-sm text-red-700">
              No valid password recovery session was found. Please request a
              fresh password recovery email and open its latest link.
            </p>
            <Link href="/" className="mt-6 block text-center font-medium text-blue-700 hover:underline">
              Return to Staff Login
            </Link>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm text-slate-500">
              Enter and confirm your new password.
            </p>

            <form onSubmit={handleReset} className="mt-6 space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-4 py-3"
                  placeholder="Enter new password"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-4 py-3"
                  placeholder="Confirm new password"
                />
              </div>

              {message && (
                <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {loading ? "Updating..." : "Update Password"}
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
