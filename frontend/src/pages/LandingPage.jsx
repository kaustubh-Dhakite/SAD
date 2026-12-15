import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { 
  Building2, 
  MapPin, 
  PlusCircle, 
  CheckCircle2, 
  Clock, 
  Users, 
  ShieldCheck, 
  ArrowRight, 
  AlertCircle,
  Lightbulb,
  Droplet,
  Trash2,
  Waves,
  Footprints,
  Compass,
  FileText,
  Shield,
  PhoneCall,
  Check,
  Search
} from "lucide-react";
import { analyticsService, issueService } from "../services/api";
import IssuesMap from "../components/maps/IssuesMap";
import IssueCard from "../components/issues/IssueCard";
import StatusBadge from "../components/common/StatusBadge";
import CategoryBadge from "../components/common/CategoryBadge";

const LandingPage = () => {
  const [stats, setStats] = useState({
    total_reports: 0,
    resolved_issues: 0,
    pending_issues: 0,
    active_citizens: 0,
    resolution_rate: 0,
  });
  const [recentIssues, setRecentIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, issuesRes] = await Promise.all([
          analyticsService.getOverview(),
          issueService.getIssues({ limit: 6 }),
        ]);
        setStats(statsRes.data);
        setRecentIssues(issuesRes.data.issues || []);
      } catch (err) {
        console.warn("Error fetching landing stats", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const departments = [
    {
      code: "POTHOLE",
      title: "Roads & Highways Department",
      desc: "Potholes, surface fissures, damaged asphalt, and speed breaker defects.",
      icon: AlertCircle,
      sla: "48 to 72 Hours",
    },
    {
      code: "BROKEN_STREETLIGHT",
      title: "Electrical & Street Illumination",
      desc: "Dark corridors, non-functional sodium/LED lamps, and exposed cables.",
      icon: Lightbulb,
      sla: "24 to 48 Hours",
    },
    {
      code: "OPEN_MANHOLE",
      title: "Water Supply & Sewerage Board",
      desc: "Broken chamber lids, missing manhole covers, and severe pedestrian hazards.",
      icon: ShieldCheck,
      sla: "Immediate / 12 Hours",
      urgent: true,
    },
    {
      code: "WATER_LEAKAGE",
      title: "Potable Water Network Division",
      desc: "Burst distribution pipes, continuous main leakage, and water wastage.",
      icon: Droplet,
      sla: "24 Hours",
    },
    {
      code: "DAMAGED_FOOTPATH",
      title: "Pedestrian Infrastructure Directorate",
      desc: "Broken walkway pavers, sunken pedestrian slabs, and missing kerbstones.",
      icon: Footprints,
      sla: "5 to 7 Working Days",
    },
    {
      code: "GARBAGE_ACCUMULATION",
      title: "Solid Waste & Sanitation Department",
      desc: "Illegal public dump heaps, unlifted community bins, and bio-hazards.",
      icon: Trash2,
      sla: "24 Hours",
    },
    {
      code: "DRAINAGE_PROBLEM",
      title: "Stormwater Drainage & Flood Control",
      desc: "Clogged stormwater drains, backflowing culverts, and monsoon waterlogging.",
      icon: Waves,
      sla: "24 to 48 Hours",
    },
  ];

  const sopProtocol = [
    {
      step: "01",
      title: "Grievance Geo-Registration",
      desc: "Citizen captures live GPS coordinates and attaches up to 3 photographic proofs from their device.",
      authority: "Citizen Resident",
    },
    {
      step: "02",
      title: "Proximity & Duplication Audit",
      desc: "The system runs a 50m radius scan. Neighboring residents can digitally affirm existing complaints to heighten priority.",
      authority: "Automated GIS Engine",
    },
    {
      step: "03",
      title: "Administrative Dispatch",
      desc: "District civic administrators review complaints and issue official work orders to the designated municipal department.",
      authority: "District Administration",
    },
    {
      step: "04",
      title: "Rectification & Photographic Proof",
      desc: "Municipal repair crews complete remediation and must upload verified completion photographs before closing the docket.",
      authority: "Municipal Corporation",
    },
  ];

  return (
    <div className="space-y-16 pb-20">
      
      {/* Official Government Hero Banner */}
      <section className="relative bg-slate-900 text-white pt-16 pb-20 px-4 sm:px-6 lg:px-8 border-b-4 border-amber-600">
        <div className="max-w-7xl mx-auto space-y-8">
          
          {/* Institutional Crest & Scope Badge */}
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-sm bg-blue-950 text-amber-300 border border-blue-800 text-[11px] font-bold tracking-wider uppercase">
              <Shield className="w-3.5 h-3.5 text-amber-400" />
              Central Municipal Corporation Initiative
            </span>
            <span className="text-slate-400 text-xs hidden sm:inline">•</span>
            <span className="text-xs text-slate-300 font-medium">
              Statutory Civic Grievance Redressal System Under Municipal Act
            </span>
          </div>

          {/* Heading */}
          <div className="max-w-3xl space-y-4">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white leading-tight">
              Centralized Public Infrastructure Redressal & Citizen Oversight Portal
            </h1>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              "Your Voice. Your City. Our Responsibility."
            </p>
            <p className="text-slate-400 text-xs sm:text-sm leading-relaxed max-w-2xl">
              An integrated municipal platform for residents to lodge geo-verified complaints regarding damaged roads, drainage failures, electrical hazards, and water emergencies with time-bound departmental accountability.
            </p>
          </div>

          {/* Official Action Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
            <Link
              to="/report"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider shadow-md transition-colors"
            >
              <PlusCircle className="w-4 h-4 text-amber-300" />
              <span>Lodge a Civic Grievance</span>
            </Link>

            <Link
              to="/explore"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs uppercase tracking-wider transition-colors"
            >
              <Compass className="w-4 h-4 text-blue-400" />
              <span>Inspect Zone GIS Map</span>
            </Link>
          </div>

          {/* Institutional Trust Badges */}
          <div className="pt-8 border-t border-slate-800/80 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs text-slate-300">
            <div className="flex items-center gap-2.5">
              <Building2 className="w-4 h-4 text-amber-400 shrink-0" />
              <span>8 Municipal Administrative Zones</span>
            </div>
            <div className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-blue-400 shrink-0" />
              <span>Geo-Tagged Device Coordinates</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Time-Bound Citizen Charter SLA</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-purple-400 shrink-0" />
              <span>Mandatory Proof of Resolution</span>
            </div>
          </div>
        </div>
      </section>

      {/* Official Data Metrics Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10">
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-6 sm:p-8">
          <div className="border-b border-slate-100 pb-3 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500">
                Official Redressal Performance Indicators
              </h3>
              <p className="text-slate-800 font-extrabold text-sm sm:text-base">
                Real-Time Municipal Corporation Audit (Current Fiscal Year)
              </p>
            </div>
            <span className="text-[11px] font-bold text-blue-800 bg-blue-50 px-2.5 py-1 rounded border border-blue-200 self-start sm:self-auto">
              Live Verified Database Feed
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
            <div className="space-y-1 sm:px-4">
              <span className="text-3xl sm:text-4xl font-black text-slate-900 block font-mono">
                {stats.total_reports}
              </span>
              <span className="text-xs font-bold text-slate-700 block">Total Grievances Lodged</span>
              <p className="text-[11px] text-slate-400">Recorded across all municipal wards</p>
            </div>

            <div className="space-y-1 pt-4 sm:pt-0 sm:px-4">
              <span className="text-3xl sm:text-4xl font-black text-emerald-700 block font-mono">
                {stats.resolved_issues}
              </span>
              <span className="text-xs font-bold text-slate-700 block">Verified & Resolved Under SLA</span>
              <p className="text-[11px] text-slate-400">With post-repair photo documentation</p>
            </div>

            <div className="space-y-1 pt-4 sm:pt-0 sm:px-4">
              <span className="text-3xl sm:text-4xl font-black text-amber-700 block font-mono">
                {stats.pending_issues}
              </span>
              <span className="text-xs font-bold text-slate-700 block">Under Active Remediation</span>
              <p className="text-[11px] text-slate-400">Field work orders in progress</p>
            </div>

            <div className="space-y-1 pt-4 sm:pt-0 sm:px-4">
              <span className="text-3xl sm:text-4xl font-black text-blue-900 block font-mono">
                {stats.active_citizens}
              </span>
              <span className="text-xs font-bold text-slate-700 block">Registered Citizen Observers</span>
              <p className="text-[11px] text-slate-400">Empowering neighborhood vigilance</p>
            </div>
          </div>
        </div>
      </section>

      {/* Standard Operating Procedure (SOP) Protocol */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="border-l-4 border-blue-900 pl-4 mb-8 space-y-1">
          <span className="text-xs uppercase tracking-widest font-bold text-blue-900">
            Institutional Protocol
          </span>
          <h2 className="text-2xl font-black text-slate-900">
            Standard Operating Procedure (SOP) for Civic Redressal
          </h2>
          <p className="text-slate-600 text-xs sm:text-sm">
            Strict, auditable 4-stage lifecycle governing every public grievance from submission to closure.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {sopProtocol.map((s) => (
            <div
              key={s.step}
              className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-900 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-extrabold text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    STAGE {s.step}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {s.authority}
                  </span>
                </div>
                <h3 className="font-bold text-sm text-slate-900">{s.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{s.desc}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Audited in permanent ledger</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Municipal Department Directory & Jurisdiction */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="border-l-4 border-blue-900 pl-4 mb-8 space-y-1">
          <span className="text-xs uppercase tracking-widest font-bold text-blue-900">
            Municipal Corporation Jurisdiction
          </span>
          <h2 className="text-2xl font-black text-slate-900">
            Grievance Categories & Departmental SLAs
          </h2>
          <p className="text-slate-600 text-xs sm:text-sm">
            Select a public domain to lodge a targeted complaint or inspect zone-wise performance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {departments.map((dept) => {
            const Icon = dept.icon;
            return (
              <div
                key={dept.code}
                className="bg-white p-5 rounded-xl border border-slate-200 hover:border-slate-400 shadow-xs transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-800 flex items-center justify-center shrink-0 border border-slate-200">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                      SLA: {dept.sla}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-bold text-sm text-slate-900">{dept.title}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed mt-1">{dept.desc}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <Link
                    to={`/explore?category=${dept.code}`}
                    className="font-bold text-blue-900 hover:text-blue-700 flex items-center gap-1"
                  >
                    <span>View Zone Docket</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <Link
                    to="/report"
                    className="text-[11px] font-bold text-slate-500 hover:text-slate-800 underline"
                  >
                    Lodge Report
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Public Grievance Bulletin / Recent Reports */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="border-l-4 border-blue-900 pl-4 mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs uppercase tracking-widest font-bold text-blue-900">
              Public Accountability
            </span>
            <h2 className="text-2xl font-black text-slate-900">
              Live Grievance Redressal Bulletin
            </h2>
            <p className="text-slate-600 text-xs sm:text-sm">
              Recently logged infrastructure complaints under active municipal investigation.
            </p>
          </div>

          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900 hover:underline uppercase tracking-wider self-start sm:self-auto"
          >
            <span>View Complete Public Ledger</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {recentIssues.map((issue) => (
            <IssueCard key={issue.issue_id || issue.id} issue={issue} />
          ))}
        </div>
      </section>

      {/* GIS Problem Map Integration Frame */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <span className="text-xs uppercase tracking-widest font-bold text-blue-900">
                Geographic Information System
              </span>
              <h3 className="text-lg font-bold text-slate-900">
                Interactive Zone GIS Problem Map
              </h3>
            </div>
            <span className="text-xs text-slate-500 font-medium">
              OpenStreetMap Civic Cartography Layer
            </span>
          </div>

          <IssuesMap issues={recentIssues} height="480px" />
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
