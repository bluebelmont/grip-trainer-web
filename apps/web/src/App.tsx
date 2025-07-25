import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Navigation } from './components/Navigation';
import { Login } from './components/Login';
import { TimerView } from './views/TimerView';
import { HistoryView } from './views/HistoryView';
import { ManualEntryView } from './views/ManualEntryView';
import { AnalyticsView } from './views/AnalyticsView';
import { ProfileView } from './views/ProfileView';
import { useSessionStore } from './store/sessionStore';
import { useGripStore } from './store/gripStore';
import { useSettingsStore } from './store/settingsStore';
import { migrateLocalStorageToFirestore } from './services/firestore';
import './App.css';

function AppContent() {
  const [activeView, setActiveView] = useState('timer');
  const { user, loading, logout } = useAuth();
  const { loadUserSessions } = useSessionStore();
  const { loadUserGrips } = useGripStore();
  const { loadUserSettings } = useSettingsStore();
  const [hasMigrated, setHasMigrated] = useState(false);
  
  // Load user data when user logs in
  useEffect(() => {
    if (user && !hasMigrated) {
      const initializeUserData = async () => {
        // First migrate any existing localStorage data
        await migrateLocalStorageToFirestore(user.uid);
        setHasMigrated(true);
        
        // Then load data from Firestore
        await Promise.all([
          loadUserSessions(),
          loadUserGrips(),
          loadUserSettings()
        ]);
      };
      
      initializeUserData();
    }
  }, [user, hasMigrated, loadUserSessions, loadUserGrips, loadUserSettings]);
  
  if (loading) {
    return (
      <div className="app">
        <div className="loading-container">
          <p>Loading...</p>
        </div>
      </div>
    );
  }
  
  if (!user) {
    return <Login />;
  }
  
  const renderView = () => {
    switch (activeView) {
      case 'timer':
        return <TimerView />;
      case 'history':
        return <HistoryView />;
      case 'manual':
        return <ManualEntryView />;
      case 'analytics':
        return <AnalyticsView />;
      case 'profile':
        return <ProfileView />;
      default:
        return <TimerView />;
    }
  };
  
  return (
    <div className="app">
      <div className="app-container">
        <header className="app-header">
          <h1>B.I.G. Gains</h1>
          <div className="user-menu">
            <span className="user-email">{user.email}</span>
            <button className="logout-button" onClick={logout}>
              Logout
            </button>
          </div>
        </header>
        
        <main className="app-main">
          {renderView()}
        </main>
        
        <Navigation activeView={activeView} onViewChange={setActiveView} />
      </div>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App