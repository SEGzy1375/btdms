
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Metrics = {
  total: number;
  submitted: number;
  approved: number;
  draft: number;
  returned: number;
};

export default function DashboardMetrics({ role }: { role: string }) {
  const [metrics, setMetrics] = useState<Metrics>({
    total: 0,
    submitted: 0,
    approved: 0,
    draft: 0,
    returned: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadMetrics() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("daily_activities")
      .select("status, progress_status");

    if (error) {
      setError("Unable to load dashboard metrics: " + error.message);
      setLoading(false);
      return;
    }

    const records = data ?? [];

    setMetrics({
      total: records.length,

      submitted: records.filter(
        (item) =>
          item.status === "submitted" &&
          item.progress_status !== "aborted"
      ).length,

      approved: records.filter(
        (item) =>
          item.status === "approved" &&
          item.progress_status !== "aborted"
      ).length,

      draft: records.filter(
        (item) =>
          item.status === "draft" &&
          item.progress_status !== "aborted"
      ).length,

      returned: records.filter(
        (item) =>
          item.status === "returned" ||
          item.progress_status === "aborted"
      ).length,
    });

    setLoading(false);
  }

  useEffect(() => {
    loadMetrics();
  }, []);

  const cards = [
    {
      label: "Total Activities",
      value: metrics.total,
      color: "text-slate-900",
    },
    {
      label: "Submitted",
      value: metrics.submitted,
      color: "text-blue-700",
    },
    {
      label: "Approved",
      value: metrics.approved,
      color: "text-green-700",
    },
    {
      label: "Returned",
      value: metrics.returned,
      color: "text-red-700",
    },
    {
      label: "Draft",
      value: metrics.draft,
      color: "text-amber-700",
    },
  ];

  return (
    <section className="mb-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Activity Overview
          </h2>
          <p className="text-sm text-slate-500">
            {role === "staff"
              ? "Your activity records"
              : "Departmental activity records"}
          </p>
        </div>

        <button
          onClick={loadMetrics}
          disabled={loading}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50 disabled:opacity-50"
        >
          {loading ? "Loading..." : "Refresh Metrics"}
        </button>
      </div>

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm font-medium text-slate-500">
              {card.label}
            </p>
            <p className={`mt-3 text-3xl font-bold ${card.color}`}>
              {loading ? "—" : card.value}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
