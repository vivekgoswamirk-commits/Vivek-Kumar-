import { useState, useEffect } from "react";
import { 
  MessageSquare, LayoutTemplate, LogOut, Check, Sparkles, AlertCircle, Laptop, RefreshCw,
  Plus, Search, Menu, X, ChevronRight, Award
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

import AIBuilder from "./components/AIBuilder";
import AIChat from "./components/AIChat";
import AdminPanel from "./components/AdminPanel";
// @ts-ignore
import logoImg from "./assets/images/santoshi_logo_1780146643666.png";
import { 
  getFirebaseInstance, loginWithGoogle, logoutUser, getProjectFromFirestore, 
  saveSubmissionToFirestore, loadProjectsFromFirestore 
} from "./firebase";

type ActiveTab = "builder" | "chat" | "admin";

interface UserProfile {
  uid?: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  isSimulated?: boolean;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("builder");
  const [user, setUser] = useState<UserProfile | null>({
    uid: "oEucKwJpLTdhlkUockaYUwPGU6G3",
    email: "vivekgoswamirk@gmail.com",
    displayName: "Vivek Goswami",
    isSimulated: true
  });
  
  const [authError, setAuthError] = useState<string | null>(null);
  const [showSimulateModal, setShowSimulateModal] = useState(false);
  const [simulatedEmailInput, setSimulatedEmailInput] = useState("");

  // ChatGPT-style left sidebar integration states
  const [recentProjects, setRecentProjects] = useState<any[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [startNewDesignTrigger, setStartNewDesignTrigger] = useState(1);
  const [sidebarSearchQuery, setSidebarSearchQuery] = useState("");

  const loadRecentProjects = async (userId: string) => {
    try {
      const data = await loadProjectsFromFirestore(userId);
      setRecentProjects(data || []);
    } catch (err) {
      console.error("Failed loading recent projects in sidebar:", err);
    }
  };

  useEffect(() => {
    if (user) {
      loadRecentProjects(user.uid || user.email);
    } else {
      setRecentProjects([]);
    }
  }, [user]);

  useEffect(() => {
    const handleProjectsUpdated = (e: Event) => {
      const projs = (e as CustomEvent).detail;
      if (projs) {
        setRecentProjects(projs);
      } else if (user) {
        loadRecentProjects(user.uid || user.email);
      }
    };
    window.addEventListener("SANTOSHI_PROJECTS_UPDATED", handleProjectsUpdated);
    return () => window.removeEventListener("SANTOSHI_PROJECTS_UPDATED", handleProjectsUpdated);
  }, [user]);

  // Public View States
  const [viewingProjectId, setViewingProjectId] = useState<string | null>(null);
  const [sharedProject, setSharedProject] = useState<any | null>(null);
  const [isLoadingShared, setIsLoadingShared] = useState(false);
  const [sharedError, setSharedError] = useState<string | null>(null);

  useEffect(() => {
    // Listen to Firebase auth changes if instance is active
    const instance = getFirebaseInstance();
    if (instance && instance.auth) {
      const unsubscribe = instance.auth.onAuthStateChanged((firebaseUser: any) => {
        if (firebaseUser) {
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email || "",
            displayName: firebaseUser.displayName || "",
            photoURL: firebaseUser.photoURL || "",
            isSimulated: false
          });
        } else {
          setUser(null);
        }
      });
      return () => unsubscribe();
    }
    return;
  }, []);

  // Listen for public form submissions from the live website iframe (Pillar 6 Guest Firebase Integration)
  useEffect(() => {
    const handleFormMsg = async (event: MessageEvent) => {
      if (event.data && event.data.type === 'SANTOSHI_FORM_SUBMISSION') {
        const { data, formId } = event.data;
        if (viewingProjectId && sharedProject) {
          try {
            const submissionId = "sub_" + Math.random().toString(36).substring(2, 11);
            await saveSubmissionToFirestore({
              id: submissionId,
              projectId: viewingProjectId,
              projectTitle: sharedProject.title,
              formId: formId || "contact_form",
              payload: data,
              submittedAt: new Date().toISOString()
            });
            console.log("Dynamically saved site submission to Firestore pipeline:", data);
          } catch (err) {
            console.error("Failed executing Firebase dynamic submission pipeline:", err);
          }
        }
      }
    };
    window.addEventListener("message", handleFormMsg);
    return () => window.removeEventListener("message", handleFormMsg);
  }, [viewingProjectId, sharedProject]);

  // Parse location to check if we are viewing a published layout
  useEffect(() => {
    const path = window.location.pathname;
    const match = path.match(/^\/view\/([a-zA-Z0-9_\-]+)$/);
    if (match) {
      const id = match[1];
      setViewingProjectId(id);
      loadSharedProject(id);
    }
  }, []);

  const loadSharedProject = async (id: string) => {
    setIsLoadingShared(true);
    setSharedError(null);
    try {
      const project = await getProjectFromFirestore(id);
      if (project) {
        setSharedProject(project);
      } else {
        setSharedError("This dynamic landing page was not found or hasn't sync'd up yet.");
      }
    } catch (e) {
      console.error(e);
      setSharedError("Could not lookup your dynamic layout. Verify connection state.");
    } finally {
      setIsLoadingShared(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      const activeUser = await loginWithGoogle();
      if (activeUser) {
        setUser({
          uid: activeUser.uid,
          email: activeUser.email || "",
          displayName: activeUser.displayName || "",
          photoURL: activeUser.photoURL || "",
          isSimulated: false
        });
      } else {
        setShowSimulateModal(true);
      }
    } catch (err: any) {
      console.warn("Failed authenticating with popup. Offering offline simulation fallback:", err);
      setAuthError("Google Login requires your app to be deployed and configured in Firebase console. Initiating local secure simulation mode instead.");
      setShowSimulateModal(true);
    }
  };

  const handleSimulatedLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!simulatedEmailInput.trim()) return;
    setUser({
      email: simulatedEmailInput,
      displayName: simulatedEmailInput.split("@")[0],
      isSimulated: true
    });
    setShowSimulateModal(false);
    setSimulatedEmailInput("");
    setAuthError(null);
  };

  const handleSignOut = async () => {
    try {
      await logoutUser();
    } catch (e) {
      console.error(e);
    }
    setUser(null);
  };

  // Helper inside viewport to feed standard code structures
  const getIframeSrcDoc = (project: any) => {
    if (!project || !project.html) return "";
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${project.title}</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <script src="https://unpkg.com/lucide@latest"></script>
          <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/animate.css/4.1.1/animate.min.css"/>
          <script>
            tailwind.config = {
              theme: {
                extend: {
                  colors: {
                    primary: '${project.palette?.primary || '#3b82f6'}',
                    secondary: '${project.palette?.secondary || '#1e293b'}',
                    accent: '${project.palette?.accent || '#f59e0b'}',
                    bg: '${project.palette?.bg || '#ffffff'}',
                    text: '${project.palette?.text || '#1c1917'}'
                  }
                }
              }
            }
          </script>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;800&family=JetBrains+Mono:wght@400;700&display=swap');
            body { font-family: 'Inter', sans-serif; margin: 0; padding: 0; }
            .font-mono { font-family: 'JetBrains Mono', monospace; }
          </style>
        </head>
        <body class="overflow-x-hidden min-h-screen" style="background-color: ${project.palette?.bg || '#ffffff'}; color: ${project.palette?.text || '#1c1917'};">
          ${project.html}
           <script>
            setTimeout(() => {
              try {
                lucide.createIcons();
              } catch (e) {
                console.warn("Lucide render deferral:", e);
              }
            }, 100);

            document.addEventListener('submit', function(e) {
              const form = e.target;
              if (form) {
                e.preventDefault();
                const formData = new FormData(form);
                const data = {};
                formData.forEach((value, key) => {
                  data[key] = value;
                });
                
                window.parent.postMessage({
                  type: 'SANTOSHI_FORM_SUBMISSION',
                  data: data,
                  formId: form.id || 'contact-form'
                }, '*');

                const submitBtn = form.querySelector('[type="submit"]') || form.querySelector('button');
                const originalText = submitBtn ? submitBtn.innerHTML : 'Submit';
                if (submitBtn) {
                  submitBtn.disabled = true;
                  submitBtn.innerHTML = 'Sending...';
                  setTimeout(() => {
                    submitBtn.innerHTML = 'Success!';
                    form.reset();
                    setTimeout(() => {
                      submitBtn.disabled = false;
                      submitBtn.innerHTML = originalText;
                    }, 2000);
                  }, 1000);
                }
              }
            });
          </script>
        </body>
      </html>
    `;
  };

  // ----------------------------------------------------
  // GUEST PUBLIC VIEWER MODE
  // ----------------------------------------------------
  if (viewingProjectId) {
    return (
      <div className="fixed inset-0 bg-stone-900 flex flex-col font-sans z-50">
        {isLoadingShared ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-stone-400 gap-3">
            <RefreshCw className="w-8 h-8 animate-spin text-stone-100" />
            <p className="text-sm font-mono font-bold uppercase tracking-wider">Retrieving Dynamic Landings...</p>
          </div>
        ) : sharedError ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center max-w-md mx-auto space-y-4 text-white">
            <div className="w-12 h-12 rounded-2xl bg-stone-800 border border-stone-700 flex items-center justify-center text-amber-500">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold">Showcase Lookup Failed</h2>
            <p className="text-xs text-stone-400 leading-relaxed">{sharedError}</p>
            <a
              href="/"
              className="px-4 py-2 bg-stone-100 hover:bg-white text-stone-950 font-bold text-xs rounded-xl inline-block transition-all"
            >
              Back to local compiler
            </a>
          </div>
        ) : sharedProject ? (
          <div className="flex-1 flex flex-col h-full w-full relative">
            {/* Top Branding Banner */}
            <div className="h-12 bg-white/90 backdrop-blur-md border-b border-stone-250/50 px-4 md:px-6 flex items-center justify-between z-10 shrink-0 shadow-sm">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-stone-900 flex items-center justify-center font-bold text-[11px] text-white select-none">
                  S
                </div>
                <div>
                  <span className="text-xs font-bold text-stone-900 truncate max-w-[150px] md:max-w-xs">{sharedProject.title}</span>
                  <span className="text-[9px] text-[#42b883] font-mono ml-2 hidden sm:inline">● Live Public URL</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href="/"
                  className="px-3 py-1 bg-stone-900 hover:bg-stone-800 text-white font-bold text-[10px] rounded-lg transition-all flex items-center gap-1 shrink-0"
                >
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  <span>Build your website</span>
                </a>
              </div>
            </div>

            {/* Seamless Iframe Viewer */}
            <div className="flex-1 w-full bg-white relative">
              <iframe
                title={sharedProject.title}
                srcDoc={getIframeSrcDoc(sharedProject)}
                className="w-full h-full border-0 absolute inset-0"
              />
            </div>
          </div>
        ) : null}
      </div>
    );
  }  return (
    <div className="min-h-screen bg-[#faf9f6]/95 text-[#1c1917] font-sans antialiased flex flex-row overflow-hidden select-none">
      
      {/* ChatGPT-style Dark Left Sidebar */}
      {user && (
        <aside 
          className={`fixed inset-y-0 left-0 lg:static w-[270px] bg-[#171717] text-[#ececf1] flex flex-col shrink-0 z-40 transition-all duration-300 border-r border-[#2d2d2d] ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full lg:hidden"
          }`}
        >
          {/* Header Branding section */}
          <div className="h-14 px-4 flex items-center justify-between border-b border-[#2d2d2d] shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg overflow-hidden border border-[#3f3f46]/45 bg-[#141414] shadow-sm shrink-0 flex items-center justify-center">
                <img src={logoImg} alt="Santoshi AI Logo" className="w-full h-full object-cover scale-[1.05]" referrerPolicy="no-referrer" />
              </div>
              <div>
                <span className="font-bold text-xs tracking-tight text-white block">Santoshi AI</span>
                <span className="text-[9px] text-emerald-400 font-mono tracking-tighter block uppercase">GPT Co-Builder</span>
              </div>
            </div>
            
            <button 
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-stone-850 text-stone-400 hover:text-white transition-all cursor-pointer"
              title="Close core sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-4 font-sans select-none custom-scrollbar">
            
            {/* New Web Page design trigger (equivalent to chatgpt new chat) */}
            <button
              onClick={() => {
                setActiveTab("builder");
                setStartNewDesignTrigger(prev => prev + 1);
              }}
              className="w-full py-2.5 px-3 bg-[#262626] hover:bg-[#333333] border border-[#3f3f46]/35 text-white rounded-xl text-xs font-bold transition-all duration-200 flex items-center justify-between group shadow-sm cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-400 group-hover:rotate-90 transition-transform duration-300" />
                <span>New page canvas</span>
              </span>
              <span className="text-[9px] font-mono text-stone-500 bg-[#171717] px-1 rounded">⌘N</span>
            </button>

            {/* Search items bar */}
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-stone-500" />
              <input
                type="text"
                placeholder="Search matching projects..."
                value={sidebarSearchQuery}
                onChange={(e) => setSidebarSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-[#212121] text-stone-100 border border-transparent rounded-xl text-xs outline-none focus:border-[#424242] transition-all font-sans placeholder-stone-500"
              />
            </div>

            {/* Main Tabs Navigation */}
            <div className="space-y-1">
              <span className="text-[9px] font-bold text-stone-500 tracking-wider uppercase block px-1.5 mb-1.5">Navigation</span>
              
              <button
                onClick={() => setActiveTab("builder")}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  activeTab === "builder" 
                    ? "bg-[#212121] text-white shadow-sm border-l-2 border-emerald-500" 
                    : "text-stone-400 hover:text-stone-100 hover:bg-[#202020]"
                }`}
              >
                <LayoutTemplate className="w-4 h-4 text-sky-400" />
                <span>Designer Builder</span>
              </button>

              <button
                onClick={() => setActiveTab("chat")}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  activeTab === "chat" 
                    ? "bg-[#212121] text-white shadow-sm border-l-2 border-[#a78bfa]" 
                    : "text-stone-400 hover:text-stone-100 hover:bg-[#202020]"
                }`}
              >
                <MessageSquare className="w-4 h-4 text-[#a78bfa]" />
                <span>Copilot Chat</span>
              </button>

              {/* Secure Owner Admin Entrance */}
              {user.email === "vivekgoswamirk@gmail.com" && (
                <button
                  onClick={() => setActiveTab("admin")}
                  className={`w-full flex items-center justify-between px-3 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                    activeTab === "admin" 
                      ? "bg-amber-950/20 text-amber-300 shadow-sm border border-amber-500/30 border-l-2 border-amber-500" 
                      : "text-amber-400 hover:text-amber-300 hover:bg-amber-950/10 border border-transparent"
                  }`}
                  title="Master console access"
                >
                  <span className="flex items-center gap-2.5">
                    <Award className="w-4 h-4 text-amber-400 animate-pulse" />
                    <span>Owner Admin Hub</span>
                  </span>
                  <span className="text-[9px] uppercase bg-amber-500/10 border border-amber-500/20 px-1 py-0.5 rounded text-amber-400 leading-none">
                    Owner
                  </span>
                </button>
              )}
            </div>



            {/* Recent Page Designs (ChatGPT chats history list equivalent) */}
            <div className="space-y-1.5">
              <span className="text-[9px] font-bold text-stone-500 tracking-wider uppercase block px-1.5">
                Recent Designs ({recentProjects.filter(p => p.title.toLowerCase().includes(sidebarSearchQuery.toLowerCase())).length})
              </span>
              
              <div className="space-y-1 overflow-y-auto max-h-[190px] pr-0 rounded-lg custom-scrollbar">
                {recentProjects.length === 0 ? (
                  <div className="p-3 bg-[#1e1e1e]/40 rounded-xl text-center text-[10px] text-stone-500 border border-[#2d2d2d]/10">
                    No active designs cached.
                  </div>
                ) : (
                  recentProjects
                    .filter((proj) => proj.title.toLowerCase().includes(sidebarSearchQuery.toLowerCase()))
                    .map((proj) => (
                      <button
                        key={proj.id}
                        onClick={() => {
                          setActiveTab("builder");
                          setSelectedProjectId(proj.id);
                        }}
                        className="w-full text-left truncate px-3 py-2 rounded-xl text-xs flex items-center justify-between group transition-all text-stone-400 hover:text-stone-100 hover:bg-[#202020] hover:scale-[1.01] duration-150 cursor-pointer"
                        title={proj.title}
                      >
                        <span className="truncate flex items-center gap-2 font-mono">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                          <span className="truncate">{proj.title}</span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-all text-stone-500" />
                      </button>
                    ))
                )}
              </div>
            </div>

          </div>

          {/* Sidebar Dark Profile / Footer section */}
          <div className="p-3 border-t border-[#2d2d2d] bg-[#1a1a1a] flex flex-col gap-1.5 shrink-0 select-none">
            <div className="flex items-center justify-between gap-1.5 bg-[#232323] p-2.5 rounded-xl border border-[#2d2d2d]/30">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <div className="w-7 h-7 bg-stone-800 rounded-lg flex items-center justify-center font-bold text-xs border border-stone-750 text-emerald-400 shrink-0 select-none">
                  {user.email.substring(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-bold text-white truncate font-mono" title={user.email}>
                    {user.email}
                  </div>
                  <div className="text-[8px] text-stone-500 uppercase font-bold tracking-wider leading-none mt-1">
                    {user.isSimulated ? "Sandbox Account" : "Verified Account"}
                  </div>
                </div>
              </div>

              <button
                onClick={handleSignOut}
                className="p-1.5 hover:bg-stone-850 rounded-lg text-stone-400 hover:text-white transition-all cursor-pointer"
                title="Log Out of system"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Right Side Main Canvas content block */}
      <div className="flex-1 h-screen overflow-y-auto flex flex-col relative bg-[#faf9f6]/40 min-w-0">
        
        {/* Sleek Top bar layout */}
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-stone-200/50 h-14 flex items-center justify-between px-4 shrink-0 shadow-sm">
          <div className="flex items-center gap-3">
            {user && (
              <button
                onClick={() => setSidebarOpen(prev => !prev)}
                className="p-1.5 hover:bg-stone-100 rounded-lg text-stone-600 transition-all cursor-pointer"
                title="Toggle left workspace sidebar"
              >
                <Menu className="w-4 h-4" />
              </button>
            )}
            
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-stone-850 font-mono tracking-tight uppercase bg-stone-100 px-2 py-0.5 rounded border border-stone-200">
                {activeTab === "builder" && "Workspace Builder"}
                {activeTab === "chat" && "AI Co-Driver Terminal"}
                {activeTab === "admin" && "Master Owner Admin Console"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-1.5 text-xs">
                {user.email === "vivekgoswamirk@gmail.com" && (
                  <span className="hidden sm:inline bg-amber-50 text-amber-700 text-[10px] font-bold uppercase px-2 py-0.5 rounded border border-amber-200/40 animate-pulse">
                     ⭐ Lead Owner
                  </span>
                )}
                <span className="hidden sm:inline text-stone-500 truncate font-sans font-medium" title={user.email}>
                  {user.email}
                </span>
              </div>
            ) : (
              <button
                onClick={handleGoogleSignIn}
                className="flex items-center gap-1 px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-sm transition-all"
              >
                <span className="font-bold text-red-400">G</span>
                <span>Sign In</span>
              </button>
            )}
          </div>
        </header>

        {/* Dynamic Frame Context body */}
        <main className="max-w-7xl w-full mx-auto px-4 py-6 sm:p-6 md:p-8 flex-1 flex flex-col">
          {authError && (
            <div className="mb-6 bg-stone-50 border border-stone-200 p-4 rounded-xl text-xs text-stone-600 flex items-start gap-2.5 max-w-xl mx-auto animate__animated animate__fadeIn">
              <AlertCircle className="w-4 h-4 text-stone-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-stone-850">Google Sign-In Context Notice</p>
                <p className="mt-1 pb-2 leading-relaxed">{authError}</p>
                <button 
                  onClick={() => { setShowSimulateModal(true); setAuthError(null); }}
                  className="bg-stone-900 hover:bg-stone-800 text-white px-3 py-1 rounded font-medium text-[10px]"
                >
                  Sign in with simulated Google Email instead
                </button>
              </div>
            </div>
          )}

          <AnimatePresence mode="wait">
            {!user ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="max-w-md mx-auto my-12 bg-white border border-stone-200/80 p-8 rounded-2xl shadow-sm text-center space-y-6"
              >
                <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-stone-200/80 mx-auto shadow-md flex items-center justify-center bg-[#141414] transition-all hover:scale-105 duration-300">
                  <img src={logoImg} alt="Santoshi AI Logo" className="w-full h-full object-cover scale-[1.05]" referrerPolicy="no-referrer" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-xl font-bold tracking-tight text-stone-950">Unlock Santoshi AI Workspace</h2>
                  <p className="text-xs text-stone-500 leading-relaxed balance">
                    Sign in with your Google account to persist, host, design, and compile high fidelity landing pages.
                  </p>
                </div>

                <div className="pt-2">
                  <button
                    onClick={handleGoogleSignIn}
                    className="w-full py-3 bg-stone-900 hover:bg-stone-800 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-2.5 transition-all shadow-sm cursor-pointer"
                  >
                    <span className="font-bold text-red-400 text-sm">G</span>
                    <span>Continue with Google</span>
                  </button>
                </div>

                <div className="text-stone-400 text-[10px] uppercase font-semibold font-mono tracking-wider pt-2">
                  Or
                </div>

                <div>
                  <button
                    onClick={() => setShowSimulateModal(true)}
                    className="text-stone-500 hover:text-stone-900 underline text-xs font-semibold cursor-pointer"
                  >
                    Enter test Google credentials (Sandbox Mode)
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex flex-col"
              >
                {activeTab === "builder" && (
                  <AIBuilder 
                    currentUser={user} 
                    selectedProjectId={selectedProjectId}
                    onClearSelectedProjectId={() => setSelectedProjectId(null)}
                    startNewDesignTrigger={startNewDesignTrigger}
                  />
                )}
                {activeTab === "chat" && <AIChat />}
                {activeTab === "admin" && user.email === "vivekgoswamirk@gmail.com" && <AdminPanel />}
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Aesthetic Simple Footer is integrated perfectly */}
        <footer className="mt-auto border-t border-stone-200/60 bg-white/30 py-4.5">
          <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-400 font-mono">
            <span>&copy; 2026 Santoshi AI. All rights reserved.</span>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
                Systems Operational
              </span>
            </div>
          </div>
        </footer>

      </div>

      {/* Simulated Login Modal overlay */}
      {showSimulateModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-stone-200 rounded-2xl max-w-sm w-full p-6 shadow-xl space-y-4">
            <div>
              <h3 className="font-bold text-sm text-stone-900">Sandbox Google LogIn</h3>
              <p className="text-xs text-stone-500 mt-1 font-sans">Specify custom simulated user Google context for immediate workspace activation.</p>
            </div>
            <form onSubmit={handleSimulatedLoginSubmit} className="space-y-3">
              <div>
                <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-1">Google Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. user@gmail.com"
                  value={simulatedEmailInput}
                  onChange={(e) => setSimulatedEmailInput(e.target.value)}
                  className="w-full bg-stone-50 max-h-10 text-stone-800 text-xs rounded-xl border border-stone-200 p-2.5 outline-none focus:border-stone-900 focus:bg-white transition-all block font-sans"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => { setShowSimulateModal(false); setAuthError(null); }}
                  className="px-3.5 py-2 hover:bg-stone-100 rounded-lg text-stone-600 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-lg transition-all cursor-pointer"
                >
                  Continue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
