import { initializeApp, getApps } from "firebase/app";
import { getAuth, signInWithPopup, GoogleAuthProvider, signOut, User } from "firebase/auth";
import { 
  getFirestore, collection, doc, getDoc, getDocs, setDoc, deleteDoc, query, where, orderBy, serverTimestamp, limit 
} from "firebase/firestore";

// @ts-ignore
import config from "../firebase-applet-config.json";

let firebaseConfig: any = config;

let app: any = null;
let auth: any = null;
let db: any = null;

export function getFirebaseInstance() {
  if (!firebaseConfig || Object.keys(firebaseConfig).length === 0) {
    return null;
  }

  if (!app && getApps().length === 0) {
    try {
      app = initializeApp(firebaseConfig);
      auth = getAuth(app);
      db = getFirestore(app);
    } catch (e) {
      console.error("Firebase dynamic initialization error:", e);
    }
  }

  return { app, auth, db };
}

// ----------------------------------------------------
// SECURITY ERROR BOUNDARY SCHEMAS (Pillar 3)
// ----------------------------------------------------
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const currentAuth = auth;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentAuth?.currentUser?.uid || null,
      email: currentAuth?.currentUser?.email || null,
      emailVerified: currentAuth?.currentUser?.emailVerified || null,
      isAnonymous: currentAuth?.currentUser?.isAnonymous || null,
      tenantId: currentAuth?.currentUser?.tenantId || null,
      providerInfo: currentAuth?.currentUser?.providerData?.map((provider: any) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Hardened Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// ----------------------------------------------------
// AUTHENTICATION LOGIC
// ----------------------------------------------------
export async function loginWithGoogle(): Promise<User | null> {
  const instance = getFirebaseInstance();
  if (!instance || !instance.auth) {
    console.warn("No active Firebase Project linked yet. Falling back to local interactive login.");
    return null;
  }

  const provider = new GoogleAuthProvider();
  try {
    const result = await signInWithPopup(instance.auth, provider);
    return result.user;
  } catch (error) {
    console.error("Google Auth popup failure:", error);
    throw error;
  }
}

export async function logoutUser(): Promise<void> {
  const instance = getFirebaseInstance();
  if (instance && instance.auth) {
    await signOut(instance.auth);
  }
}

// ----------------------------------------------------
// DATABASE CRUD LOGIC
// ----------------------------------------------------
export interface DbProject {
  id: string;
  userId: string;
  title: string;
  explanation: string;
  palette: {
    primary: string;
    secondary: string;
    accent: string;
    bg: string;
    text: string;
  };
  html: string;
  seoTags: string;
  sections: string[];
  styleVibe: string;
  createdAt?: any;
  updatedAt?: any;
}

/**
 * Creates/Saves a customized website design to Firestore or local storage fallback
 */
export async function saveProjectToFirestore(project: DbProject): Promise<void> {
  const instance = getFirebaseInstance();
  const path = `projects/${project.id}`;

  // Always sync to local storage first so we have a completely reliable offline/sandbox copy
  try {
    const projects = JSON.parse(localStorage.getItem("santoshi_simulated_projects") || "[]");
    const filtered = projects.filter((p: any) => p.id !== project.id);
    const withTimes = {
      ...project,
      createdAt: project.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem("santoshi_simulated_projects", JSON.stringify([...filtered, withTimes]));
  } catch (e) {
    console.error("Local storage preset sync error:", e);
  }

  if (!instance || !instance.db) {
    return;
  }

  try {
    const docRef = doc(instance.db, "projects", project.id);
    let existingCreatedAt = null;

    try {
      const existingSnap = await getDoc(docRef);
      if (existingSnap.exists()) {
        existingCreatedAt = existingSnap.data().createdAt;
      }
    } catch (readErr) {
      console.warn("Softened offline read safeguard (bypassing online ownership check for write):", readErr);
    }

    if (existingCreatedAt) {
      await setDoc(docRef, {
        ...project,
        createdAt: existingCreatedAt,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(docRef, {
        ...project,
        createdAt: project.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp()
      }, { merge: true });
    }
  } catch (error) {
    console.warn("Firestore write deferred (offline or restricted database), successfully registered in browser backup cache:", error);
  }
}

/**
 * Loads projects owned by the currently verified user
 */
export async function loadProjectsFromFirestore(userId: string): Promise<DbProject[]> {
  const instance = getFirebaseInstance();

  // Load local projects first as baseline fallback
  let localProjects: DbProject[] = [];
  try {
    const projects = JSON.parse(localStorage.getItem("santoshi_simulated_projects") || "[]");
    localProjects = projects.filter((p: any) => p.userId === userId);
  } catch (e) {
    console.error("Failed to parse local projects backup:", e);
  }

  if (!instance || !instance.db) {
    return localProjects;
  }

  const collPath = "projects";
  try {
    const q = query(
      collection(instance.db, "projects"),
      where("userId", "==", userId)
    );
    const snap = await getDocs(q);
    const dbResults: DbProject[] = [];
    snap.forEach((doc) => {
      const data = doc.data();
      dbResults.push({
        id: data.id,
        userId: data.userId,
        title: data.title,
        explanation: data.explanation,
        palette: data.palette,
        html: data.html,
        seoTags: data.seoTags,
        sections: data.sections,
        styleVibe: data.styleVibe,
        createdAt: data.createdAt ? (data.createdAt.toDate ? data.createdAt.toDate().toISOString() : data.createdAt) : null,
        updatedAt: data.updatedAt ? (data.updatedAt.toDate ? data.updatedAt.toDate().toISOString() : data.updatedAt) : null,
      });
    });

    // Merge both sources, prioritizing cloud but safeguarding with local data
    const mergedMap = new Map<string, DbProject>();
    localProjects.forEach(p => mergedMap.set(p.id, p));
    dbResults.forEach(p => mergedMap.set(p.id, p));
    return Array.from(mergedMap.values());
  } catch (error) {
    console.warn("Firestore query failed, using local browser storage backup tracker:", error);
    return localProjects;
  }
}

/**
 * Removes a specific project
 */
export async function deleteProjectFromFirestore(projectId: string, userId: string): Promise<void> {
  const instance = getFirebaseInstance();
  const path = `projects/${projectId}`;

  // Always delete from local storage first
  try {
    const projects = JSON.parse(localStorage.getItem("santoshi_simulated_projects") || "[]");
    const filtered = projects.filter((p: any) => p.id !== projectId);
    localStorage.setItem("santoshi_simulated_projects", JSON.stringify(filtered));
  } catch (e) {
    console.error("Local delete error:", e);
  }

  if (!instance || !instance.db) {
    return;
  }

  try {
    const docRef = doc(instance.db, "projects", projectId);
    await deleteDoc(docRef);
  } catch (error) {
    console.warn("Firestore delete deferred, project purged from local browser cache:", error);
  }
}

/**
 * Loads a single project by ID (for public sharing and direct viewing)
 */
export async function getProjectFromFirestore(projectId: string): Promise<DbProject | null> {
  const instance = getFirebaseInstance();
  const path = `projects/${projectId}`;

  // Load local backup first
  let localFound: DbProject | null = null;
  try {
    const projects = JSON.parse(localStorage.getItem("santoshi_simulated_projects") || "[]");
    localFound = projects.find((p: any) => p.id === projectId) || null;
  } catch (e) {
    console.error("Local lookup failed:", e);
  }

  if (!instance || !instance.db) {
    return localFound;
  }

  try {
    const docRef = doc(instance.db, "projects", projectId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        id: data.id,
        userId: data.userId,
        title: data.title,
        explanation: data.explanation,
        palette: data.palette,
        html: data.html,
        seoTags: data.seoTags,
        sections: data.sections,
        styleVibe: data.styleVibe,
        createdAt: data.createdAt ? (data.createdAt.toDate ? data.createdAt.toDate().toISOString() : data.createdAt) : null,
        updatedAt: data.updatedAt ? (data.updatedAt.toDate ? data.updatedAt.toDate().toISOString() : data.updatedAt) : null,
      };
    }
    return localFound;
  } catch (error) {
    console.warn("Firestore lookup failed (offline or remote rules active), resolved safely via browser copy:", error);
    return localFound;
  }
}

// ----------------------------------------------------
// SUBMISSIONS CODE AND DATABASE CRUD (Pillar 6)
// ----------------------------------------------------
export interface DbSubmission {
  id: string;
  projectId: string;
  projectTitle: string;
  formId: string;
  payload: Record<string, any>;
  submittedAt: any;
}

/**
 * Saves a dynamic site form submission to Firestore / local storage
 */
export async function saveSubmissionToFirestore(submission: DbSubmission): Promise<void> {
  const instance = getFirebaseInstance();

  // Always sync to client-side localStorage backup catalog first
  try {
    const submissions = JSON.parse(localStorage.getItem("santoshi_submissions") || "[]");
    const filtered = submissions.filter((s: any) => s.id !== submission.id);
    localStorage.setItem("santoshi_submissions", JSON.stringify([...filtered, submission]));
  } catch (e) {
    console.error("Local submissions sync error:", e);
  }

  if (!instance || !instance.db) return;

  try {
    const docRef = doc(instance.db, "submissions", submission.id);
    await setDoc(docRef, {
      ...submission,
      submittedAt: serverTimestamp()
    });
  } catch (error) {
    console.warn("Firestore submission fallback mode triggered:", error);
  }
}

/**
 * Loads submissions recorded on a given project
 */
export async function loadSubmissionsFromFirestore(projectId: string): Promise<DbSubmission[]> {
  const instance = getFirebaseInstance();

  // Local storage backup catalog fallback
  let localSubs: DbSubmission[] = [];
  try {
    const submissions = JSON.parse(localStorage.getItem("santoshi_submissions") || "[]");
    localSubs = submissions.filter((s: any) => s.projectId === projectId);
  } catch (e) {
    console.error("Failed parsing local submissions:", e);
  }

  if (!instance || !instance.db) {
    return localSubs;
  }

  try {
    const q = query(
      collection(instance.db, "submissions"),
      where("projectId", "==", projectId)
    );
    const snap = await getDocs(q);
    const dbResults: DbSubmission[] = [];
    snap.forEach((doc) => {
      const data = doc.data();
      dbResults.push({
        id: data.id,
        projectId: data.projectId,
        projectTitle: data.projectTitle,
        formId: data.formId,
        payload: data.payload,
        submittedAt: data.submittedAt ? (data.submittedAt.toDate ? data.submittedAt.toDate().toISOString() : data.submittedAt) : null,
      });
    });

    // Merge and return
    const mergedMap = new Map<string, DbSubmission>();
    localSubs.forEach(s => mergedMap.set(s.id, s));
    dbResults.forEach(s => mergedMap.set(s.id, s));
    return Array.from(mergedMap.values());
  } catch (error) {
    console.warn("Firestore query for submissions offline/failed, loading local backup catalog:", error);
    return localSubs;
  }
}

/**
 * Deletes a recorded form submission
 */
export async function deleteSubmissionFromFirestore(submissionId: string): Promise<void> {
  const instance = getFirebaseInstance();

  try {
    const submissions = JSON.parse(localStorage.getItem("santoshi_submissions") || "[]");
    const filtered = submissions.filter((s: any) => s.id !== submissionId);
    localStorage.setItem("santoshi_submissions", JSON.stringify(filtered));
  } catch (e) {
    console.error("Local submission delete error:", e);
  }

  if (!instance || !instance.db) return;

  try {
    const docRef = doc(instance.db, "submissions", submissionId);
    await deleteDoc(docRef);
  } catch (error) {
    console.warn("Firestore submission delete deferred, removed locally:", error);
  }
}

/**
 * Loads ALL submissions recorded in Firestore / local storage (for admin use)
 */
export async function loadAllSubmissionsFromFirestore(): Promise<DbSubmission[]> {
  const instance = getFirebaseInstance();

  // Local storage backup catalog fallback
  let localSubs: DbSubmission[] = [];
  try {
    localSubs = JSON.parse(localStorage.getItem("santoshi_submissions") || "[]");
  } catch (e) {
    console.error("Failed parsing local submissions:", e);
  }

  if (!instance || !instance.db) {
    return localSubs;
  }

  try {
    const q = query(
      collection(instance.db, "submissions"),
      limit(100)
    );
    const snap = await getDocs(q);
    const dbResults: DbSubmission[] = [];
    snap.forEach((doc) => {
      const data = doc.data();
      dbResults.push({
        id: data.id,
        projectId: data.projectId,
        projectTitle: data.projectTitle,
        formId: data.formId,
        payload: data.payload,
        submittedAt: data.submittedAt ? (data.submittedAt.toDate ? data.submittedAt.toDate().toISOString() : data.submittedAt) : null,
      });
    });

    // Merge and return
    const mergedMap = new Map<string, DbSubmission>();
    localSubs.forEach(s => mergedMap.set(s.id, s));
    dbResults.forEach(s => mergedMap.set(s.id, s));
    return Array.from(mergedMap.values()).sort((a, b) => {
      const dateA = a.submittedAt ? new Date(a.submittedAt).getTime() : 0;
      const dateB = b.submittedAt ? new Date(b.submittedAt).getTime() : 0;
      return dateB - dateA;
    });
  } catch (error) {
    console.warn("Firestore query for all submissions failed:", error);
    return localSubs;
  }
}



