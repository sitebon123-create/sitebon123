import { Navigate } from 'react-router-dom';
import { AdminAuthGate } from '../components/admin/AdminAuthGate';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';

export function AdminLoginPage() {
  const { user, isAdmin, loading } = useAuth();

  if (isSupabaseConfigured && !loading && user && isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  return <AdminAuthGate />;
}
