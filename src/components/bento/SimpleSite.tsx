import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import { useScrollReveal } from '../../hooks/useMotionFx';
import { TopNavBar, type RouteView } from './PageNav';
import { HomeBentoPage } from './HomeBentoPage';
import { WorkProjectsPage } from './WorkProjectsPage';
import { ProjectDetailPage } from './ProjectDetailPage';
import { AwardsWinsPage } from './AwardsWinsPage';
import { WritingNotesPage } from './WritingNotesPage';
import { AboutBentoPage } from './AboutBentoPage';
import { CommandTerminalModal } from './CommandTerminalModal';

/** Links made in the 3D town land on the page that holds the same thing. */
function parseHashToRoute(hash: string): RouteView {
  const [page, id] = hash.replace(/^#\/?/, '').trim().split('/');
  switch (page) {
    case 'work':
    case 'projects':
      return { page: 'work' };
    case 'project':
      return { page: 'project-detail', slug: id || 'angkutkita' };
    case 'awards':
    case 'wins':
      return { page: 'awards' };
    case 'writing':
    case 'blog':
    case 'notes':
      return { page: 'writing' };
    case 'about':
    case 'experience':
    case 'teaching':
    case 'contact':
    case 'repos':
      return { page: 'about' };
    default:
      return { page: 'home' };
  }
}

function routeToHash(route: RouteView): string {
  switch (route.page) {
    case 'home':
      return '#home';
    case 'work':
      return '#work';
    case 'project-detail':
      return `#project/${route.slug}`;
    case 'awards':
      return '#awards';
    case 'writing':
      return '#writing';
    case 'about':
      return '#about';
  }
}

/** The page-based version: no WebGL, less motion, same content. */
const SimpleSite: React.FC<{ onTown?: () => void }> = ({ onTown }) => {
  const [route, setRoute] = useState<RouteView>(() =>
    typeof window !== 'undefined' ? parseHashToRoute(window.location.hash) : { page: 'home' }
  );
  const [terminalOpen, setTerminalOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.3 });
  useScrollReveal('#main');

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashToRoute(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setTerminalOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleNavigate = (nextRoute: RouteView) => {
    const targetHash = routeToHash(nextRoute);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    } else {
      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const routeKey =
    route.page === 'project-detail' ? `project-${route.slug}` : route.page;

  return (
    <div className="bento-grid-bg min-h-[100dvh] px-3 pt-5 pb-8 text-ink sm:px-5 sm:pt-8 sm:pb-10 xl:px-8 xl:pt-10 xl:pb-12">
      <motion.div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-brand"
        style={{ scaleX: progress }}
      />

      <TopNavBar
        currentRoute={route}
        onNavigate={handleNavigate}
        onOpenCommandPalette={() => setTerminalOpen(true)}
        onTown={onTown}
      />

      <main id="main">
        <AnimatePresence mode="wait">
          <motion.div
            key={routeKey}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          >
            {route.page === 'home' && <HomeBentoPage onNavigate={handleNavigate} />}
            {route.page === 'work' && <WorkProjectsPage onNavigate={handleNavigate} />}
            {route.page === 'project-detail' && (
              <ProjectDetailPage slug={route.slug} onNavigate={handleNavigate} />
            )}
            {route.page === 'awards' && <AwardsWinsPage onNavigate={handleNavigate} />}
            {route.page === 'writing' && <WritingNotesPage onNavigate={handleNavigate} />}
            {route.page === 'about' && <AboutBentoPage onNavigate={handleNavigate} />}
          </motion.div>
        </AnimatePresence>
      </main>

      <CommandTerminalModal
        isOpen={terminalOpen}
        onClose={() => setTerminalOpen(false)}
        onNavigate={handleNavigate}
      />
    </div>
  );
};

export default SimpleSite;
