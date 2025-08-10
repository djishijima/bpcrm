// App.tsx (source)
import React, { useState, useEffect } from 'react';
import { type Session, type User as SupabaseUser } from '@supabase/auth-js';
import { supabase, type Database } from './lib/supabase.ts';
import Sidebar     from './components/Sidebar.tsx';
import Header      from './components/Header.tsx';
import AuthView    from './components/AuthView.tsx';
import PlaceholderView                from './components/PlaceholderView.tsx';
import DashboardView                  from './components/DashboardView.tsx';
import SalesOrdersView                from './components/SalesOrdersView.tsx';
import ArInvoicesView                 from './components/ArInvoicesView.tsx';
import CustomersView                  from './components/CustomersView.tsx';
import PurchaseOrdersView             from './components/PurchaseOrdersView.tsx';
import PrintJobsView                  from './components/PrintJobsView.tsx';
import WorkLogsView                   from './components/WorkLogsView.tsx';
import InventoryItemsView             from './components/InventoryItemsView.tsx';
import ActivityAnalysisView           from './components/Analytics/ActivityAnalysisView.tsx';
import SalesKpiView                   from './components/Analytics/SalesKpiView.tsx';
import PurchaseKpiView                from './components/Analytics/PurchaseKpiView.tsx';
import ProductionKpiView              from './components/Analytics/ProductionKpiView.tsx';
import InventoryDashboardView         from './components/Analytics/InventoryDashboardView.tsx';
import ApprovalsView                  from './components/ApprovalsView.tsx';
import ApplicationDetailView          from './components/ApplicationDetailView.tsx';
import GlAccountsView                 from './components/GlAccountsView.tsx';
import AllocationMastersView          from './components/AllocationMastersView.tsx';
import UsersView                      from './components/UsersView.tsx';
import VendorsView                    from './components/VendorsView.tsx';
import DailyReportView                from './components/DailyReportView.tsx';
import ProfileView                    from './components/ProfileView.tsx';
import { ExpenseApplicationView }         from './components/ExpenseApplicationView.tsx';
import TransportApplicationView       from './components/TransportApplicationView.tsx';
import LeaveApplicationView           from './components/LeaveApplicationView.tsx';
import NoCostApplicationView          from './components/NoCostApplicationView.tsx';
import ApproversAdminView             from './components/ApproversAdminView.tsx';
import EntryFormView                  from './components/EntryFormView.tsx';
import UpdatePasswordView             from './components/UpdatePasswordView.tsx';
import TextGenerationView             from './components/AiStudio/TextGenerationView.tsx';
import ProofreadingView               from './components/AiStudio/ProofreadingView.tsx';
import TranscriptionView from './components/AiStudio/TranscriptionView.tsx';
import SystemLogView from './components/SystemLogView.tsx';
import AiErrorReportsView from './components/AiErrorReportsView.tsx';
import ChatLogsView from './components/ChatLogsView.tsx';
import IframeView from './components/IframeView.tsx';
import AiAssistant from './components/AiAssistant.tsx';
import NotificationSettingsView from './components/NotificationSettingsView.tsx';
import SystemUsageView from './components/SystemUsageView.tsx';
import {
  type NavItemType,
  type Theme,
  type UserRole,
  USER_ROLE_MAP,
  USER_ROLES,
  type ApplicationWithCode,
  type Application,
  type TopLevelNavItem,
  type NavItem
} from './types.ts';
import {
  ADMIN_ONLY_VIEWS_SET,
  ALL_NAV_ITEMS_MAP,
  IFRAME_URLS,
  NAV_ITEMS,
  APPLICATION_CODE_TO_VIEW_ID
} from './constants.tsx';
import { FeedbackProvider } from './lib/feedback.ts';
import GlobalFeedback from './components/ui/GlobalFeedback.tsx';

type SystemErrorLogInsert = Database['public']['Tables']['system_error_logs']['Insert'];

const AiReportBanner: React.FC<{ onOpen: () => void }> = ({ onOpen }) => {
  return (
    <div 
      onClick={onOpen}
      className="bg-red-600 text-white text-sm text-center py-1 px-4 cursor-pointer hover:bg-red-700 transition-colors"
      role="button"
      aria-label="AIに不具合を報告する"
    >
      🤖 AIの挙動がおかしい、使い方がわからない、改善してほしい点などがあればこちらをクリックして報告してください。
    </div>
  );
};


const AppContent: React.FC = () => {
  // New routing logic for the public entry form
  if (window.location.pathname.startsWith('/entry-form')) {
    return <EntryFormView />;
  }
  
  const [session, setSession]             = useState<Session | null>(null);
  const [userRole, setUserRole]           = useState<UserRole | null>(null);
  const [isSessionLoading, setLoading]    = useState(true);
  const [activeView, _setActiveView]      = useState<NavItemType>('dashboard');
  const [viewingApplicationId, setViewingApplicationId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft]   = useState<Application | null>(null);
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('theme');
      if (stored) return stored as Theme;
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
    }
    return 'light';
  });
  
  // Custom setter for activeView to clear draft state on navigation
  const setActiveView = (view: NavItemType) => {
    _setActiveView(view);
    setEditingDraft(null); // Clear any active draft when changing views
    setViewingApplicationId(null); // Clear viewing ID as well
  };
  
  const handleEditDraft = (draft: ApplicationWithCode) => {
    const viewId = APPLICATION_CODE_TO_VIEW_ID[draft.application_code.code];
    if(viewId) {
      setEditingDraft(draft);
      _setActiveView(viewId);
    } else {
      console.error("Could not find view for application code:", draft.application_code.code);
    }
  };

  // apply theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Listen for system theme changes
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    
    const handleChange = (e: MediaQueryListEvent) => {
      // Only change the theme if the user hasn't manually set one.
      if (!localStorage.getItem('theme')) {
        setTheme(e.matches ? 'dark' : 'light');
      }
    };
    
    mediaQuery.addEventListener('change', handleChange);
    
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // auth session
  useEffect(() => {
    supabase.auth.getSession()
      .then(({ data: { session } }) => {
        setSession(session);
        // This handles the case where the user lands on the site from the reset link for the first time
        if (session?.user?.aud === 'authenticated') {
           const hash = window.location.hash;
           if (hash.includes('type=recovery')) {
               _setActiveView('update-password');
           }
        }
      })
      .catch((error) => console.error('Error fetching session:', JSON.stringify(error, null, 2)))
      .finally(() => {
        setLoading(false);
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (_event === 'PASSWORD_RECOVERY') {
        _setActiveView('update-password');
      }
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // fetch user role with retries
  useEffect(() => {
    // A more robust role fetching mechanism with retries.
    // This prevents temporary network or DB issues from incorrectly assigning a 'user' role to an admin.
    const fetchRoleWithRetry = async (retries = 5, delay = 1000) => {
      if (!session?.user) {
        setUserRole(null);
        return;
      }

      try {
        const { data: profile, error } = await (supabase
          .from('users') as any)
          .select('role')
          .eq('id', session.user.id)
          .single();

        if (error) {
          // If there's an error (e.g., network, or user not found which is an error for a logged-in user), throw to retry.
          throw new Error(`Supabase error: ${error.message}`);
        }
        
        // **THIS IS THE CORE FIX:** Explicitly check for a valid role.
        // This removes the dangerous `|| 'user'` fallback that was causing admins to be demoted.
        if (profile && profile.role && USER_ROLES.includes(profile.role as UserRole)) {
          setUserRole(profile.role as UserRole);
        } else {
          // We either got no profile, or a profile with an invalid/missing role. This is an error state that should trigger a retry.
          throw new Error(`User profile not found or role is invalid/missing. Profile: ${JSON.stringify(profile)}`);
        }
      } catch (error: any) {
        console.error(`Attempt to fetch role failed: ${error.message}. Retries left: ${retries - 1}`);
        if (retries > 1) {
          // Wait and retry with exponential backoff
          setTimeout(() => fetchRoleWithRetry(retries - 1, delay * 2), delay);
        } else {
          console.error("All retries for fetching user role failed. The user will not have a role assigned.");
          // After all retries, keep role as null. The UI will show "Loading..." for the role.
          // This is much safer than assigning a default 'user' role.
          setUserRole(null);
        }
      }
    };
    
    // Reset role to null whenever the session changes, then attempt to fetch.
    setUserRole(null);
    if (session) {
        fetchRoleWithRetry();
    } else {
        // No session, so ensure role is null and we are not stuck on a protected view.
        setUserRole(null);
        setActiveView('dashboard');
    }
  }, [session]);

  // enforce admin‑only views
  useEffect(() => {
    if (userRole !== 'admin' && ADMIN_ONLY_VIEWS_SET.has(activeView)) {
      setActiveView('dashboard');
    }
  }, [userRole, activeView]);
  
  // --- LOGGING ---
  // Global Error Logging
  useEffect(() => {
    const handleError = async (event: ErrorEvent) => {
      // Prevent logging loops from Supabase client errors
      if (event.message.includes('supabase') || event.message.includes('Failed to fetch')) {
        return;
      }
      
      const { message, error } = event;
      const stack = error?.stack;

      const payload: SystemErrorLogInsert = {
        user_id: session?.user?.id || null,
        user_email: session?.user?.email || null,
        error_message: message,
        stack_trace: stack || null,
        user_agent: navigator.userAgent,
      };
      
      await (supabase.from('system_error_logs') as any).insert([payload]);
    };

    window.addEventListener('error', handleError);

    return () => {
      window.removeEventListener('error', handleError);
    };
  }, [session]);


  const handleLogout = async () => {
    await supabase.auth.signOut();
    setEditingDraft(null); // Clear draft on logout
  };
  
  const handleViewApplication = (applicationId: string) => {
      setViewingApplicationId(applicationId);
      setEditingDraft(null); // Ensure we are not in draft mode
      _setActiveView('application-detail');
  };
  
  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    // Persist the user's manual choice
    localStorage.setItem('theme', newTheme);
  };
  
  const title = ALL_NAV_ITEMS_MAP.get(activeView)?.label || 'ダッシュボード';
  const onSubmitted = () => setActiveView('approvals');

  const renderView = (user: SupabaseUser | null) => {
    if (!user) return <PlaceholderView title="ユーザー情報が見つかりません" />;
    
    // Handle iframe views generically
    const iframeSrc = IFRAME_URLS[activeView as keyof typeof IFRAME_URLS];
    if (iframeSrc) {
        const title = ALL_NAV_ITEMS_MAP.get(activeView)?.label || '外部サイト';
        return <IframeView src={iframeSrc} title={title} />;
    }

    switch (activeView) {
      case 'dashboard':             return <DashboardView currentUser={user} />;
      // Analysis
      case 'activity-kpi':          return <ActivityAnalysisView currentUser={user} userRole={userRole} />;
      case 'sales-kpi':             return <SalesKpiView />;
      case 'purchase-kpi':          return <PurchaseKpiView />;
      case 'production-kpi':        return <ProductionKpiView />;
      case 'inventory-dashboard':   return <InventoryDashboardView />;
      case 'budget-actual-management': return <PlaceholderView title={ALL_NAV_ITEMS_MAP.get(activeView)?.label || '準備中'} />;
      case 'kpi-trends':            return <PlaceholderView title={ALL_NAV_ITEMS_MAP.get(activeView)?.label || '準備中'} />;
      case 'cost-estimate-analysis': return <PlaceholderView title={ALL_NAV_ITEMS_MAP.get(activeView)?.label || '準備中'} />;
      // Approvals
      case 'approvals':             return <ApprovalsView currentUser={user} onViewDetails={handleViewApplication} onEditDraft={handleEditDraft} />;
      case 'application-detail':    return viewingApplicationId ? <ApplicationDetailView applicationId={viewingApplicationId} currentUser={user} userRole={userRole} onBackToList={() => setActiveView('approvals')} /> : <ApprovalsView currentUser={user} onViewDetails={handleViewApplication} onEditDraft={handleEditDraft} />;
      // Sales
      case 'estimates':             return <PlaceholderView title={ALL_NAV_ITEMS_MAP.get(activeView)?.label || '準備中'} />;
      case 'sales-orders':          return <SalesOrdersView />;
      case 'ar-invoices':           return <ArInvoicesView />;
      case 'customers':             return <CustomersView currentUser={user} />;
      // Operations
      case 'schedule':              return <PlaceholderView title={ALL_NAV_ITEMS_MAP.get(activeView)?.label || '準備中'} />;
      case 'print-jobs':            return <PrintJobsView />;
      case 'purchase-orders':       return <PurchaseOrdersView />;
      case 'inventory-items':       return <InventoryItemsView />;
      case 'work-logs':             return <WorkLogsView currentUser={user} />;
      case 'cost-profit-management': return <PlaceholderView title={ALL_NAV_ITEMS_MAP.get(activeView)?.label || '準備中'} />;
      case 'product-inventory':     return <PlaceholderView title={ALL_NAV_ITEMS_MAP.get(activeView)?.label || '準備中'} />;
      case 'plate-management':      return <PlaceholderView title={ALL_NAV_ITEMS_MAP.get(activeView)?.label || '準備中'} />;
      case 'stock-movement':        return <PlaceholderView title={ALL_NAV_ITEMS_MAP.get(activeView)?.label || '準備中'} />;
      // Requests
      case 'expense-application':   return <ExpenseApplicationView currentUser={user} userRole={userRole} editingDraft={editingDraft} onClearDraft={() => setEditingDraft(null)} onSubmitSuccess={onSubmitted} />;
      case 'transport-application': return <TransportApplicationView currentUser={user} editingDraft={editingDraft} onClearDraft={() => setEditingDraft(null)} onSubmitSuccess={onSubmitted} />;
      case 'leave-application':     return <LeaveApplicationView currentUser={user} editingDraft={editingDraft} onClearDraft={() => setEditingDraft(null)} onSubmitSuccess={onSubmitted} />;
      case 'no-cost-application':   return <NoCostApplicationView currentUser={user} editingDraft={editingDraft} onClearDraft={() => setEditingDraft(null)} onSubmitSuccess={onSubmitted} />;
      case 'daily-report':          return <DailyReportView currentUser={user} editingDraft={editingDraft} onClearDraft={() => setEditingDraft(null)} onSubmitSuccess={onSubmitted} />;
      // AI Studio
      case 'ai-writer':             return <TextGenerationView currentUser={user} />;
      case 'ai-proof':              return <ProofreadingView currentUser={user} />;
      case 'ai-stt':                return <TranscriptionView />;
      // Admin
      case 'admin-users':           return <UsersView userRole={userRole} currentUser={user} />;
      case 'approvers-admin':       return <ApproversAdminView />;
      case 'gl-accounts':           return <GlAccountsView />;
      case 'allocation-masters':    return <AllocationMastersView />;
      case 'vendors':               return <VendorsView />;
      case 'process-master':        return <PlaceholderView title={ALL_NAV_ITEMS_MAP.get(activeView)?.label || '準備中'} />;
      case 'notification-settings': return <NotificationSettingsView />;
      case 'system-log':            return <SystemLogView />;
      case 'ai-error-reports':      return <AiErrorReportsView />;
      case 'ai-chat-logs':          return <ChatLogsView />;
      case 'system-usage':          return <SystemUsageView currentUser={user} userRole={userRole} />;
      // User Profile
      case 'profile':               return <ProfileView user={user} userRole={userRole} />;
      // Deprecated/Old Views - show placeholder
      case 'tasks': case 'transport-requests': case 'leads': case 'cases':
        return <PlaceholderView title={`${ALL_NAV_ITEMS_MAP.get(activeView)?.label || 'この機能'}は新しいERPメニューに統合されました`} />;
      default:
        return <PlaceholderView title={ALL_NAV_ITEMS_MAP.get(activeView)?.label || '準備中'} />;
    }
  };

  if (isSessionLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300">
        <div className="animate-spin h-10 w-10 border-4 border-sky-500 rounded-full border-t-transparent" />
        <span className="ml-2">読み込み中...</span>
      </div>
    );
  }

  // Render password update view if active, this takes precedence over the session check
  if (activeView === 'update-password') {
    return <UpdatePasswordView onComplete={async () => {
        await handleLogout();
        // After logout, the onAuthStateChange will clear the session and redirect to AuthView
    }} />;
  }

  if (!session) {
    return <AuthView />;
  }

  const filterNavItems = (items: TopLevelNavItem[]): TopLevelNavItem[] => {
    if (userRole === 'admin') return items;

    const filterRecursively = (item: NavItem): NavItem | null => {
        if (item.type === 'link') {
            return ADMIN_ONLY_VIEWS_SET.has(item.id as NavItemType) ? null : item;
        }

        if (item.type === 'category') {
            if (item.id === 'business-menu') {
                return item;
            }
            const visibleChildren = item.children
                .map(child => filterRecursively(child))
                .filter((child): child is NavItem => Boolean(child));
            
            if (visibleChildren.length > 0) {
                return { ...item, children: visibleChildren };
            }
            return null;
        }
        return null;
    };

    return items
        .map(item => filterRecursively(item))
        .filter((item): item is TopLevelNavItem => Boolean(item));
  };

  return (
    <div className="h-screen flex flex-col font-sans bg-slate-100 dark:bg-slate-900">
      <AiReportBanner onOpen={() => setIsAiAssistantOpen(true)} />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          navItems={filterNavItems(NAV_ITEMS)}
          activeView={activeView}
          setActiveView={setActiveView}
          onLogout={handleLogout}
          userEmail={session.user.email}
          userRole={userRole ? USER_ROLE_MAP[userRole] : '読み込み中...'}
          isCollapsed={isSidebarCollapsed}
          onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header title={title} theme={theme} toggleTheme={toggleTheme} />
          <main className="flex-1 overflow-y-auto p-6 lg:p-8 text-slate-900 dark:text-slate-100">
            {renderView(session.user)}
          </main>
        </div>
      </div>
      <AiAssistant pageTitle={title} currentUser={session.user} isOpen={isAiAssistantOpen} onClose={() => setIsAiAssistantOpen(false)} />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <FeedbackProvider>
      <AppContent />
      <GlobalFeedback />
    </FeedbackProvider>
  )
};

export default App;