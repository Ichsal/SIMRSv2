// ============================================================
// lib/auth.ts — Sistem autentikasi berbasis localStorage
// Level: admin | manajer | viewer
// ============================================================

export type UserRole = "admin" | "manajer" | "viewer";

// Daftar semua menu yang bisa dikontrol visibilitasnya oleh admin
export type MenuKey =
  | "kgb"
  | "absensi"
  | "import"
  | "upload"
  | "ruangan"
  | "setup_sheets";

export const MENU_LABEL: Record<MenuKey, string> = {
  kgb:          "KGB (Kenaikan Gaji Berkala)",
  absensi:      "Cuti, Izin & Sakit",
  import:       "Import Data",
  upload:       "Upload Dokumen",
  ruangan:      "Kelola Ruangan",
  setup_sheets: "Setup Google Sheets",
};

// Default: semua menu tampil untuk semua role
export const DEFAULT_MENU_VISIBILITY: Record<MenuKey, boolean> = {
  kgb:          true,
  absensi:      true,
  import:       true,
  upload:       true,
  ruangan:      true,
  setup_sheets: true,
};

export interface User {
  id: string;
  nama: string;
  username: string;
  password: string; // disimpan sebagai plain text (app internal, no sensitive data)
  role: UserRole;
  createdAt: string;
  aktif: boolean;
  /** Menu yang diizinkan tampil untuk user ini (override default per-role) */
  menuVisibility?: Partial<Record<MenuKey, boolean>>;
}

export interface SessionUser {
  id: string;
  nama: string;
  username: string;
  role: UserRole;
  menuVisibility?: Partial<Record<MenuKey, boolean>>;
}

const LS_USERS_KEY = "simrs_users";
const LS_SESSION_KEY = "simrs_session";
const LS_AUDIT_KEY = "simrs_audit_log";

// ── Audit Log ─────────────────────────────────────────────────────────────
export interface AuditEntry {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  action: string;   // "LOGIN" | "LOGOUT" | "CREATE_USER" | "UPDATE_USER" | "DELETE_USER" | "CHANGE_PASSWORD"
  target?: string;  // obyek yang terkena aksi
  detail?: string;
}

function getAuditLog(): AuditEntry[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(LS_AUDIT_KEY) || "[]"); } catch { return []; }
}

function appendAudit(entry: Omit<AuditEntry, "id" | "timestamp">): void {
  const log = getAuditLog();
  log.unshift({ ...entry, id: crypto.randomUUID(), timestamp: new Date().toISOString() });
  // Simpan maksimal 500 entri terakhir
  localStorage.setItem(LS_AUDIT_KEY, JSON.stringify(log.slice(0, 500)));
}

// ── Password Hashing (SHA-256 via Web Crypto) ─────────────────────────────
async function hashPassword(plain: string): Promise<string> {
  if (typeof window === "undefined") return plain;
  const msgBuffer = new TextEncoder().encode(plain);
  const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function verifyPassword(plain: string, hashed: string): Promise<boolean> {
  // Backward-compat: plain text passwords (sebelum migrasi) — panjang SHA-256 = 64 char hex
  if (hashed.length !== 64) return plain === hashed;
  return (await hashPassword(plain)) === hashed;
}

/** Migrasi satu kali: hash semua password plain yang belum di-hash */
async function migratePasswords(): Promise<void> {
  if (typeof window === "undefined") return;
  const users = getUsers();
  let changed = false;
  const migrated = await Promise.all(
    users.map(async (u) => {
      if (u.password.length !== 64) {
        changed = true;
        return { ...u, password: await hashPassword(u.password) };
      }
      return u;
    })
  );
  if (changed) saveUsers(migrated);
}

// ── Hak akses per role ─────────────────────────────────────────────────────
export const PERMISSIONS: Record<UserRole, {
  canAdd: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canImport: boolean;
  canUpload: boolean;
  canManageRuangan: boolean;
  canSetupSheets: boolean;
  canManageUsers: boolean;
}> = {
  admin: {
    canAdd: true,
    canEdit: true,
    canDelete: true,
    canImport: true,
    canUpload: true,
    canManageRuangan: true,
    canSetupSheets: true,
    canManageUsers: true,
  },
  manajer: {
    canAdd: true,
    canEdit: true,
    canDelete: false,
    canImport: true,
    canUpload: true,
    canManageRuangan: false,
    canSetupSheets: false,
    canManageUsers: false,
  },
  viewer: {
    canAdd: false,
    canEdit: false,
    canDelete: false,
    canImport: false,
    canUpload: false,
    canManageRuangan: false,
    canSetupSheets: false,
    canManageUsers: false,
  },
};

export const ROLE_LABEL: Record<UserRole, string> = {
  admin: "Administrator",
  manajer: "Manajer",
  viewer: "Viewer",
};

export const ROLE_COLOR: Record<UserRole, string> = {
  admin: "oklch(0.45 0.18 240)",
  manajer: "oklch(0.55 0.15 195)",
  viewer: "oklch(0.55 0.12 150)",
};

// ── Default admin (pertama kali app dibuka) ────────────────────────────────
const DEFAULT_USERS: User[] = [
  {
    id: "1",
    nama: "Administrator",
    username: "admin",
    password: "admin123",
    role: "admin",
    createdAt: new Date().toISOString(),
    aktif: true,
  },
];

// ── CRUD Users ─────────────────────────────────────────────────────────────
function getUsers(): User[] {
  if (typeof window === "undefined") return DEFAULT_USERS;
  try {
    const raw = localStorage.getItem(LS_USERS_KEY);
    if (!raw) {
      localStorage.setItem(LS_USERS_KEY, JSON.stringify(DEFAULT_USERS));
      return DEFAULT_USERS;
    }
    return JSON.parse(raw) as User[];
  } catch {
    return DEFAULT_USERS;
  }
}

function saveUsers(users: User[]): void {
  localStorage.setItem(LS_USERS_KEY, JSON.stringify(users));
}

export const authService = {
  // ── Inisialisasi (panggil sekali saat app mount)
  async init(): Promise<void> {
    await migratePasswords();
  },

  // ── Login (async karena SHA-256)
  async login(username: string, password: string): Promise<SessionUser | null> {
    const users = getUsers();
    const user = users.find(
      (u) => u.username.toLowerCase() === username.toLowerCase() && u.aktif
    );
    if (!user) return null;
    const valid = await verifyPassword(password, user.password);
    if (!valid) return null;
    const session: SessionUser = {
      id: user.id,
      nama: user.nama,
      username: user.username,
      role: user.role,
      menuVisibility: user.menuVisibility,
    };
    localStorage.setItem(LS_SESSION_KEY, JSON.stringify(session));
    appendAudit({ userId: user.id, userName: user.nama, action: "LOGIN" });
    return session;
  },

  // ── Helper: apakah menu tertentu terlihat oleh user?
  isMenuVisible(user: SessionUser, key: MenuKey): boolean {
    if (user.role === "admin") return true;
    if (user.menuVisibility && key in user.menuVisibility) {
      return user.menuVisibility[key] ?? true;
    }
    return DEFAULT_MENU_VISIBILITY[key];
  },

  // ── Logout
  logout(session?: SessionUser): void {
    if (session) appendAudit({ userId: session.id, userName: session.nama, action: "LOGOUT" });
    localStorage.removeItem(LS_SESSION_KEY);
  },

  // ── Ambil sesi aktif
  getSession(): SessionUser | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem(LS_SESSION_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as SessionUser;
    } catch {
      return null;
    }
  },

  // ── Refresh session dari data user terbaru (untuk update menuVisibility real-time)
  refreshSession(userId: string): SessionUser | null {
    const users = getUsers();
    const user = users.find((u) => u.id === userId);
    if (!user) return null;
    const session: SessionUser = {
      id: user.id, nama: user.nama, username: user.username,
      role: user.role, menuVisibility: user.menuVisibility,
    };
    localStorage.setItem(LS_SESSION_KEY, JSON.stringify(session));
    return session;
  },

  // ── CRUD Users (khusus admin)
  getAllUsers(): User[] {
    return getUsers();
  },

  async createUser(data: Omit<User, "id" | "createdAt">, actorSession?: SessionUser): Promise<User> {
    const users = getUsers();
    const existing = users.find((u) => u.username.toLowerCase() === data.username.toLowerCase());
    if (existing) throw new Error("Username sudah digunakan");
    const hashedPassword = await hashPassword(data.password);
    const newUser: User = {
      ...data,
      password: hashedPassword,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    saveUsers([...users, newUser]);
    if (actorSession) appendAudit({ userId: actorSession.id, userName: actorSession.nama, action: "CREATE_USER", target: data.username });
    return newUser;
  },

  updateUser(id: string, data: Partial<User>, actorSession?: SessionUser): User | null {
    const users = getUsers();
    const idx = users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    if (data.username) {
      const conflict = users.find((u) => u.username.toLowerCase() === data.username!.toLowerCase() && u.id !== id);
      if (conflict) throw new Error("Username sudah digunakan");
    }
    users[idx] = { ...users[idx], ...data };
    saveUsers(users);
    if (actorSession) appendAudit({ userId: actorSession.id, userName: actorSession.nama, action: "UPDATE_USER", target: users[idx].username });
    return users[idx];
  },

  deleteUser(id: string, actorSession?: SessionUser): void {
    const users = getUsers();
    const admins = users.filter((u) => u.role === "admin" && u.aktif);
    const target = users.find((u) => u.id === id);
    if (target?.role === "admin" && admins.length <= 1) {
      throw new Error("Tidak dapat menghapus satu-satunya admin aktif");
    }
    saveUsers(users.filter((u) => u.id !== id));
    if (actorSession && target) appendAudit({ userId: actorSession.id, userName: actorSession.nama, action: "DELETE_USER", target: target.username });
  },

  async changePassword(id: string, oldPassword: string, newPassword: string, actorSession?: SessionUser): Promise<void> {
    const users = getUsers();
    const idx = users.findIndex((u) => u.id === id);
    if (idx === -1) throw new Error("User tidak ditemukan");
    const valid = await verifyPassword(oldPassword, users[idx].password);
    if (!valid) throw new Error("Password lama tidak cocok");
    users[idx].password = await hashPassword(newPassword);
    saveUsers(users);
    if (actorSession) appendAudit({ userId: actorSession.id, userName: actorSession.nama, action: "CHANGE_PASSWORD", target: users[idx].username });
  },

  // ── Audit log
  getAuditLog(): AuditEntry[] {
    return getAuditLog();
  },
};
