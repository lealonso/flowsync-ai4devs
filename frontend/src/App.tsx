import { Navigate, Route, Routes } from 'react-router-dom';
import LoginPage from '@/pages/login-page';
import ProfilePage from '@/pages/profile-page';
import SignupPage from '@/pages/signup-page';
import ProtectedRoute from '@/routes/protected-route';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;
