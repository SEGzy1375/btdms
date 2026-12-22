
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Department = {
  id: string;
  department_name: string;
};

type Activity = {
  id: string;
  department_id: string;
  activity_date: string;
  activity_title: string;
  description: string;
  achievement: string | null;
  challenges: string | null;
  progress_status: string;
  status: string;
  submitted_at: string | null;
};

export default function DailyActivities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [departmentId, setDepartmentId] = useState("");
  const [progressStatus, setProgressStatus] = useState("pending");
  const [activityDate, setActivityDate] = useState(
    new Date().toLocaleDateString("en-CA")
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [achievement, setAchievement] = useState("");
  const [challenges, setChallenges] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function loadDepartments() {
    const { data, error } = await supabase
      .from("departments")
      .select("id, department_name")
      .eq("is_active", true)
      .order("department_name");

    if (error) {
      setMessage("Unable to load departments: " + error.message);
    } else {
      setDepartments(data ?? []);
    }
  }

  async function loadActivities() {
    setLoading(true);

    const { data, error } = await supabase
      .from("daily_activities")
      .select(
        "id, department_id, activity_date, activity_title, description, achievement, challenges, progress_status, status, submitted_at"
      )
      .order("activity_date", { ascending: false });

    if (error) {
      setMessage("Unable to load activities: " + error.message);
    } else {
      setActivities((data ?? []) as Activity[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadDepartments();
    loadActivities();
  }, []);

  async function saveActivity(submitForReview: boolean) {
    if (
      !departmentId ||
      !title.trim() ||
      !description.trim() ||
      !activityDate
    ) {
      setMessage(
        "Please select a department and enter the activity date, title and description."
      );
      return;
    }

    setSaving(true);
    setMessage("");

    const { data: staffId, error: staffError } = await supabase.rpc(
      "btdms_current_staff_id"
    );

    if (staffError || !staffId) {
      setMessage("Unable to verify your staff profile. Please sign in again.");
      setSaving(false);
      return;
    }

    const { data, error } = await supabase
      .from("daily_activities")
      .insert({
        staff_id: staffId,
        department_id: departmentId,
        activity_date: activityDate,
        activity_title: title.trim(),
        description: description.trim(),
        achievement: achievement.trim() || null,
        challenges: challenges.trim() || null,
        progress_status: progressStatus,
        status: "draft",
      })
      .select("id")
      .single();

    if (error || !data) {
      setMessage(
        "Unable to save activity: " + (error?.message ?? "Unknown error")
      );
      setSaving(false);
      return;
    }

    if (submitForReview) {
      const { error: submitError } = await supabase.rpc(
        "btdms_submit_daily_activity",
        { p_activity_id: data.id }
      );

      if (submitError) {
        setMessage(
          "Activity saved as a draft, but submission failed: " +
            submitError.message
        );
        await loadActivities();
        setSaving(false);
        return;
      }
    }

    setMessage(
      submitForReview
        ? "Activity submitted successfully for review."
        : "Activity saved successfully as a draft."
    );

    setDepartmentId("");
    setProgressStatus("pending");
    setTitle("");
    setDescription("");
    setAchievement("");
    setChallenges("");
    setActivityDate(new Date().toLocaleDateString("en-CA"));

    await loadActivities();
    setSaving(false);
  }
async function updateProgress(activityId: string, newStatus: string) {
  setMessage("");

  const { error } = await supabase.rpc(
    "btdms_update_activity_progress",
    {
      p_activity_id: activityId,
      p_progress_status: newStatus,
    }
  );

  if (error) {
    setMessage("Unable to update progress: " + error.message);
  } else {
    setMessage("Activity progress updated successfully.");
    await loadActivities();
  }
}
  const reviewStatusStyle = (status: string) => {
    switch (status) {
      case "approved":
        return "bg-green-100 text-green-800";
      case "submitted":
        return "bg-blue-100 text-blue-800";
      case "returned":
        return "bg-amber-100 text-amber-800";
      default:
        return "bg-slate-100 text-slate-700";
    }
  };

  const progressStatusStyle = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "in_progress":
        return "bg-blue-100 text-blue-800";
      case "aborted":
        return "bg-red-100 text-red-800";
      default:
        return "bg-amber-100 text-amber-800";
    }
  };

  const progressLabel = (status: string) => {
    switch (status) {
      case "in_progress":
        return "In Progress";
      case "completed":
        return "Completed";
      case "aborted":
        return "Aborted";
      default:
        return "Pending";
    }
  };

  return (
    <div className="space-y-7">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Daily Activities
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          Record daily activities on behalf of the registered departments.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-5 text-lg font-bold text-slate-900">
          Record New Activity
        </h3>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveActivity(false);
          }}
          className="space-y-5"
        >
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Department
            </label>
            <select
              required
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-3"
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
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Activity Date
            </label>
            <input
              type="date"
              required
              value={activityDate}
              onChange={(e) => setActivityDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-3"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Activity Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter activity title"
              className="w-full rounded-lg border border-slate-300 px-4 py-3"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Activity Description
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the work carried out..."
              className="w-full rounded-lg border border-slate-300 px-4 py-3"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Work Progress Status
            </label>
            <select
              required
              value={progressStatus}
              onChange={(e) => setProgressStatus(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-3"
            >
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="aborted">Aborted</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Achievements
            </label>
            <textarea
              rows={3}
              value={achievement}
              onChange={(e) => setAchievement(e.target.value)}
              placeholder="Record the results or achievements..."
              className="w-full rounded-lg border border-slate-300 px-4 py-3"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Challenges Encountered
            </label>
            <textarea
              rows={3}
              value={challenges}
              onChange={(e) => setChallenges(e.target.value)}
              placeholder="Record any challenges encountered..."
              className="w-full rounded-lg border border-slate-300 px-4 py-3"
            />
          </div>

          {message && (
            <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
              {message}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving || departments.length === 0}
              className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save as Draft"}
            </button>

            <button
              type="button"
              disabled={saving || departments.length === 0}
              onClick={() => saveActivity(true)}
              className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {saving ? "Processing..." : "Submit for Review"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-slate-900">
            Activity History
          </h3>
          <button
            onClick={loadActivities}
            disabled={loading}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">Loading activities...</p>
        ) : activities.length === 0 ? (
          <p className="text-sm text-slate-500">
            No activities have been recorded yet.
          </p>
        ) : (
          <div className="space-y-4">
            {activities.map((activity) => (
              <article
                key={activity.id}
                className="rounded-lg border border-slate-200 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="mb-1 text-xs font-semibold text-blue-700">
                      {departments.find(
                        (department) =>
                          department.id === activity.department_id
                      )?.department_name ?? "Department"}
                    </p>
                    <h4 className="font-semibold text-slate-900">
                      {activity.activity_title}
                    </h4>
                    <p className="mt-1 text-xs text-slate-500">
                      {activity.activity_date}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${progressStatusStyle(activity.progress_status)}`}
                    >
                      {progressLabel(activity.progress_status)}
                    </span>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${reviewStatusStyle(activity.status)}`}
                    >
                      {activity.status}
                    </span>
                  </div>
                </div>

                <p className="mt-3 whitespace-pre-wrap text-sm text-slate-600">
                  {activity.description}
                </p>

                {activity.achievement && (
                  <p className="mt-3 text-sm text-slate-600">
                    <strong>Achievements:</strong> {activity.achievement}
                  </p>
                )}
<div className="mt-4 flex flex-wrap items-center gap-3">
  <select
    value={activity.progress_status}
    onChange={(e) =>
      updateProgress(activity.id, e.target.value)
    }
    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
  >
    <option value="pending">Pending</option>
    <option value="in_progress">In Progress</option>
    <option value="completed">Completed</option>
    <option value="aborted">Aborted</option>
  </select>
  <span className="text-xs text-slate-500">
    Select a new progress status to update this activity.
  </span>
</div>
                {activity.challenges && (
                  <p className="mt-2 text-sm text-slate-600">
                    <strong>Challenges:</strong> {activity.challenges}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}