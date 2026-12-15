import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { CreatePollPage } from './pages/CreatePollPage';
import { DashboardPage } from './pages/DashboardPage';
import { EditPollPage } from './pages/EditPollPage';
import { LandingPage } from './pages/LandingPage';
import { LiveResultsPage } from './pages/LiveResultsPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PollDetailPage } from './pages/PollDetailPage';
import { PublicVotePage } from './pages/PublicVotePage';
import { SignupPage } from './pages/SignupPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/polls/new"
            element={
              <ProtectedRoute>
                <CreatePollPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/polls/:id/edit"
            element={
              <ProtectedRoute>
                <EditPollPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/polls/:id"
            element={
              <ProtectedRoute>
                <PollDetailPage />
              </ProtectedRoute>
            }
          />

          <Route path="/vote/:slug" element={<PublicVotePage />} />
          <Route path="/results/:id" element={<LiveResultsPage />} />
          <Route path="/results/slug/:slug" element={<LiveResultsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
