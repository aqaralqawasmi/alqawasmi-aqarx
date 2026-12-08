import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from './lib/firebase';
import { type CategoryId } from './lib/jordanData';
import {
  fetchApprovedProperties,
  fetchApprovedProviders,
  fetchMyProviderRecord,
  fetchOpenRequests,
  type PropertyDoc,
  type ProviderPrivateDoc,
  type ProviderPublicDoc,
  type ServiceRequestDoc,
} from './lib/firestoreService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { type ActiveSection, TopBar } from './components/TopBar';
import { HeroSection } from './components/HeroSection';
import { ServicesAndDirectory } from './components/ServicesAndDirectory';
import { LiveRequestsBoard } from './components/LiveRequestsBoard';
import { ProviderPortal } from './components/ProviderPortal';
import { PropertiesShowcase } from './components/PropertiesShowcase';
import { AdminDashboard } from './components/AdminDashboard';
import { RequestModal } from './components/RequestModal';

function DiyarPlatform() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [activeSection, setActiveSection] = useState<ActiveSection>('home');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');

  const [providers, setProviders] = useState<ProviderPublicDoc[]>([]);
  const [openRequests, setOpenRequests] = useState<ServiceRequestDoc[]>([]);
  const [properties, setProperties] = useState<PropertyDoc[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(true);

  const [myProviderPublic, setMyProviderPublic] = useState<ProviderPublicDoc | null>(null);
  const [myProviderPrivate, setMyProviderPrivate] = useState<ProviderPrivateDoc | null>(null);

  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [requestModalCategory, setRequestModalCategory] = useState<CategoryId | ''>('');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadPublicData = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const [provList, reqList, propList] = await Promise.all([
        fetchApprovedProviders('all'),
        fetchOpenRequests('all'),
        fetchApprovedProperties(),
      ]);
      setProviders(provList);
      setOpenRequests(reqList);
      setProperties(propList);
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  const loadMyProvider = useCallback(async () => {
    if (!authReady || !user) {
      setMyProviderPublic(null);
      setMyProviderPrivate(null);
      return;
    }
    const rec = await fetchMyProviderRecord(user.uid);
    setMyProviderPublic(rec.publicProfile);
    setMyProviderPrivate(rec.privateProfile);
  }, [authReady, user]);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    void loadMyProvider();
  }, [loadMyProvider]);

  const handleNavigate = (section: ActiveSection) => {
    setActiveSection(section);
    const idMap: Record<ActiveSection, string> = {
      home: 'top',
      services: 'services-section',
      requests: 'requests-section',
      properties: 'properties-section',
      provider: 'provider-section',
      admin: 'admin-section',
    };
    if (section === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(idMap[section]);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const openRequestFor = (cat?: CategoryId) => {
    setRequestModalCategory(cat || '');
    setRequestModalOpen(true);
  };

  return (
    <div id="top" className="min-h-screen bg-slate-50 text-slate-900 flex flex-col" dir="rtl">
      <TopBar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onOpenRequestModal={() => openRequestFor()}
      />

      <main className="flex-1">
        <HeroSection
          providersCount={providers.length}
          openRequestsCount={openRequests.length}
          propertiesCount={properties.length}
          onOpenRequestModal={() => openRequestFor()}
          onGoToProviderPortal={() => handleNavigate('provider')}
        />

        <ServicesAndDirectory
          providers={providers}
          loading={loadingPublic}
          user={user}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onRequestServiceForCategory={(cat) => openRequestFor(cat)}
          onRequestSubmitted={() => void loadPublicData()}
        />

        <LiveRequestsBoard
          requests={openRequests}
          loading={loadingPublic}
          user={user}
          myProviderPublic={myProviderPublic}
          myProviderPrivate={myProviderPrivate}
          onOpenRequestModal={(cat) => openRequestFor(cat)}
          onRefresh={() => void loadPublicData()}
        />

        <ProviderPortal
          user={user}
          myProviderPublic={myProviderPublic}
          myProviderPrivate={myProviderPrivate}
          openRequests={openRequests}
          onRegistrationComplete={() => {
            void loadMyProvider();
            void loadPublicData();
          }}
          onJumpToRequests={() => handleNavigate('requests')}
        />

        <PropertiesShowcase
          properties={properties}
          loading={loadingPublic}
          user={user}
          onRefresh={() => void loadPublicData()}
        />

        <AdminDashboard
          user={user}
          onRefreshPublicData={() => {
            void loadPublicData();
            void loadMyProvider();
          }}
        />
      </main>

      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-display font-bold text-slate-900 text-sm">ديار الأردن</span>
            <span aria-hidden="true">·</span>
            <span>المنصة الشاملة للخدمات العقارية والمهن الإنشائية في الأردن</span>
          </div>

          <div className="flex items-center gap-4">
            {user && (
              <button
                type="button"
                onClick={() => void signOut(auth)}
                className="text-slate-600 hover:text-slate-900 underline cursor-pointer"
              >
                تسجيل خروج ({user.email})
              </button>
            )}
            <span>© {new Date().getFullYear()} ديار الأردن</span>
          </div>
        </div>
      </footer>

      <RequestModal
        open={requestModalOpen}
        initialCategory={requestModalCategory}
        user={user}
        onClose={() => setRequestModalOpen(false)}
        onSuccess={() => void loadPublicData()}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DiyarPlatform />
    </ErrorBoundary>
  );
}
