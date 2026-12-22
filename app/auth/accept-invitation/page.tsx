
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AcceptInvitationPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [validSession, setValidSession] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function checkInvitation() {
      const { data, error } = await supabase.auth.getSession();

      if (error || !data.session) {
        setMessage(
          "This invitation link is invalid or has expired. Please contact your BTDMS administrator."
        );
        setLoading(false);
        return;
      }

      setValidSession(true);
      setLoading(false);
    }

    checkInvitation();
  }, []);

  async function handleSetPassword(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");

    if (password.length < 8) {
      setMessage("Your password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("The passwords do not match.");
      return;
    }

    setSaving(true);

    const { error } = await supabase.auth.updateUser({
      password,
    });

    if (error) {
      setMessage(error.message);
      setSaving(false);
      return;
    }

    setMessage("Your password has been set successfully. Redirecting to BTDMS...");
    router.push("/");
  }

  if (loading) {
    return <main style={{ padding: 40 }}>Checking invitation...</main>;
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: 20,
        background: "#f4f6f8",
      }}
    >
      <form
        onSubmit={handleSetPassword}
        style={{
          width: "100%",
          maxWidth: 420,
          background: "#ffffff",
          padding: 30,
          borderRadius: 10,
          boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
        }}
      >
        <h1 style={{ fontSize: 24, marginBottom: 10 }}>
          Set Your BTDMS Password
        </h1>

        <p style={{ color: "#555", marginBottom: 24 }}>
          Create a password to activate your BTDMS account.
        </p>

        {!validSession ? (
          <p style={{ color: "red" }}>{message}</p>
        ) : (
          <>
            <label>New Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              style={{
                width: "100%",
                padding: 12,
                marginTop: 8,
                marginBottom: 18,
                border: "1px solid #ccc",
                borderRadius: 6,
              }}
            />

            <label>Confirm Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
              style={{
                width: "100%",
                padding: 12,
                marginTop: 8,
                marginBottom: 20,
                border: "1px solid #ccc",
                borderRadius: 6,
              }}
            />

            {message && (
              <p style={{ marginBottom: 16, color: "red" }}>{message}</p>
            )}

            <button
              type="submit"
              disabled={saving}
              style={{
                width: "100%",
                padding: 13,
                background: "#123b2a",
                color: "#ffffff",
                border: "none",
                borderRadius: 6,
                cursor: saving ? "not-allowed" : "pointer",
              }}
            >
              {saving ? "Saving..." : "Set Password"}
            </button>
          </>
        )}
      </form>
    </main>
  );
}
