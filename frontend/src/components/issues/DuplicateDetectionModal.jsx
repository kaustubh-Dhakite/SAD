import React from "react";
import { AlertTriangle, ThumbsUp, ArrowRight, X, MapPin } from "lucide-react";
import StatusBadge from "../common/StatusBadge";
import CategoryBadge from "../common/CategoryBadge";

const DuplicateDetectionModal = ({
  isOpen,
  existingIssue,
  distanceMeters,
  onConfirmExisting,
  onContinueNew,
  onClose,
  isConfirming,
}) => {
  if (!isOpen || !existingIssue) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden transform transition-all">
        {/* Header */}
        <div className="p-5 bg-amber-50 border-b border-amber-100 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">
                Potential Duplicate Issue Found
              </h3>
              <p className="text-xs text-amber-800">
                An active issue similar to this was already reported ~{distanceMeters}m away.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Existing Issue Card */}
        <div className="p-5 space-y-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <CategoryBadge category={existingIssue.category} />
              <StatusBadge status={existingIssue.status} size="sm" />
            </div>

            <div>
              <span className="text-[10px] font-mono font-bold text-blue-600">
                {existingIssue.issue_id}
              </span>
              <h4 className="font-bold text-sm text-slate-900 mt-0.5">
                {existingIssue.title}
              </h4>
              <p className="text-xs text-slate-600 line-clamp-2 mt-1">
                {existingIssue.description}
              </p>
            </div>

            {existingIssue.images && existingIssue.images.length > 0 && (
              <img
                src={existingIssue.images[0]}
                alt="Existing issue"
                className="w-full h-36 object-cover rounded-lg border border-slate-200"
              />
            )}

            <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-200">
              <div className="flex items-center gap-1.5 truncate max-w-[200px]">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{existingIssue.location?.address}</span>
              </div>
              <span className="font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                {existingIssue.confirmation_count || 0} residents confirmed
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            By confirming the existing report, you boost its priority score and expedite municipal action, without cluttering the city dashboard with duplicates.
          </p>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onContinueNew}
            className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200 rounded-xl transition"
          >
            It's Different, Continue With New Report
          </button>

          <button
            type="button"
            onClick={onConfirmExisting}
            disabled={isConfirming}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-md transition disabled:opacity-50"
          >
            <ThumbsUp className="w-4 h-4" />
            <span>{isConfirming ? "Confirming..." : "Confirm Existing Issue (+1)"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default DuplicateDetectionModal;
