import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { issueService, confirmationService } from "../../services/api";
import LocationPickerMap from "../../components/maps/LocationPickerMap";
import DuplicateDetectionModal from "../../components/issues/DuplicateDetectionModal";
import { 
  Camera, 
  Upload, 
  X, 
  MapPin, 
  AlertCircle, 
  CheckCircle2, 
  ArrowRight,
  ShieldAlert,
  Sparkles
} from "lucide-react";

const CATEGORIES = [
  { value: "POTHOLE", label: "Pothole & Damaged Road" },
  { value: "BROKEN_STREETLIGHT", label: "Broken Streetlight / Electrical" },
  { value: "OPEN_MANHOLE", label: "Open Manhole / Chamber Hazard" },
  { value: "WATER_LEAKAGE", label: "Water Pipeline Leakage" },
  { value: "DAMAGED_FOOTPATH", label: "Damaged Footpath / Sidewalk" },
  { value: "GARBAGE_ACCUMULATION", label: "Garbage Accumulation & Waste Dump" },
  { value: "DRAINAGE_PROBLEM", label: "Drainage / Sewage Overflow" },
  { value: "OTHER", label: "Other Public Infrastructure Problem" },
];

const PRIORITIES = [
  { value: "LOW", label: "Low Priority" },
  { value: "MEDIUM", label: "Medium (Standard)" },
  { value: "HIGH", label: "High Urgency" },
  { value: "URGENT", label: "Critical Hazard" },
];

const ReportIssuePage = () => {
  const navigate = useNavigate();

  // Form state
  const [category, setCategory] = useState("POTHOLE");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previewUrls, setPreviewUrls] = useState([]);

  // GPS Location state (Compulsory)
  const [locationData, setLocationData] = useState({
    lat: null,
    lng: null,
    address: "",
  });
  const [isLocationConfirmed, setIsLocationConfirmed] = useState(false);

  // Duplicate detection state
  const [duplicateModalOpen, setDuplicateModalOpen] = useState(false);
  const [duplicateInfo, setDuplicateInfo] = useState(null);
  const [isConfirmingDuplicate, setIsConfirmingDuplicate] = useState(false);

  // Status state
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  // Handle image file selection
  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    if (selectedFiles.length + files.length > 3) {
      setFormError("You can upload a maximum of 3 photographs.");
      return;
    }

    const validFiles = [];
    const validPreviews = [];

    for (const file of files) {
      const ext = file.name.split(".").pop().toLowerCase();
      if (!["jpg", "jpeg", "png", "webp"].includes(ext)) {
        setFormError("Only JPG, JPEG, PNG, or WEBP images are supported.");
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setFormError("Each image must be smaller than 10MB.");
        return;
      }
      validFiles.push(file);
      validPreviews.push(URL.createObjectURL(file));
    }

    setSelectedFiles((prev) => [...prev, ...validFiles]);
    setPreviewUrls((prev) => [...prev, ...validPreviews]);
    setFormError(null);
  };

  const removeImage = (index) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviewUrls((prev) => {
      URL.revokeObjectURL(prev[index]);
      return prev.filter((_, i) => i !== index);
    });
  };

  // Callback from LocationPickerMap
  const handleLocationChange = (loc) => {
    setLocationData(loc);
  };

  const handleConfirmLocation = (loc) => {
    setLocationData(loc);
    setIsLocationConfirmed(true);
    setFormError(null);
  };

  // Submit flow
  const handleSubmit = async (e, forceSubmit = false) => {
    if (e) e.preventDefault();
    setFormError(null);

    // Validations
    if (!title.trim()) {
      setFormError("Please enter a short descriptive title for the issue.");
      return;
    }
    if (!description.trim()) {
      setFormError("Please provide a detailed description of the problem.");
      return;
    }
    if (!locationData.lat || !locationData.lng) {
      setFormError("Compulsory GPS location missing! Please detect your location or place a pin on the map.");
      return;
    }
    if (!isLocationConfirmed) {
      setFormError("Please click 'Confirm Location' on the map to verify the coordinates before submitting.");
      return;
    }

    setSubmitting(true);

    try {
      // If not force submit, check duplicate first
      if (!forceSubmit) {
        const dupRes = await issueService.checkDuplicate({
          latitude: locationData.lat,
          longitude: locationData.lng,
          category,
        });

        if (dupRes.data.duplicate_found) {
          setDuplicateInfo(dupRes.data);
          setDuplicateModalOpen(true);
          setSubmitting(false);
          return;
        }
      }

      // Prepare form data for multipart upload
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("description", description.trim());
      formData.append("category", category);
      formData.append("priority", priority);
      formData.append("latitude", locationData.lat);
      formData.append("longitude", locationData.lng);
      formData.append("address", locationData.address);
      if (forceSubmit) {
        formData.append("force_submit", "true");
      }

      selectedFiles.forEach((file) => {
        formData.append("images", file);
      });

      const res = await issueService.createIssue(formData);
      const newIssue = res.data.issue;
      navigate(`/issues/${newIssue.issue_id || newIssue.id}`);
    } catch (err) {
      if (err.response?.status === 409 && err.response?.data?.duplicate_warning) {
        setDuplicateInfo(err.response.data);
        setDuplicateModalOpen(true);
      } else {
        setFormError(err.response?.data?.error || "Failed to submit issue. Please check all fields.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // User decides to confirm the duplicate issue instead of creating a new one
  const handleConfirmExisting = async () => {
    if (!duplicateInfo?.existing_issue) return;
    setIsConfirmingDuplicate(true);
    try {
      const existingId = duplicateInfo.existing_issue.issue_id || duplicateInfo.existing_issue.id;
      await confirmationService.confirmIssue(existingId);
      navigate(`/issues/${existingId}?confirmed=true`);
    } catch (err) {
      // If already confirmed or other error, still redirect to it
      navigate(`/issues/${duplicateInfo.existing_issue.issue_id || duplicateInfo.existing_issue.id}`);
    } finally {
      setIsConfirmingDuplicate(false);
      setDuplicateModalOpen(false);
    }
  };

  // User decides it is genuinely a distinct problem
  const handleContinueWithNewReport = () => {
    setDuplicateModalOpen(false);
    handleSubmit(null, true);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      
      {/* Title Header */}
      <div className="space-y-1">
        <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
          Resident Civic Grievance
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Report an Infrastructure Problem
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Capture live GPS coordinates, take clear photographs, and submit directly to the municipal board.
        </p>
      </div>

      {formError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-3 text-xs text-rose-700 font-medium animate-in fade-in">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
          <span>{formError}</span>
        </div>
      )}

      {/* Main Form */}
      <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-6">
        
        {/* Step 1: Category & Details */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-extrabold">
              1
            </span>
            <span>Issue Classification & Details</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Infrastructure Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Urgency Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-white"
              >
                {PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Issue Short Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Deep crater pothole near 80ft road intersection"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Detailed Description *
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the exact problem, safety risk to pedestrians or vehicles, and any landmark details..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
            />
          </div>
        </div>

        {/* Step 2: Photographic Evidence Upload */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-extrabold">
                2
              </span>
              <span>Photographic Evidence (Up to 3 Photos)</span>
            </h2>
            <span className="text-[11px] text-slate-400">
              {selectedFiles.length} of 3 uploaded
            </span>
          </div>

          {/* Upload Area */}
          {selectedFiles.length < 3 && (
            <label className="border-2 border-dashed border-slate-200 hover:border-blue-500 rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer bg-slate-50/50 hover:bg-blue-50/20 transition-all text-center">
              <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mb-2">
                <Camera className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800">
                Click or drag photographs to upload
              </span>
              <span className="text-[11px] text-slate-400 mt-0.5">
                Supports JPG, PNG, WEBP (Max 10MB each)
              </span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          )}

          {/* Image Previews */}
          {previewUrls.length > 0 && (
            <div className="grid grid-cols-3 gap-3 pt-2">
              {previewUrls.map((url, idx) => (
                <div key={idx} className="relative rounded-xl overflow-hidden border border-slate-200 group h-28 bg-slate-100">
                  <img src={url} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="absolute top-1.5 right-1.5 w-6 h-6 bg-slate-900/80 hover:bg-rose-600 text-white rounded-full flex items-center justify-center shadow-md transition"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Step 3: Compulsory GPS & Map Picker */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-extrabold">
                3
              </span>
              <span>Compulsory GPS Location & Marker</span>
            </h2>
            <span className="text-[11px] font-bold text-rose-500 uppercase tracking-wider">
              Required
            </span>
          </div>

          <LocationPickerMap
            initialLat={12.9716}
            initialLng={77.5946}
            onLocationChange={handleLocationChange}
            isConfirmed={isLocationConfirmed}
            onConfirmLocation={handleConfirmLocation}
          />
        </div>

        {/* Submit Action */}
        <div className="flex items-center justify-end gap-3 pt-4">
          <button
            type="submit"
            disabled={submitting || !isLocationConfirmed}
            className="w-full sm:w-auto px-8 py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs sm:text-sm rounded-2xl shadow-lg shadow-blue-600/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <span>{submitting ? "Checking duplicates & submitting..." : "Submit Civic Report"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>

      {/* Duplicate Warning Dialog */}
      <DuplicateDetectionModal
        isOpen={duplicateModalOpen}
        existingIssue={duplicateInfo?.existing_issue}
        distanceMeters={duplicateInfo?.distance_meters}
        onConfirmExisting={handleConfirmExisting}
        onContinueNew={handleContinueWithNewReport}
        onClose={() => setDuplicateModalOpen(false)}
        isConfirming={isConfirmingDuplicate}
      />
    </div>
  );
};

export default ReportIssuePage;
