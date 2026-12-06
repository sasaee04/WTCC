import { UserRole } from '../types/nexus';

export interface ApiContext {
  token: string | null;
  wtcCode: string;
  role: UserRole;
}

export async function apiRequest<T>(
  path: string,
  ctx: ApiContext,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-wtc-tenant': ctx.wtcCode,
    'x-demo-role': ctx.role,
    ...(options.headers as Record<string, string> | undefined),
  };

  if (ctx.token) {
    headers['Authorization'] = `Bearer ${ctx.token}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with HTTP ${res.status}`);
  }
  return data as T;
}
