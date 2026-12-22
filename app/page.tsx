
"use client";
import TaskManagement from "./components/TaskManagement";
import DepartmentManagement from "./components/DepartmentManagement";
import DashboardMetrics from "./components/DashboardMetrics";
import StaffManagement from "./components/StaffManagement";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type StaffAccess = {
  full_name: string;
  staff_number: string;
  email: string;
  designation: string | null;
  department_id: string;
  department_name: string;
  role: string;
};
const modules = [
  { name: "Dashboard", icon: "▦" },
  { name: "Task Management", icon: "☑" },
  { name: "Weekly Reports", icon: "📊" },
  { name: "Data Collection", icon: "⌖" },
  { name: "Project Management", icon: "▣" },
  { name: "Document Repository", icon: "▤" },
  { name: "Reports & Analytics", icon: "▥" },
];


export default function Home() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [access, setAccess] = useState<StaffAccess | null>(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [message, setMessage] = useState("");
  const [activeModule, setActiveModule] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function verifyAccess() {
    setChecking(true);

    const { data, error } = await supabase.rpc("btdms_get_my_access_v2");

    if (error || !data || data.length === 0) {
      await supabase.auth.signOut();
      setAccess(null);
      setMessage(
        "Access denied. Your account is not authorised for BTDMS."
      );
    } else {
      setAccess(data[0] as StaffAccess);
      setMessage("");
    }

    setChecking(false);
  }

  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      const { data } = await supabase.auth.getSession();

      if (!mounted) return;

      if (data.session) {
        await verifyAccess();
      } else {
        setChecking(false);
      }
    }

    checkSession();

    return () => {
      mounted = false;
    };
  }, []);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    await verifyAccess();
    setLoading(false);
  }

  async function handleForgotPassword() {
    if (!email) {
      setMessage("Please enter your email address first.");
      return;
    }

    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });

    setMessage(
      error
        ? error.message
        : "Password recovery email sent. Please check your inbox."
    );

    setLoading(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setAccess(null);
    setPassword("");
    setMessage("You have signed out.");
  }

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        Checking your BTDMS access...
      </main>
    );
  }

  if (access) {
   const visibleModules =
  access.role === "admin"
    ? [
        ...modules,
        { name: "Department Management", icon: "▦" },
        { name: "Staff Management", icon: "♙" },
        { name: "Settings", icon: "⚙" },
      ]
    : modules;

    return (
      <main className="min-h-screen bg-slate-100 text-slate-800">
        {sidebarOpen && (
          <button
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-slate-950 text-white transition-transform duration-200 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          } lg:translate-x-0`}
        >
          <div className="border-b border-slate-800 px-6 py-6">
            <h1 className="text-2xl font-bold tracking-wide">BRIECH UAS</h1>
            <p className="mt-1 text-xs tracking-widest text-blue-300">
              TASK & DATA MANAGEMENT
            </p>
            <div className="mt-4 inline-block rounded bg-blue-700 px-3 py-1 text-xs font-bold">
              BTDMS
            </div>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
            <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Workspace
            </p>

            {visibleModules.map((item) => (
              <button
                key={item.name}
                onClick={() => {
                  setActiveModule(item.name);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-medium transition ${
                  activeModule === item.name
                    ? "bg-blue-700 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <span className="w-5 text-center text-lg">{item.icon}</span>
                {item.name}
              </button>
            ))}
          </nav>

          <div className="border-t border-slate-800 p-4">
            <p className="truncate text-sm font-semibold">{access.full_name}</p>
            <p className="mt-1 text-xs text-slate-400">
              {access.role.toUpperCase()}
            </p>
            <button
              onClick={handleLogout}
              className="mt-4 w-full rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-red-700 hover:text-white"
            >
              Sign Out
            </button>
          </div>
        </aside>

        <div className="min-h-screen lg:ml-64">
          <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 shadow-sm">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg p-2 text-xl hover:bg-slate-100 lg:hidden"
                aria-label="Open navigation"
              >
                ☰
              </button>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {activeModule}
                </h2>
                <p className="hidden text-xs text-slate-500 sm:block">
                  Briech UAS | {access.department_name}
                </p>
              </div>
            </div>

            <div className="text-right">
              <p className="text-sm font-semibold text-slate-800">
                {access.full_name}
              </p>
              <p className="text-xs text-slate-500">
                {access.staff_number}
              </p>
            </div>
          </header>

          <section className="p-5 md:p-8">
            {activeModule === "Dashboard" ? (
              <>
                <div className="mb-7">
                  <h1 className="text-2xl font-bold text-slate-900">
                    Welcome, {access.full_name}.
                  </h1>
                  <p className="mt-2 text-sm text-slate-500">
                    Your departmental workspace and activity overview.
                  </p>
                </div>

                <DashboardMetrics role={access.role} />
<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {visibleModules
                    .filter((item) => item.name !== "Dashboard")
                    .map((item) => (
                      <button
                        key={item.name}
                        onClick={() => setActiveModule(item.name)}
                        className="rounded-xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:border-blue-400 hover:shadow-md"
                      >
                        <span className="text-2xl text-blue-700">
                          {item.icon}
                        </span>
                        <h3 className="mt-4 font-bold text-slate-800">
                          {item.name}
                        </h3>
                        <p className="mt-2 text-sm text-slate-500">
                          Open module workspace
                        </p>
                      </button>
                    ))}
                </div>

                <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="font-bold text-slate-900">
                    Staff Information
                  </h3>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <p><strong>Full Name:</strong> {access.full_name}</p>
                    <p><strong>Staff Number:</strong> {access.staff_number}</p>
                    <p><strong>Email:</strong> {access.email}</p>
                    <p><strong>Designation:</strong> {access.designation}</p>
                    <p><strong>Department:</strong> {access.department_name}</p>
                    <p><strong>Role:</strong> {access.role.toUpperCase()}</p>
                  </div>
               </section>
              </>
) : activeModule === "Task Management" ? (
  <TaskManagement />
) : activeModule === "Department Management" ? (
  <DepartmentManagement />
) : activeModule === "Staff Management" ? (
  <StaffManagement />
) : (
              <section className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
                <h1 className="text-xl font-bold text-slate-900">
                  {activeModule}
                </h1>
                <p className="mt-3 text-sm text-slate-600">
                  This module has been added to the BTDMS navigation.
                  Its functions and data workflows will be implemented next.
                </p>
                <p className="mt-4 text-xs text-slate-400">
                  Module implementation pending.
                </p>
                <button
                  onClick={() => setActiveModule("Dashboard")}
                  className="mt-6 rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  Return to Dashboard
                </button>
              </section>
            )}
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 p-5">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-slate-900">BRIECH UAS</h1>
          <p className="mt-2 text-sm font-medium text-blue-700">
            TASK & DATA MANAGEMENT SYSTEM
          </p>
          <div className="mx-auto mt-5 w-fit rounded-md bg-blue-50 px-5 py-2 text-sm font-bold text-blue-800">
            BTDMS
          </div>
        </div>

        <h2 className="text-xl font-bold text-slate-800">Staff Login</h2>
        <p className="mt-2 text-sm text-slate-500">
          Sign in with your authorised BTDMS account.
        </p>

        <form onSubmit={handleLogin} className="mt-7 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your registered email"
              className="w-full rounded-lg border border-slate-300 px-4 py-3"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-lg border border-slate-300 px-4 py-3"
            />
          </div>

          <div className="text-right">
            <button
              type="button"
              onClick={handleForgotPassword}
              disabled={loading}
              className="text-sm font-medium text-blue-700 hover:underline"
            >
              Forgot Password?
            </button>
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
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="mt-7 text-center text-xs text-slate-400">
          Access restricted to authorised Briech UAS personnel.
        </p>
      </div>
    </main>
  );
}
