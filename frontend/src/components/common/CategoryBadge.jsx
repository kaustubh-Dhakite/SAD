import React from "react";
import { 
  AlertCircle, 
  Lightbulb, 
  ShieldAlert, 
  Droplet, 
  Footprints, 
  Trash2, 
  Waves, 
  HelpCircle 
} from "lucide-react";

const CATEGORY_MAP = {
  POTHOLE: {
    label: "Pothole & Road Damage",
    icon: AlertCircle,
    color: "text-amber-600 bg-amber-50 border-amber-200",
  },
  BROKEN_STREETLIGHT: {
    label: "Broken Streetlight",
    icon: Lightbulb,
    color: "text-yellow-600 bg-yellow-50 border-yellow-200",
  },
  OPEN_MANHOLE: {
    label: "Open Manhole",
    icon: ShieldAlert,
    color: "text-red-600 bg-red-50 border-red-200",
  },
  WATER_LEAKAGE: {
    label: "Water Leakage",
    icon: Droplet,
    color: "text-cyan-600 bg-cyan-50 border-cyan-200",
  },
  DAMAGED_FOOTPATH: {
    label: "Damaged Footpath",
    icon: Footprints,
    color: "text-orange-600 bg-orange-50 border-orange-200",
  },
  GARBAGE_ACCUMULATION: {
    label: "Garbage Accumulation",
    icon: Trash2,
    color: "text-emerald-600 bg-emerald-50 border-emerald-200",
  },
  DRAINAGE_PROBLEM: {
    label: "Drainage Problem",
    icon: Waves,
    color: "text-blue-600 bg-blue-50 border-blue-200",
  },
  OTHER: {
    label: "Other Issue",
    icon: HelpCircle,
    color: "text-gray-600 bg-gray-50 border-gray-200",
  },
};

const CategoryBadge = ({ category }) => {
  const meta = CATEGORY_MAP[category] || CATEGORY_MAP.OTHER;
  const Icon = meta.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border ${meta.color}`}>
      <Icon className="w-3.5 h-3.5" />
      {meta.label}
    </span>
  );
};

export default CategoryBadge;
