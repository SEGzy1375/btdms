
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Department = {
  id: string;
  department_name: string;
};

type Staff = {
  id: string;
  staff_number: string;
  full_name: string;
  email: string;
  designation: string | null;
  department_id: string;
  is_active: boolean;
};

type StaffRecord = Staff & {
  department_name: string;
  role: string;
};

const roles = ["admin", "supervisor", "staff", "viewer"];

export default function StaffManagement() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [staff, setStaff] = useState<StaffRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    staff_number: "",
    full_name: "",
    email: "",
    designation: "",
    department_id: "",
    role: "staff",
  });

  async function loadData() {
    setLoading(true);
    setError("");

    const { data: departmentData, error: departmentError } =
      await supabase
        .from("departments")
        .select("id, department_name")
        .eq("is_active", true)
        .order("department_name");

    if (departmentError) {
      setError("Unable to load departments: " + departmentError.message);
      setLoading(false);
      return;
    }

    setDepartments(departmentData || []);

    const { data: staffData, error: staffError } = await supabase
      .from("staff_profiles")
      .select(
        "id, staff_number, full_name, email, designation, department_id, is_active"
      )
      .order("full_name");

    if (staffError) {
      setError("Unable to load staff: " + staffError.message);
      setLoading(false);
      return;
    }

    const { data: roleData, error: roleError } = await supabase
      .from("user_roles")
      .select("auth_user_id, role");

    if (roleError) {
      setError("Unable to load staff roles: " + roleError.message);
      setLoading(false);
      return;
    }

    const departmentMap = new Map(
      (departmentData || []).map((department) => [
        department.id,
        department.department_name,
      ])
    );

    const roleMap = new Map(
      (roleData || []).map((item) => [item.auth_user_id, item.role])
    );

    const { data: profilesWithAuth, error: authError } = await supabase
      .from("staff_profiles")
      .select("id, auth_user_id")
      .order("full_name");

    if (authError) {
      setError("Unable to load staff account details: " + authError.message);
      setLoading(false);
      return;
    }

    const authMap = new Map(
      (profilesWithAuth || []).map((item) => [item.id, item.auth_user_id])
    );

    const records: StaffRecord[] = (staffData || []).map((item) => {
      const authUserId = authMap.get(item.id);

      return {
        ...item,
        department_name:
          departmentMap.get(item.department_id) || "Unassigned",
        role: authUserId ? roleMap.get(authUserId) || "Not assigned" : "Pending",
      };
    });

    setStaff(records);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  function updateField(field: string, value: string) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError || !sessionData.session) {
        throw new Error("Your login session has expired. Please sign in again.");
      }

      const response = await fetch("/api/staff", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionData.session.access_token}`,
        },
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Staff registration failed.");
      }

      setMessage(result.message);
      setForm({
        staff_number: "",
        full_name: "",
        email: "",
        designation: "",
        department_id: "",
        role: "staff",
      });

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Staff Management
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Register staff, assign departments and manage organisational access.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-5 text-lg font-semibold text-slate-900">
          Register New Staff
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Staff Number *
              </label>
              <input
                required
                value={form.staff_number}
                onChange={(e) =>
                  updateField("staff_number", e.target.value)
                }
                className="w-full rounded-lg border border-slate-300 p-3"
                placeholder="e.g. EIB9586"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Full Name *
              </label>
              <input
                required
                value={form.full_name}
                onChange={(e) =>
                  updateField("full_name", e.target.value)
                }
                className="w-full rounded-lg border border-slate-300 p-3"
                placeholder="Enter full name"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Email Address *
              </label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3"
                placeholder="Enter staff email"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Designation
              </label>
              <input
                value={form.designation}
                onChange={(e) =>
                  updateField("designation", e.target.value)
                }
                className="w-full rounded-lg border border-slate-300 p-3"
                placeholder="Enter designation"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Department *
              </label>
              <select
                required
                value={form.department_id}
                onChange={(e) =>
                  updateField("department_id", e.target.value)
                }
                className="w-full rounded-lg border border-slate-300 p-3"
              >
                <option value="">Select Department</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.department_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Account Role *
              </label>
              <select
                required
                value={form.role}
                onChange={(e) => updateField("role", e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3"
              >
                {roles.map((role) => (
                  <option key={role} value={role}>
                    {role.charAt(0).toUpperCase() + role.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          {message && (
            <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-slate-900 px-6 py-3 font-medium text-white hover:bg-slate-700 disabled:opacity-50"
          >
            {saving ? "Sending Invitation..." : "Register Staff & Send Invitation"}
          </button>
        </form>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-slate-900">
            Registered Staff
          </h3>

          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">Loading staff records...</p>
        ) : staff.length === 0 ? (
          <p className="text-sm text-slate-500">
            No staff records found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead>
                <tr className="border-b bg-slate-50">
                  <th className="p-3">Staff Number</th>
                  <th className="p-3">Full Name</th>
                  <th className="p-3">Department</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>

              <tbody>
                {staff.map((item) => (
                  <tr key={item.id} className="border-b">
                    <td className="p-3">{item.staff_number}</td>
                    <td className="p-3">
                      <div className="font-medium">{item.full_name}</div>
                      <div className="text-xs text-slate-500">
                        {item.email}
                      </div>
                    </td>
                    <td className="p-3">{item.department_name}</td>
                    <td className="p-3 capitalize">{item.role}</td>
                    <td className="p-3">
                      {item.is_active ? "Active" : "Inactive"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
