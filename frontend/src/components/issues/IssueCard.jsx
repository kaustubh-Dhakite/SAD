import React from "react";
import { Link } from "react-router-dom";
import StatusBadge from "../common/StatusBadge";
import CategoryBadge from "../common/CategoryBadge";
import { MapPin, ThumbsUp, Calendar, ArrowRight, Eye } from "lucide-react";

const IssueCard = ({ issue, onConfirm, isConfirming }) => {
  const dt = issue.created_at ? new Date(issue.created_at).toLocaleDateString() : "";
  const firstImage = issue.images && issue.images.length > 0 ? issue.images[0] : null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group">
      <div>
        {/* Card Image */}
        <div className="h-44 w-full bg-slate-100 relative overflow-hidden">
          {firstImage ? (
            <img
              src={firstImage}
              alt={issue.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 bg-gradient-to-tr from-slate-100 to-slate-200">
              <MapPin className="w-10 h-10 mb-1" />
              <span className="text-[11px] font-medium text-slate-400">Photo pending</span>
            </div>
          )}

          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10">
            <CategoryBadge category={issue.category} />
          </div>

          <div className="absolute top-2.5 right-2.5 z-10">
            <StatusBadge status={issue.status} size="sm" />
          </div>

          {issue.distance_meters !== undefined && (
            <div className="absolute bottom-2.5 right-2.5 bg-slate-900/85 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-full z-10 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-cyan-400" />
              <span>{issue.distance_meters < 1000 ? `${issue.distance_meters}m` : `${(issue.distance_meters/1000).toFixed(1)}km`} away</span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-4 space-y-2">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="font-mono font-bold text-blue-600">{issue.issue_id}</span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" /> {dt}
            </span>
          </div>

          <h3 className="font-bold text-sm text-slate-900 line-clamp-1 group-hover:text-blue-600 transition-colors">
            {issue.title}
          </h3>

          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
            {issue.description}
          </p>

          <div className="flex items-center gap-1.5 text-xs text-slate-600 pt-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate text-[11px]">{issue.location?.address || issue.locality}</span>
          </div>
        </div>
      </div>

      {/* Footer / Actions */}
      <div className="p-4 pt-3 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-700 flex items-center gap-1.5">
          <ThumbsUp className="w-3.5 h-3.5 text-blue-600" />
          <span>{issue.confirmation_count || 0} confirms</span>
        </span>

        <Link
          to={`/issues/${issue.issue_id || issue.id || issue._id}`}
          className="inline-flex items-center gap-1 font-bold text-blue-600 hover:text-blue-700 transition"
        >
          <span>View Details</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
};

export default IssueCard;
