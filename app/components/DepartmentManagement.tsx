
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Department = {
  id: string;
  department_name: string;
  is_active: boolean;
};

export default function DepartmentManagement() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [departmentName, setDepartmentName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function loadDepartments() {
    setLoading(true);

    const { data, error } = await supabase
      .from("departments")
      .select("id, department_name, is_active")
      .order("department_name");

    if (error) {
      setMessage("Unable to load departments: " + error.message);
    } else {
      setDepartments((data ?? []) as Department[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadDepartments();
  }, []);

  async function saveDepartment() {
    const name = departmentName.trim();

    if (!name) {
      setMessage("Please enter a department name.");
      return;
    }

    setSaving(true);
    setMessage("");

    const result = editingId
      ? await supabase
          .from("departments")
          .update({
            department_name: name,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editingId)
      : await supabase
          .from("departments")
          .insert({ department_name: name });

    if (result.error) {
      setMessage("Unable to save department: " + result.error.message);
    } else {
      setMessage(
        editingId
          ? "Department updated successfully."
          : "Department added successfully."
      );
      setDepartmentName("");
      setEditingId(null);
      await loadDepartments();
    }

    setSaving(false);
  }

  function startEditing(department: Department) {
    setEditingId(department.id);
    setDepartmentName(department.department_name);
    setMenuId(null);
    setMessage("");
  }

  async function deleteDepartment(department: Department) {
    const confirmed = window.confirm(
      `Delete "${department.department_name}"? If it has existing activity records, deletion may be blocked.`
    );

    if (!confirmed) return;

    setMenuId(null);
    setMessage("");

    const { error } = await supabase
      .from("departments")
      .delete()
      .eq("id", department.id);

    if (error) {
      setMessage(
        "Department could not be deleted. It may have linked records. You can deactivate it instead. Details: " +
          error.message
      );
    } else {
      setMessage("Department deleted successfully.");
      if (editingId === department.id) {
        setEditingId(null);
        setDepartmentName("");
      }
      await loadDepartments();
    }
  }

  async function toggleDepartment(department: Department) {
    const action = department.is_active ? "deactivate" : "activate";

    if (
      !window.confirm(
        `Are you sure you want to ${action} "${department.department_name}"?`
      )
    ) {
      return;
    }

    setMenuId(null);

    const { error } = await supabase
      .from("departments")
      .update({
        is_active: !department.is_active,
        updated_at: new Date().toISOString(),
      })
      .eq("id", department.id);

    if (error) {
      setMessage("Unable to update department: " + error.message);
    } else {
      setMessage(`Department ${action}d successfully.`);
      await loadDepartments();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Department Management
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          Manage departments registered in BTDMS.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-lg font-bold text-slate-900">
          {editingId ? "Edit Department" : "Add New Department"}
        </h3>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={departmentName}
            onChange={(e) => setDepartmentName(e.target.value)}
            placeholder="Enter department name"
            className="flex-1 rounded-lg border border-slate-300 px-4 py-3"
          />

          <button
            onClick={saveDepartment}
            disabled={saving}
            className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {saving
              ? "Saving..."
              : editingId
                ? "Update Department"
                : "Add Department"}
          </button>

          {editingId && (
            <button
              onClick={() => {
                setEditingId(null);
                setDepartmentName("");
                setMessage("");
              }}
              className="rounded-lg border border-slate-300 px-5 py-3"
            >
              Cancel
            </button>
          )}
        </div>
      </section>

      {message && (
        <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
          {message}
        </p>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Registered Departments
            </h3>
            <p className="text-sm text-slate-500">
              {departments.length} departments registered
            </p>
          </div>

          <button
            onClick={loadDepartments}
            disabled={loading}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">Loading departments...</p>
        ) : departments.length === 0 ? (
          <p className="text-sm text-slate-500">
            No departments found.
          </p>
        ) : (
          <div className="divide-y divide-slate-200">
            {departments.map((department, index) => (
              <div
                key={department.id}
                className="flex flex-wrap items-center justify-between gap-3 py-4"
              >
                <div className="flex items-center gap-3">
                  <span className="text-sm text-slate-400">
                    {index + 1}.
                  </span>
                  <div>
                    <p className="font-medium text-slate-800">
                      {department.department_name}
                    </p>
                    <span
                      className={`text-xs font-medium ${
                        department.is_active
                          ? "text-green-700"
                          : "text-red-700"
                      }`}
                    >
                      {department.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>

                <div className="relative">
                  <button
                    onClick={() =>
                      setMenuId(
                        menuId === department.id ? null : department.id
                      )
                    }
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50"
                  >
                    Actions ▾
                  </button>

                  {menuId === department.id && (
                    <div className="absolute right-0 z-10 mt-2 w-44 rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                      <button
                        onClick={() => startEditing(department)}
                        className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-50"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => toggleDepartment(department)}
                        className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-50"
                      >
                        {department.is_active ? "Deactivate" : "Activate"}
                      </button>

                      <button
                        onClick={() => deleteDepartment(department)}
                        className="block w-full px-4 py-2 text-left text-sm text-red-700 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
