import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/context/auth-context';

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { token, isBootstrapping } = useAuth();

  if (isBootstrapping) return null;
  if (!token) return <Navigate to="/login" replace />;

  return <>{children}</>;
}
