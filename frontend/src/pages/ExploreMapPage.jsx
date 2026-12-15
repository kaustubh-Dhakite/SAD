import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { issueService } from "../services/api";
import IssuesMap from "../components/maps/IssuesMap";
import { MapPin, Compass, AlertCircle } from "lucide-react";

const ExploreMapPage = () => {
  const [searchParams] = useSearchParams();
  const initialCategory = searchParams.get("category") || "ALL";

  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchIssues = async () => {
      try {
        const res = await issueService.getIssues({ limit: 100 });
        setIssues(res.data.issues || []);
      } catch (err) {
        console.error("Failed to load map issues", err);
      } finally {
        setLoading(false);
      }
    };
    fetchIssues();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      <div className="space-y-1">
        <span className="text-xs font-bold text-blue-600 uppercase tracking-wider flex items-center gap-1.5">
          <Compass className="w-4 h-4 text-cyan-500" />
          <span>Interactive City Visualizer</span>
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Explore Hyperlocal Issues Map
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Navigate city pins, inspect reported infrastructure hazards, filter by category or status, and view crowd confirmations.
        </p>
      </div>

      <IssuesMap issues={issues} height="650px" />
    </div>
  );
};

export default ExploreMapPage;
