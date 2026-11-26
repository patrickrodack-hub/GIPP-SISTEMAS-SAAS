// Server-side Admin Session Manager
// Keeps the signed Bearer token strictly in JavaScript memory (never in localStorage or sessionStorage).

export interface AdminSessionStatus {
  configured: boolean;
  envOverride: boolean;
  authenticated: boolean;
  role: string | null;
}

let inMemoryAdminToken: string | null = null;
const listeners = new Set<(authenticated: boolean) => void>();

function notifyListeners() {
  const authed = Boolean(inMemoryAdminToken);
  listeners.forEach((fn) => {
    try {
      fn(authed);
    } catch {
      // ignore listener errors
    }
  });
}

export function hasAdminToken(): boolean {
  return Boolean(inMemoryAdminToken);
}

export function getAdminAuthHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
    ...extra,
  };
  if (inMemoryAdminToken) {
    headers['Authorization'] = `Bearer ${inMemoryAdminToken}`;
  }
  return headers;
}

export function onAdminAuthChange(listener: (authenticated: boolean) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function getAdminSessionStatus(): Promise<AdminSessionStatus> {
  try {
    const res = await fetch('/api/auth/admin-status', {
      method: 'GET',
      headers: getAdminAuthHeaders(),
    });
    if (!res.ok) {
      return { configured: true, envOverride: false, authenticated: false, role: null };
    }
    const data = await res.json();
    if (!data.authenticated && inMemoryAdminToken) {
      inMemoryAdminToken = null;
      notifyListeners();
    }
    return {
      configured: Boolean(data.configured),
      envOverride: Boolean(data.envOverride),
      authenticated: Boolean(data.authenticated),
      role: data.role || null,
    };
  } catch {
    return { configured: true, envOverride: false, authenticated: false, role: null };
  }
}

export async function claimInitialAdminPasscode(
  passcode: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch('/api/auth/admin-claim', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({ passcode }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success || !data.token) {
      return { success: false, error: data.error || 'Não foi possível definir a senha administrativa.' };
    }
    inMemoryAdminToken = String(data.token);
    notifyListeners();
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Erro de comunicação com o servidor.' };
  }
}

export async function loginAdminSession(
  passcode: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch('/api/auth/admin-login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({ passcode }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success || !data.token) {
      return { success: false, error: data.error || 'Senha administrativa inválida.' };
    }
    inMemoryAdminToken = String(data.token);
    notifyListeners();
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Erro de comunicação com o servidor.' };
  }
}

export async function logoutAdminSession(): Promise<void> {
  const tokenToRevoke = inMemoryAdminToken;
  inMemoryAdminToken = null;
  notifyListeners();
  if (tokenToRevoke) {
    try {
      await fetch('/api/auth/admin-logout', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${tokenToRevoke}`,
          'X-Requested-With': 'XMLHttpRequest',
        },
      });
    } catch {
      // Best-effort revocation
    }
  }
}
