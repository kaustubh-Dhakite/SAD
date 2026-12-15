import React from "react";
import { 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowUpRight, 
  Eye, 
  Wrench, 
  XCircle, 
  RotateCcw 
} from "lucide-react";

const STATUS_CONFIGS = {
  REPORTED: {
    label: "Reported",
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
    icon: Clock,
  },
  PENDING_VERIFICATION: {
    label: "Pending Verification",
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    icon: Eye,
  },
  VERIFIED: {
    label: "Verified",
    bg: "bg-sky-50",
    text: "text-sky-700",
    border: "border-sky-200",
    icon: CheckCircle2,
  },
  ESCALATED: {
    label: "Escalated",
    bg: "bg-orange-50",
    text: "text-orange-700",
    border: "border-orange-200",
    icon: ArrowUpRight,
  },
  ACKNOWLEDGED: {
    label: "Acknowledged",
    bg: "bg-yellow-50",
    text: "text-yellow-800",
    border: "border-yellow-200",
    icon: Clock,
  },
  IN_PROGRESS: {
    label: "In Progress",
    bg: "bg-purple-50",
    text: "text-purple-700",
    border: "border-purple-200",
    icon: Wrench,
  },
  RESOLVED: {
    label: "Resolved",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    icon: CheckCircle2,
  },
  REJECTED: {
    label: "Rejected",
    bg: "bg-rose-50",
    text: "text-rose-700",
    border: "border-rose-200",
    icon: XCircle,
  },
  REOPENED: {
    label: "Reopened",
    bg: "bg-fuchsia-50",
    text: "text-fuchsia-700",
    border: "border-fuchsia-200",
    icon: RotateCcw,
  },
};

const StatusBadge = ({ status, size = "md" }) => {
  const config = STATUS_CONFIGS[status] || {
    label: status || "Unknown",
    bg: "bg-gray-100",
    text: "text-gray-700",
    border: "border-gray-200",
    icon: Clock,
  };

  const Icon = config.icon;
  const sizeClasses = size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-xs font-semibold";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${config.bg} ${config.text} ${config.border} ${sizeClasses}`}
    >
      <Icon className={size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"} />
      {config.label}
    </span>
  );
};

export default StatusBadge;
