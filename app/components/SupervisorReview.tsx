"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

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
};

type Department = {
  id: string;
  department_name: string;
};

export default function SupervisorReview() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [comments, setComments] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function loadData() {
    setLoading(true);
    setMessage("");

    const { data: departmentData, error: departmentError } =
      await supabase
        .from("departments")
        .select("id, department_name")
        .order("department_name");

    if (departmentError) {
      setMessage("Unable to load departments: " + departmentError.message);
      setLoading(false);
      return;
    }

    setDepartments(departmentData ?? []);

    const { data, error } = await supabase
      .from("daily_activities")
      .select(
        "id, department_id, activity_date, activity_title, description, achievement, challenges, progress_status, status"
      )
      .eq("status", "submitted")
      .order("activity_date", { ascending: false });

    if (error) {
      setMessage("Unable to load submitted activities: " + error.message);
    } else {
      setActivities((data ?? []) as Activity[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function reviewActivity(
    activityId: string,
    decision: "approved" | "returned"
  ) {
    const reviewComment = comments[activityId] ?? "";

    if (decision === "returned" && !reviewComment.trim()) {
      setMessage("Please enter a comment before returning an activity.");
      return;
    }

    setReviewingId(activityId);
    setMessage("");

    const { error } = await supabase.rpc("btdms_review_daily_activity", {
      p_activity_id: activityId,
      p_decision: decision,
      p_comments: reviewComment.trim() || null,
    });

    if (error) {
      setMessage("Unable to review activity: " + error.message);
    } else {
      setMessage(
        decision === "approved"
          ? "Activity approved successfully."
          : "Activity returned successfully."
      );
      setComments((current) => {
        const updated = { ...current };
        delete updated[activityId];
        return updated;
      });
      await loadData();
    }

    setReviewingId(null);
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Supervisor Review
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Review and manage submitted departmental activities.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {message && (
        <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
          {message}
        </p>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-5 text-lg font-bold text-slate-900">
          Submitted Activities ({activities.length})
        </h3>

        {loading ? (
          <p className="text-sm text-slate-500">
            Loading submitted activities...
          </p>
        ) : activities.length === 0 ? (
          <p className="text-sm text-slate-500">
            There are no activities awaiting review.
          </p>
        ) : (
          <div className="space-y-5">
            {activities.map((activity) => (
              <article
                key={activity.id}
                className="rounded-lg border border-slate-200 p-5"
              >
                <p className="mb-1 text-xs font-semibold text-blue-700">
                  {departments.find(
                    (department) => department.id === activity.department_id
                  )?.department_name ?? "Department"}
                </p>

                <h4 className="font-semibold text-slate-900">
                  {activity.activity_title}
                </h4>

                <p className="mt-1 text-xs text-slate-500">
                  Activity Date: {activity.activity_date}
                </p>

                <p className="mt-4 whitespace-pre-wrap text-sm text-slate-700">
                  {activity.description}
                </p>

                {activity.achievement && (
                  <p className="mt-3 text-sm text-slate-600">
                    <strong>Achievements:</strong> {activity.achievement}
                  </p>
                )}

                {activity.challenges && (
                  <p className="mt-2 text-sm text-slate-600">
                    <strong>Challenges:</strong> {activity.challenges}
                  </p>
                )}

                <div className="mt-4">
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Review Comments
                  </label>

                  <textarea
                    rows={3}
                    value={comments[activity.id] ?? ""}
                    onChange={(e) =>
                      setComments((current) => ({
                        ...current,
                        [activity.id]: e.target.value,
                      }))
                    }
                    placeholder="Enter comments, especially when returning an activity..."
                    className="w-full rounded-lg border border-slate-300 px-4 py-3"
                  />
                </div>

                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    onClick={() =>
                      reviewActivity(activity.id, "approved")
                    }
                    disabled={reviewingId !== null}
                    className="rounded-lg bg-green-700 px-5 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50"
                  >
                    {reviewingId === activity.id
                      ? "Processing..."
                      : "Approve"}
                  </button>

                  <button
                    onClick={() =>
                      reviewActivity(activity.id, "returned")
                    }
                    disabled={reviewingId !== null}
                    className="rounded-lg bg-red-700 px-5 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                  >
                    Return Activity
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}