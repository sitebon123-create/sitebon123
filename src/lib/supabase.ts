import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/supabase';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';
const rawTelegram = (import.meta.env.VITE_TELEGRAM_HANDLE as string | undefined)?.trim() ?? '';

function isPlaceholderValue(value: string): boolean {
  const lower = value.toLowerCase();
  return (
    !value ||
    lower.includes('your-project') ||
    lower.includes('your_supabase') ||
    lower.includes('placeholder') ||
    lower === 'my_supabase_url'
  );
}

function isValidSupabaseUrl(value: string): boolean {
  if (isPlaceholderValue(value)) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isValidAnonKey(value: string): boolean {
  if (isPlaceholderValue(value)) return false;
  return value.length >= 20;
}

export interface SupabaseEnvValidation {
  configured: boolean;
  isProduction: boolean;
  hasValidUrl: boolean;
  hasValidAnonKey: boolean;
  hasTelegramHandle: boolean;
  missingVars: string[];
  issues: string[];
}

export function validateSupabaseEnv(): SupabaseEnvValidation {
  const hasValidUrl = isValidSupabaseUrl(rawUrl);
  const hasValidAnonKey = isValidAnonKey(rawAnonKey);
  const hasTelegramHandle = rawTelegram.length > 0;

  const missingVars: string[] = [];
  const issues: string[] = [];

  if (!rawUrl) {
    missingVars.push('VITE_SUPABASE_URL');
  } else if (!hasValidUrl) {
    issues.push('VITE_SUPABASE_URL must be a valid https:// Supabase project URL.');
  }

  if (!rawAnonKey) {
    missingVars.push('VITE_SUPABASE_ANON_KEY');
  } else if (!hasValidAnonKey) {
    issues.push('VITE_SUPABASE_ANON_KEY appears incomplete or invalid.');
  }

  return {
    configured: hasValidUrl && hasValidAnonKey,
    isProduction: Boolean(import.meta.env.PROD),
    hasValidUrl,
    hasValidAnonKey,
    hasTelegramHandle,
    missingVars,
    issues,
  };
}

export const supabaseEnv = validateSupabaseEnv();
export const isSupabaseConfigured: boolean = supabaseEnv.configured;

/**
 * Centralized, strongly-typed Supabase browser client.
 * Reads strictly public VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
 * Never place SUPABASE_SERVICE_ROLE_KEY in client-side code or VITE_* variables.
 */
export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createClient<Database>(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;

export interface ConnectionTestResult {
  ok: boolean;
  latencyMs: number;
  error: string | null;
  checkedAt: string;
}

/**
 * Executes a real read-only connectivity check against public.categories
 * to verify live Supabase reachability and RLS read access.
 */
export async function testSupabaseConnection(): Promise<ConnectionTestResult> {
  const checkedAt = new Date().toISOString();
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      latencyMs: 0,
      error:
        'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.',
      checkedAt,
    };
  }

  const startedAt = performance.now();
  try {
    const { error } = await supabase
      .from('categories')
      .select('id', { count: 'exact', head: true });
    const latencyMs = Math.round(performance.now() - startedAt);
    if (error) {
      return {
        ok: false,
        latencyMs,
        error: error.message || 'Supabase query failed.',
        checkedAt,
      };
    }
    return { ok: true, latencyMs, error: null, checkedAt };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Math.round(performance.now() - startedAt),
      error: err instanceof Error ? err.message : 'Network error connecting to Supabase.',
      checkedAt,
    };
  }
}

export function getSupabaseProjectUrl(): string {
  return rawUrl;
}
