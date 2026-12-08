import { useCallback, useEffect, useState } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { CgpaCalculatorPage } from '../features/cgpa/CgpaCalculatorPage';
import { MarksPredictorPage } from '../features/marks-predictor/MarksPredictorPage';
import { SgpaCalculatorPage } from '../features/sgpa/SgpaCalculatorPage';
import { useWorkspace, WorkspaceProvider, type NavRoute } from './WorkspaceContext';

const VALID_ROUTES = new Set<NavRoute>(['marks', 'sgpa', 'cgpa']);

function readRouteFromHash(): NavRoute {
  if (typeof window === 'undefined') return 'marks';
  const raw = window.location.hash.replace(/^#/, '') as NavRoute;
  return VALID_ROUTES.has(raw) ? raw : 'marks';
}

function AppRouter() {
  const { setSemesterId } = useWorkspace();
  const [route, setRoute] = useState<NavRoute>(() => readRouteFromHash());
  const [focusedCourseId, setFocusedCourseId] = useState<string | undefined>(undefined);

  useEffect(() => {
    const onHashChange = () => setRoute(readRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextRoute: NavRoute, courseId?: string) => {
    setRoute(nextRoute);
    if (courseId) {
      setFocusedCourseId(courseId);
    }
    if (typeof window !== 'undefined' && window.location.hash !== `#${nextRoute}`) {
      window.history.replaceState(null, '', `#${nextRoute}`);
    }
  }, []);

  return (
    <AppShell activeRoute={route} onNavigate={navigate}>
      {route === 'marks' ? (
        <MarksPredictorPage
          initialCourseId={focusedCourseId}
          onGoToSgpa={() => navigate('sgpa')}
        />
      ) : null}
      {route === 'sgpa' ? (
        <SgpaCalculatorPage
          onEditCourseMarks={(courseId) => navigate('marks', courseId)}
          onGoToCgpa={() => navigate('cgpa')}
        />
      ) : null}
      {route === 'cgpa' ? (
        <CgpaCalculatorPage
          onOpenSemesterSgpa={(semesterId) => {
            setSemesterId(semesterId);
            navigate('sgpa');
          }}
        />
      ) : null}
    </AppShell>
  );
}

export function App() {
  return (
    <WorkspaceProvider>
      <AppRouter />
    </WorkspaceProvider>
  );
}
