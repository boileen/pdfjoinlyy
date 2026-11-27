import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { AppProvider } from './app/providers';
import { HomePage } from './pages/HomePage';
import { MergePage } from './pages/MergePage';
import { SplitPage } from './pages/SplitPage';
import { ToolsPage } from './pages/ToolsPage';
import { ToolPage } from './pages/ToolPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { WorkspaceShell } from './app/WorkspaceShell';
import { Meta } from './seo/Meta';

function App() {
  return (
    <HelmetProvider>
      <AppProvider>
        <BrowserRouter>
          <Meta />
          <WorkspaceShell>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/merge-pdf" element={<MergePage />} />
              <Route path="/split-pdf" element={<SplitPage />} />
              <Route path="/extract" element={<Navigate to="/split-pdf" replace />} />
              <Route path="/tools" element={<ToolsPage />} />
              <Route path="/tools/extract" element={<Navigate to="/split-pdf" replace />} />
              <Route path="/tools/:toolId" element={<ToolPage />} />
              <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </WorkspaceShell>
        </BrowserRouter>
      </AppProvider>
    </HelmetProvider>
  );
}

export default App;
