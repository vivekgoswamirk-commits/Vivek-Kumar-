import { useState, useEffect } from "react";
import { 
  FileText, RefreshCw, AlertCircle, Trash2, Download, Search, 
  Terminal, BarChart3, Database, ShieldAlert, Award, Grid, Clock, Check
} from "lucide-react";
import { loadAllSubmissionsFromFirestore, deleteSubmissionFromFirestore, DbSubmission } from "../firebase";

export default function AdminPanel() {
  const [submissions, setSubmissions] = useState<DbSubmission[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFormFilter, setSelectedFormFilter] = useState("all");
  const [deleteNotify, setDeleteNotify] = useState<string | null>(null);

  useEffect(() => {
    loadSubmissions();
  }, []);

  const loadSubmissions = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await loadAllSubmissionsFromFirestore();
      setSubmissions(data);
    } catch (err: any) {
      console.error("Admin submissions fetch failed:", err);
      setError("Unable to sync global Firestore collections. Check your Cloud database authorization rules.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you absolutely sure you want to purge this record from the master database? This operation is irreversible.")) return;
    
    try {
      await deleteSubmissionFromFirestore(id);
      setSubmissions(prev => prev.filter(item => item.id !== id));
      setDeleteNotify("Record deleted successfully!");
      setTimeout(() => setDeleteNotify(null), 3000);
    } catch (err) {
      console.error("Failed to delete record:", err);
      alert("Delete operation failed.");
    }
  };

  const handleExportJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(submissions, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `santoshi_leads_export_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Compute stat highlights
  const totalLeads = submissions.length;
  
  const uniqueForms = Array.from(new Set(submissions.map(s => s.formId || "default")));
  
  const mostActiveForm = (() => {
    if (submissions.length === 0) return "N/A";
    const counts: Record<string, number> = {};
    submissions.forEach(s => {
      const fid = s.formId || "contact_form";
      counts[fid] = (counts[fid] || 0) + 1;
    });
    return Object.entries(counts).reduce((a, b) => (a[1] > b[1] ? a : b), ["None", 0])[0];
  })();

  const uniqueProjectsMap = new Map<string, string>();
  submissions.forEach(s => {
    if (s.projectId && s.projectTitle) {
      uniqueProjectsMap.set(s.projectId, s.projectTitle);
    }
  });
  const activeLandingPagesCount = uniqueProjectsMap.size;

  // Filter items
  const filteredSubmissions = submissions.filter(sub => {
    const matchesSearch = 
      sub.projectTitle.toLowerCase().includes(searchQuery.toLowerCase()) || 
      sub.formId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      JSON.stringify(sub.payload).toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesForm = selectedFormFilter === "all" || (sub.formId || "default") === selectedFormFilter;

    return matchesSearch && matchesForm;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Admin Title Header section */}
      <div className="bg-gradient-to-r from-stone-900 via-stone-950 to-stone-900 border border-stone-850 p-6 md:p-8 rounded-2xl text-white shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden">
        {/* Subtle decorative background glow */}
        <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-emerald-500/10 blur-[90px] pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 w-80 h-80 rounded-full bg-amber-500/10 blur-[90px] pointer-events-none" />

        <div className="space-y-2 relative z-10">
          <div className="flex items-center gap-2">
            <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[9px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full flex items-center gap-1">
              <Award className="w-3 h-3" /> System Owner Profile
            </span>
            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full flex items-center gap-1">
              <Check className="w-3 h-3 animate-pulse" /> Live DB Connected
            </span>
          </div>
          <h2 className="text-2xl font-black tracking-tight font-sans">
            Santoshi Master Admin Console
          </h2>
          <p className="text-xs text-stone-400 max-w-xl font-medium leading-relaxed">
            Authorized administrator hub for <span className="text-white font-bold underline decoration-amber-400">vivekgoswamirk@gmail.com</span>. Monitor user interactions, download client leads databases, and audit compiled deployments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 relative z-10 shrink-0">
          <button
            onClick={loadSubmissions}
            disabled={isLoading}
            className="px-4 py-2 bg-stone-800 hover:bg-stone-750 text-stone-100 rounded-xl text-xs font-bold uppercase tracking-wider border border-stone-700 hover:border-stone-600 transition-all flex items-center gap-2 disabled:opacity-40 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Resync Database</span>
          </button>
          
          <button
            onClick={handleExportJson}
            disabled={submissions.length === 0}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border border-emerald-500/30 disabled:opacity-40 active:scale-95"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export leads (.json)</span>
          </button>
        </div>
      </div>

      {notifyBanner(deleteNotify)}

      {/* Analytics Bento Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Stat 1 */}
        <div className="bg-white border border-stone-200 p-5 rounded-2xl shadow-sm flex items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block">Total Leads Captured</span>
            <span className="text-3xl font-black text-stone-900 block font-sans tracking-tight">
              {isLoading ? "..." : totalLeads}
            </span>
            <span className="text-[10px] text-stone-500 font-mono flex items-center gap-1">
              <Database className="w-3 h-3 text-emerald-500" /> Live Firestore collection
            </span>
          </div>
          <div className="w-12 h-12 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 shrink-0">
            <FileText className="w-6 h-6" />
          </div>
        </div>

        {/* Stat 2 */}
        <div className="bg-white border border-stone-200 p-5 rounded-2xl shadow-sm flex items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block">Linked Landing Pages</span>
            <span className="text-3xl font-black text-stone-900 block font-sans tracking-tight">
              {isLoading ? "..." : activeLandingPagesCount}
            </span>
            <span className="text-[10px] text-stone-500 font-mono flex items-center gap-1">
              <Grid className="w-3 h-3 text-indigo-500" /> Active micro-sites
            </span>
          </div>
          <div className="w-12 h-12 bg-indigo-50 border border-indigo-100 rounded-xl flex items-center justify-center text-indigo-600 shrink-0">
            <BarChart3 className="w-6 h-6" />
          </div>
        </div>

        {/* Stat 3 */}
        <div className="bg-white border border-stone-200 p-5 rounded-2xl shadow-sm flex items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block">Most Active Action</span>
            <span className="text-sm font-extrabold text-stone-850 block font-mono h-9 flex items-center truncate max-w-[150px]" title={mostActiveForm}>
              {isLoading ? "..." : mostActiveForm}
            </span>
            <span className="text-[10px] text-stone-500 font-mono flex items-center gap-1">
              <Clock className="w-3 h-3 text-amber-500" /> Hot endpoint
            </span>
          </div>
          <div className="w-12 h-12 bg-amber-50 border border-amber-100 rounded-xl flex items-center justify-center text-amber-600 shrink-0">
            <Terminal className="w-6 h-6" />
          </div>
        </div>

        {/* Stat 4 */}
        <div className="bg-white border border-stone-200 p-5 rounded-2xl shadow-sm flex items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block">Admin Safeguard</span>
            <span className="text-sm font-black text-stone-900 block font-sans">
              Operational
            </span>
            <span className="text-[10px] text-stone-500 font-mono flex items-center gap-1">
              <ShieldAlert className="w-3 h-3 text-rose-500 animate-pulse" /> Encryption Level 1
            </span>
          </div>
          <div className="w-12 h-12 bg-rose-50 border border-rose-100 rounded-xl flex items-center justify-center text-rose-600 shrink-0">
            <ShieldAlert className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Database Table Workspace */}
      <div className="bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden">
        {/* Sorting, Filters and Search controls bar */}
        <div className="p-4 border-b border-stone-200 bg-stone-50/50 flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-stone-400" />
            <input
              type="text"
              placeholder="Query by title, form ID, lead email, or custom fields..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white text-stone-800 border border-stone-250 rounded-xl text-xs outline-none focus:border-stone-900 transition-all font-sans"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase text-stone-400 font-mono tracking-wider shrink-0">Filter by Form ID:</span>
            <select
              value={selectedFormFilter}
              onChange={(e) => setSelectedFormFilter(e.target.value)}
              className="px-3 py-1.5 bg-white border border-stone-250 text-stone-700 text-xs rounded-lg outline-none focus:border-stone-900 cursor-pointer"
            >
              <option value="all">All Dynamic Forms</option>
              {uniqueForms.map(formId => (
                <option key={formId} value={formId}>{formId}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Content viewer */}
        {isLoading ? (
          <div className="p-16 flex flex-col items-center justify-center gap-3">
            <RefreshCw className="w-8 h-8 animate-spin text-stone-400" />
            <p className="font-mono text-xs text-stone-500">Retrieving master system database entries...</p>
          </div>
        ) : error ? (
          <div className="p-12 mx-auto max-w-xl text-center space-y-4">
            <AlertCircle className="w-8 h-8 text-rose-500 mx-auto animate-bounce" />
            <h3 className="font-bold text-stone-900 text-sm">Security Bounds Triggered</h3>
            <p className="text-xs text-stone-500 leading-relaxed">
              Verify your security credentials. To read all guest submissions, ensure your Firebase environment rules allow authenticated listing constraints under 100 limit nodes.
            </p>
            <button
              onClick={loadSubmissions}
              className="px-4 py-2 bg-stone-900 text-white rounded-lg text-xs font-bold uppercase transition-all"
            >
              Retry Database Access
            </button>
          </div>
        ) : filteredSubmissions.length === 0 ? (
          <div className="p-20 text-center space-y-3">
            <div className="w-12 h-12 bg-stone-100 rounded-2xl border border-stone-200 flex items-center justify-center text-stone-400 mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-stone-700">No submissions discovered</p>
              <p className="text-[10.5px] text-stone-500 max-w-sm mt-1 mx-auto leading-relaxed">
                There are currently no visitor entries meeting your filter parameters. Publish an email sign-up form inside any web layout page and try submitting some test responses!
              </p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-[10px] font-bold uppercase text-stone-400 tracking-wider">
                  <th className="p-4">Origin Landing / Website</th>
                  <th className="p-4">Submission Meta</th>
                  <th className="p-4">Form Data Payload</th>
                  <th className="p-4 text-center">Operation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-150 text-xs">
                {filteredSubmissions.map((sub) => {
                  let formattedDate = String(sub.submittedAt);
                  if (sub.submittedAt) {
                    try {
                      formattedDate = new Date(sub.submittedAt).toLocaleString();
                    } catch (e) {}
                  }

                  return (
                    <tr key={sub.id} className="hover:bg-stone-50/50 transition-colors">
                      <td className="p-4 align-top max-w-[200px]">
                        <div className="font-bold text-stone-900 truncate" title={sub.projectTitle}>
                          {sub.projectTitle}
                        </div>
                        <div className="text-[10px] text-stone-400 font-mono mt-0.5 select-all select-none">
                          ID: {sub.projectId}
                        </div>
                      </td>
                      <td className="p-4 align-top">
                        <span className="inline-block bg-stone-100 border border-stone-200 px-2 py-0.5 rounded text-[9px] font-bold text-stone-600 font-mono uppercase tracking-wide">
                          {sub.formId}
                        </span>
                        <div className="text-[10px] text-stone-500 mt-1.5 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-stone-400" />
                          <span>{formattedDate}</span>
                        </div>
                      </td>
                      <td className="p-4 align-top">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-lg">
                          {Object.entries(sub.payload).map(([k, v]) => (
                            <div key={k} className="bg-stone-50 border border-stone-100 p-2 rounded-lg leading-tight">
                              <span className="text-[8px] font-bold font-mono text-stone-400 block uppercase tracking-widest">{k}</span>
                              <span className="text-[11px] font-semibold text-stone-850 break-all">{String(v)}</span>
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="p-4 align-top text-center">
                        <button
                          onClick={() => handleDelete(sub.id)}
                          className="p-2 hover:bg-rose-50 hover:text-rose-700 border border-transparent hover:border-rose-100 rounded-xl text-stone-400 transition-all cursor-pointer inline-block"
                          title="Purge recorded lead permanently"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function notifyBanner(deleteNotify: string | null) {
  if (!deleteNotify) return null;
  return (
    <div className="p-4 bg-rose-50 border border-rose-150 rounded-2xl text-rose-800 text-xs flex items-center gap-2 animate__animated animate__fadeIn">
      <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
      <span className="font-bold">{deleteNotify}</span>
    </div>
  );
}
