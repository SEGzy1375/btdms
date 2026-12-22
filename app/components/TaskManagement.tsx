
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Department = {
  id: string;
  department_name: string;
};

type Staff = {
  id: string;
  full_name: string;
  designation: string | null;
  department_code: string;
};

type Task = {
  id: string;
  title: string;
  description: string | null;
  department_id: string;
  assigned_to: string | null;
  assigned_date: string;
  due_date: string | null;
  status: string;
  created_at: string;
  updated_at: string;
};

const statusOptions = [
  { value: "todo", label: "Pending" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "aborted", label: "Aborted" },
  { value: "on_hold", label: "On Hold" },
];

export default function TaskManagement() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [assignedDate, setAssignedDate] = useState(
    new Date().toLocaleDateString("en-CA")
  );
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState("todo");

  async function loadData() {
    setLoading(true);
    setError("");

    const [departmentResult, staffResult, taskResult] = await Promise.all([
      supabase
        .from("departments")
        .select("id, department_name")
        .eq("is_active", true)
        .order("department_name"),

      supabase
        .from("staff_profiles")
        .select("id, full_name, designation, department_code")
        .eq("is_active", true)
        .order("full_name"),

      supabase
        .from("tasks")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    if (departmentResult.error || staffResult.error || taskResult.error) {
      setError(
        departmentResult.error?.message ||
        staffResult.error?.message ||
        taskResult.error?.message ||
        "Unable to load task records."
      );
    } else {
      setDepartments(departmentResult.data || []);
      setStaff(staffResult.data || []);
      setTasks(taskResult.data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  function resetForm() {
    setTitle("");
    setDescription("");
    setDepartmentId("");
    setAssignedTo("");
    setAssignedDate(new Date().toLocaleDateString("en-CA"));
    setDueDate("");
    setStatus("todo");
    setEditingId(null);
  }

  async function saveTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    const taskData = {
      title: title.trim(),
      description: description.trim() || null,
      department_id: departmentId,
      assigned_to: assignedTo || null,
      assigned_date: assignedDate,
      due_date: dueDate || null,
      status,
    };

    const result = editingId
      ? await supabase
          .from("tasks")
          .update(taskData)
          .eq("id", editingId)
      : await supabase
          .from("tasks")
          .insert(taskData);

    if (result.error) {
      setError(result.error.message);
    } else {
      setMessage(editingId ? "Task updated successfully." : "Task created successfully.");
      resetForm();
      await loadData();
    }

    setSaving(false);
  }

  function editTask(task: Task) {
    setEditingId(task.id);
    setTitle(task.title);
    setDescription(task.description || "");
    setDepartmentId(task.department_id);
    setAssignedTo(task.assigned_to || "");
    setAssignedDate(task.assigned_date);
    setDueDate(task.due_date || "");
    setStatus(task.status);
    setMessage("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteTask(id: string) {
    if (!window.confirm("Are you sure you want to delete this task?")) return;

    setError("");
    setMessage("");

    const { error: deleteError } = await supabase
      .from("tasks")
      .delete()
      .eq("id", id);

    if (deleteError) {
      setError(deleteError.message);
    } else {
      setMessage("Task deleted successfully.");
      await loadData();
    }
  }

  function departmentName(id: string) {
    return departments.find((department) => department.id === id)?.department_name || "Unknown";
  }

  function staffName(id: string | null) {
    if (!id) return "Not assigned";
    return staff.find((person) => person.id === id)?.full_name || "Unknown";
  }

  function statusLabel(value: string) {
    return statusOptions.find((option) => option.value === value)?.label || value;
  }

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Task Management</h2>
        <p className="text-sm text-slate-500">
          Create, assign and monitor departmental tasks.
        </p>
      </div>

      {message && (
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
          {message}
        </p>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <form onSubmit={saveTask} className="space-y-4 rounded-xl border bg-white p-5">
        <h3 className="font-semibold">
          {editingId ? "Edit Task" : "Create New Task"}
        </h3>

        <div>
          <label className="mb-1 block text-sm font-medium">Task Title *</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border p-3"
            placeholder="Enter task title"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Task Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border p-3"
            rows={3}
            placeholder="Describe the task"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">Department *</label>
            <select
              required
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="w-full rounded-lg border p-3"
            >
              <option value="">Select department</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.department_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Task Assignee (Optional)</label>
            <select
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="w-full rounded-lg border p-3"
            >
              <option value="">Not assigned</option>
              {staff.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.full_name} {person.designation ? `- ${person.designation}` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Assignment Date *</label>
            <input
              type="date"
              required
              value={assignedDate}
              onChange={(e) => setAssignedDate(e.target.value)}
              className="w-full rounded-lg border p-3"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Due Date</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              min={assignedDate}
              className="w-full rounded-lg border p-3"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Task Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-lg border p-3"
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-700 px-5 py-3 text-white disabled:opacity-50"
          >
            {saving ? "Saving..." : editingId ? "Update Task" : "Save Task"}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border px-5 py-3"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border bg-white">
        <div className="flex items-center justify-between p-5">
          <h3 className="font-semibold">Task Records</h3>
          <button onClick={loadData} className="rounded-lg border px-4 py-2 text-sm">
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="p-5 text-sm text-slate-500">Loading tasks...</p>
        ) : tasks.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">No tasks have been created yet.</p>
        ) : (
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="p-3">Task</th>
                <th className="p-3">Department</th>
                <th className="p-3">Assignee</th>
                <th className="p-3">Assignment Date</th>
                <th className="p-3">Due Date</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task) => (
                <tr key={task.id} className="border-t">
                  <td className="p-3">
                    <p className="font-medium">{task.title}</p>
                    <p className="text-xs text-slate-500">{task.description}</p>
                  </td>
                  <td className="p-3">{departmentName(task.department_id)}</td>
                  <td className="p-3">{staffName(task.assigned_to)}</td>
                  <td className="p-3">{task.assigned_date}</td>
                  <td className="p-3">{task.due_date || "Not set"}</td>
                  <td className="p-3">{statusLabel(task.status)}</td>
                  <td className="p-3">
                    <div className="flex gap-2">
                      <button
                        onClick={() => editTask(task)}
                        className="rounded border px-3 py-1"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => deleteTask(task.id)}
                        className="rounded border border-red-300 px-3 py-1 text-red-700"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
