import React from "react";
import { Link } from "react-router-dom";
import { Building2, PhoneCall, Mail, Shield, CheckCircle2, FileText } from "lucide-react";

const Footer = () => {
  return (
    <footer className="bg-slate-900 text-slate-400 text-xs border-t-2 border-slate-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          
          {/* Brand Info */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-blue-950 border border-blue-800 flex items-center justify-center text-white">
                <Building2 className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <span className="font-extrabold text-base text-white tracking-tight">
                  Street<span className="text-blue-400">Fix</span>
                </span>
                <span className="block text-[10px] text-slate-400 uppercase font-semibold">
                  Civic Grievance Platform
                </span>
              </div>
            </div>
            <p className="text-slate-300 font-semibold italic text-xs">
              "Your Voice. Your City. Our Responsibility."
            </p>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Centralized platform for transparent public infrastructure reporting, GPS verification, crowd confirmation, and time-bound municipal resolution.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-bold text-white mb-3 tracking-wider uppercase text-[11px]">
              Platform Navigation
            </h4>
            <ul className="space-y-2">
              <li>
                <Link to="/" className="hover:text-white transition">Home Page</Link>
              </li>
              <li>
                <Link to="/explore" className="hover:text-white transition">GIS Issues Map</Link>
              </li>
              <li>
                <Link to="/report" className="hover:text-white transition">Lodge Civic Grievance</Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition">Officer / Resident Portal</Link>
              </li>
            </ul>
          </div>

          {/* Municipal Departments */}
          <div>
            <h4 className="font-bold text-white mb-3 tracking-wider uppercase text-[11px]">
              Municipal Departments
            </h4>
            <ul className="space-y-1.5 text-[11px]">
              <li>Roads & Highway Maintenance</li>
              <li>Electrical & Streetlighting</li>
              <li>Water Supply & Sewerage Board</li>
              <li>Solid Waste & Environmental Health</li>
              <li>Stormwater Drainage & Flood Control</li>
            </ul>
          </div>

          {/* Support & Contacts */}
          <div>
            <h4 className="font-bold text-white mb-3 tracking-wider uppercase text-[11px]">
              Official Helplines
            </h4>
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-white font-bold">1800-11-FIX-CITY (Toll-Free)</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-blue-400 shrink-0" />
                <span>grievances@streetfix.gov</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>256-Bit SSL Encrypted Civic Ledger</span>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-slate-500 text-[11px] gap-4">
          <p>© {new Date().getFullYear()} Municipal Corporation. Official Public Works & Citizen Redressal Platform.</p>
          <div className="flex items-center gap-4">
            <span className="hover:text-slate-300 cursor-pointer">Citizen Charter</span>
            <span className="hover:text-slate-300 cursor-pointer">Service Level Agreement (SLA)</span>
            <span className="hover:text-slate-300 cursor-pointer">Privacy Policy</span>
            <span className="hover:text-slate-300 cursor-pointer">Right to Public Services</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
