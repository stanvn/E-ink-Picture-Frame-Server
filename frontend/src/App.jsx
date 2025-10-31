import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';
import DashboardPage from './pages/DashboardPage';
import FramesPage from './pages/FramesPage';
import PhotosPage from './pages/PhotosPage';
import FrameDetailPage from './pages/FrameDetailPage';

function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="frames" element={<FramesPage />} />
  <Route path="frames/:frameId" element={<FrameDetailPage />} />
        <Route path="photos" element={<PhotosPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
