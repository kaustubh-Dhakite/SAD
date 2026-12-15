import React, { useState, useEffect } from "react";
import { confirmationService } from "../../services/api";
import IssueCard from "../../components/issues/IssueCard";
import { ThumbsUp, FileText } from "lucide-react";

const ConfirmedIssuesPage = () => {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchConfirmed = async () => {
      try {
        const res = await confirmationService.getMyConfirmations();
        setIssues(res.data.issues || []);
      } catch (err) {
        console.error("Failed to load confirmed issues", err);
      } finally {
        setLoading(false);
      }
    };
    fetchConfirmed();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      <div>
        <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
          Crowd Confirmations
        </span>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Issues Confirmed by You ({issues.length})
        </h1>
        <p className="text-xs text-slate-500">
          Civic issues you have upvoted to boost priority and notify municipal authorities.
        </p>
      </div>

      {issues.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3">
          <ThumbsUp className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800">No confirmed issues</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            You haven't confirmed any nearby issues yet. Browse the map or nearby issues to support neighborhood repairs.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {issues.map((issue) => (
            <IssueCard key={issue.issue_id} issue={issue} />
          ))}
        </div>
      )}
    </div>
  );
};

export default ConfirmedIssuesPage;
