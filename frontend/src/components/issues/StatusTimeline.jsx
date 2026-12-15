import React from "react";
import { Check, Clock, AlertTriangle, ArrowRight, XCircle, RotateCcw } from "lucide-react";
import StatusBadge from "../common/StatusBadge";

const LIFECYCLE_STEPS = [
  { key: "REPORTED", label: "Reported" },
  { key: "VERIFIED", label: "Verified" },
  { key: "ESCALATED", label: "Escalated" },
  { key: "IN_PROGRESS", label: "In Progress" },
  { key: "RESOLVED", label: "Resolved" },
];

const getStepIndex = (status) => {
  switch (status) {
    case "REPORTED":
      return 0;
    case "PENDING_VERIFICATION":
      return 0;
    case "VERIFIED":
      return 1;
    case "ESCALATED":
      return 2;
    case "ACKNOWLEDGED":
      return 2;
    case "IN_PROGRESS":
      return 3;
    case "RESOLVED":
      return 4;
    case "REOPENED":
      return 3;
    case "REJECTED":
      return -1;
    default:
      return 0;
  }
};

const StatusTimeline = ({ status, statusHistory = [] }) => {
  const currentIndex = getStepIndex(status);
  const isRejected = status === "REJECTED";
  const isReopened = status === "REOPENED";

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-sm text-slate-900 tracking-tight">
          Issue Lifecycle Progress
        </h3>
        <StatusBadge status={status} />
      </div>

      {/* Progress Bar (hidden if rejected) */}
      {!isRejected ? (
        <div className="relative">
          {/* Connector Line */}
          <div className="absolute top-4 left-6 right-6 h-0.5 bg-slate-200 -z-0">
            <div
              className="h-full bg-blue-600 transition-all duration-500"
              style={{
                width: `${Math.min(100, Math.max(0, (currentIndex / (LIFECYCLE_STEPS.length - 1)) * 100))}%`,
              }}
            ></div>
          </div>

          <div className="flex items-center justify-between relative z-10">
            {LIFECYCLE_STEPS.map((step, idx) => {
              const isCompleted = idx <= currentIndex;
              const isCurrent = idx === currentIndex;

              return (
                <div key={step.key} className="flex flex-col items-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                      isCompleted
                        ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                        : "bg-white text-slate-400 border-2 border-slate-200"
                    }`}
                  >
                    {isCompleted ? <Check className="w-4 h-4" /> : idx + 1}
                  </div>
                  <span
                    className={`mt-2 text-[11px] font-medium transition-colors ${
                      isCurrent
                        ? "text-blue-600 font-bold"
                        : isCompleted
                        ? "text-slate-800"
                        : "text-slate-400"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-rose-800 text-xs font-medium">
          <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <div>
            <span className="font-bold">Issue Rejected:</span> This complaint was marked as invalid or rejected during administration review.
          </div>
        </div>
      )}

      {/* Chronological History Log */}
      <div className="pt-4 border-t border-slate-100">
        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-4">
          Audit & Status History Trail
        </h4>

        <div className="space-y-4">
          {statusHistory && statusHistory.length > 0 ? (
            statusHistory.map((item, idx) => {
              const dt = item.timestamp ? new Date(item.timestamp).toLocaleString() : "";
              return (
                <div key={idx} className="flex items-start gap-3 text-xs relative pb-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-blue-600 mt-1.5 shrink-0 ring-4 ring-blue-50"></div>
                  <div className="flex-1 bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={item.new_status} size="sm" />
                        <span className="font-semibold text-slate-700">
                          by {item.updated_by_name || "Official"} ({item.updated_by_role || "Staff"})
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">{dt}</span>
                    </div>
                    {item.remarks && (
                      <p className="text-slate-600 text-xs mt-1 italic">
                        "{item.remarks}"
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-xs text-slate-400">No status updates logged yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default StatusTimeline;
