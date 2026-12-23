import { onAuthStateChanged, type User } from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type DocumentData,
  type Timestamp,
} from "firebase/firestore";
import { deleteObject, getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { auth, db, storage } from "./firebase";
import { normalizeAppConfig, type AppConfig } from "./projectTypes";

export type CloudProject = {
  id?: string;
  name: string;
  config: AppConfig;
  fileName?: string | null;
  assets?: ProjectAssets;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
};

export type ProjectAsset = {
  name: string;
  path: string;
  url: string;
};

export type ProjectAssets = {
  source?: ProjectAsset;
  icon?: ProjectAsset;
  splash?: ProjectAsset;
};

type ProjectPayload = Pick<CloudProject, "name" | "config" | "fileName" | "assets">;

function projectCollection(userId: string) {
  return collection(db, "users", userId, "projects");
}

function projectDocument(userId: string, projectId: string) {
  return doc(db, "users", userId, "projects", projectId);
}

function requireUser() {
  const user = auth.currentUser;
  if (!user) throw new Error("AUTH_REQUIRED");
  return user;
}

function deserializeProject(id: string, data: DocumentData): CloudProject {
  const assets = data.assets && typeof data.assets === "object" ? data.assets as ProjectAssets : {};
  return {
    id,
    name: typeof data.name === "string" ? data.name : "Aplicativo sem nome",
    config: normalizeAppConfig(data.config),
    fileName: typeof data.fileName === "string" ? data.fileName : null,
    assets,
    createdAt: data.createdAt ?? null,
    updatedAt: data.updatedAt ?? null,
  };
}

/** Salva um novo projeto somente quando existe um usuário autenticado. */
export async function saveProjectToCloud(project: ProjectPayload) {
  const user = requireUser();
  const document = await addDoc(projectCollection(user.uid), {
    name: project.name,
    config: project.config,
    fileName: project.fileName ?? null,
    assets: project.assets ?? {},
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return document.id;
}

/** Atualiza um projeto existente sem substituir sua data de criação. */
export async function updateProjectToCloud(projectId: string, project: ProjectPayload) {
  const user = requireUser();
  await setDoc(
    projectDocument(user.uid, projectId),
    {
      name: project.name,
      config: project.config,
      fileName: project.fileName ?? null,
      assets: project.assets ?? {},
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

/** Busca um projeto do usuário atual pelo ID, respeitando as regras do Firestore. */
export async function getCloudProject(projectId: string): Promise<CloudProject | null> {
  const user = requireUser();
  const result = await getDoc(projectDocument(user.uid, projectId));
  if (!result.exists()) return null;

  return deserializeProject(result.id, result.data());
}

/** Lista os projetos do usuário atual, mais recentes primeiro. */
export async function listCloudProjects(): Promise<CloudProject[]> {
  const user = auth.currentUser;
  if (!user) return [];

  let result;
  try {
    result = await getDocs(query(projectCollection(user.uid), orderBy("updatedAt", "desc"), limit(50)));
  } catch {
    // Documentos antigos podem não possuir updatedAt ou exigir um índice ainda não criado.
    result = await getDocs(query(projectCollection(user.uid), limit(50)));
  }

  return result.docs
    .map((document) => deserializeProject(document.id, document.data()))
    .sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0));
}

/** Exclui um projeto e tenta remover seus arquivos privados correspondentes. */
export async function deleteProjectFromCloud(projectId: string) {
  const user = requireUser();
  const project = await getDoc(projectDocument(user.uid, projectId));
  const data = project.exists() ? project.data() : null;
  const assets = data?.assets && typeof data.assets === "object" ? data.assets as ProjectAssets : {};
  const paths = Object.values(assets).map((asset) => asset?.path).filter((path): path is string => Boolean(path));
  await Promise.allSettled(paths.map((path) => deleteObject(ref(storage, path))));
  await deleteDoc(projectDocument(user.uid, projectId));
}

/** Envia um asset do projeto para uma área privada do usuário. */
export async function uploadProjectAsset(file: File) {
  const user = requireUser();

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const assetRef = ref(storage, `users/${user.uid}/assets/${crypto.randomUUID()}-${safeName}`);
  const snapshot = await uploadBytes(assetRef, file, { contentType: file.type || "application/octet-stream" });

  return {
    name: file.name,
    path: snapshot.ref.fullPath,
    url: await getDownloadURL(snapshot.ref),
  };
}

export function subscribeToFirebaseUser(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

// Mantém o tipo do payload explicitamente serializável para o Firestore.
export function isCloudProject(value: DocumentData): value is CloudProject {
  return typeof value?.name === "string" && typeof value?.config === "object";
}

export function hasFirebaseUser() {
  return Boolean(auth.currentUser);
}

export function isUserProjectPath(pathname: string, userId: string) {
  return pathname.startsWith(`users/${userId}/`);
}
