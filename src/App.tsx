import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { AppProvider } from './app/providers';
import { HomePage } from './pages/HomePage';
import { MergePage } from './pages/MergePage';
import { SplitPage } from './pages/SplitPage';
import { ToolsPage } from './pages/ToolsPage';
import { ToolPage } from './pages/ToolPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { WorkspaceShell } from './app/WorkspaceShell';
import { Meta } from './seo/Meta';

const BlogIndexPage = lazy(() => import('./pages/BlogIndexPage').then((m) => ({ default: m.BlogIndexPage })));
const BlogPostPage = lazy(() => import('./pages/BlogPostPage').then((m) => ({ default: m.BlogPostPage })));

function App() {
  return (
    <HelmetProvider>
      <AppProvider>
        <BrowserRouter>
          <Meta />
          <WorkspaceShell>
            <Suspense fallback={<div className="mx-auto max-w-3xl px-4 py-10 text-body">Loading…</div>}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/merge-pdf" element={<MergePage />} />
                <Route path="/split-pdf" element={<SplitPage />} />
                <Route path="/extract" element={<Navigate to="/split-pdf" replace />} />
                <Route path="/tools" element={<ToolsPage />} />
                <Route path="/tools/extract" element={<Navigate to="/split-pdf" replace />} />
                <Route path="/tools/:toolId" element={<ToolPage />} />
                <Route path="/blog" element={<BlogIndexPage />} />
                <Route path="/blog/:slug" element={<BlogPostPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </WorkspaceShell>
        </BrowserRouter>
      </AppProvider>
    </HelmetProvider>
  );
}

export default App;
