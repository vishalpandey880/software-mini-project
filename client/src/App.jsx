import React, { useState, useEffect, useCallback } from 'react';
import {
  getStoredToken,
  getStoredUser,
  authApi,
  customerApi,
} from './services/api';
import { ToastProvider, useToast } from './components/Toast';
import AuthScreen from './components/AuthScreen';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import OverviewPanel from './components/OverviewPanel';
import DirectoryPanel from './components/DirectoryPanel';
import InvoicesPanel from './components/InvoicesPanel';
import RevenuePanel from './components/RevenuePanel';
import CustomerFormDrawer from './components/CustomerFormDrawer';
import InteractionDrawer from './components/InteractionDrawer';
import PurchaseDrawer from './components/PurchaseDrawer';
import CommandPalette from './components/CommandPalette';
import ConfirmDialog from './components/ConfirmDialog';

function CrmWorkspace() {
  const toast = useToast();

  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  // Navigation & layout state
  const [activeView, setActiveView] = useState('overview'); // 'overview' | 'directory' | 'invoices' | 'revenue'
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  // Directory & Inspector state
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [tagFilter, setTagFilter] = useState('All');
  const [directoryTotal, setDirectoryTotal] = useState(null);

  // Shared live stats for Sidebar + Overview + Directory filter pills
  const [stats, setStats] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Action Drawers
  const [customerDrawer, setCustomerDrawer] = useState({ open: false, customer: null });
  const [interactionDrawer, setInteractionDrawer] = useState({ open: false, customer: null });
  const [purchaseDrawer, setPurchaseDrawer] = useState({ open: false, customer: null });
  const [deleteDialog, setDeleteDialog] = useState({ open: false, customer: null, loading: false });

  // Hydrate stored session
  useEffect(() => {
    const token = getStoredToken();
    const storedUser = getStoredUser();
    if (token && storedUser) {
      setUser(storedUser);
    }
    setAuthReady(true);
  }, []);

  // Fetch global customer stats for rail segments & overview KPIs
  const fetchStats = useCallback(async () => {
    if (!user) return;
    try {
      const res = await customerApi.getStats();
      setStats(res.data);
    } catch {
      // Non-blocking
    }
  }, [user]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats, refreshKey]);

  // Global ⌘K / Ctrl+K command palette shortcut
  useEffect(() => {
    if (!user) return;
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [user]);

  const bumpRefresh = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  const handleAuthSuccess = (authenticatedUser) => {
    setUser(authenticatedUser);
    setActiveView('overview');
    setSelectedCustomerId(null);
    toast.success(`Signed in as ${authenticatedUser.name.replace(/\s*\(.*?\)\s*/g, '')}`);
  };

  const handleLogout = () => {
    authApi.logout();
    setUser(null);
    setSelectedCustomerId(null);
    setStats(null);
    toast.info('Session closed');
  };

  const handleSwitchRole = async (targetRole) => {
    const isTargetOwner = targetRole === 'owner';
    try {
      const data = await authApi.login(
        isTargetOwner ? 'owner@crm.com' : 'priya.staff@crm.com',
        isTargetOwner ? 'Owner@123' : 'Staff@123'
      );
      setUser(data.user);
      bumpRefresh();
      toast.info(
        isTargetOwner
          ? 'Owner permissions unlocked — Revenue Intelligence enabled'
          : 'Switched to Staff demo seat — Revenue Intelligence restricted',
        { title: isTargetOwner ? 'Owner Session' : 'Staff Session' }
      );
      if (isTargetOwner) setActiveView('revenue');
    } catch (err) {
      toast.error(err.message || 'Could not switch demo account.');
    }
  };

  const handleNavigate = (view) => {
    setActiveView(view);
    if (view !== 'directory') {
      setSelectedCustomerId(null);
    }
  };

  const handleOpenCustomer = (customerId) => {
    setActiveView('directory');
    setSelectedCustomerId(customerId);
  };

  const handleSelectTag = (tag) => {
    setTagFilter(tag);
    setActiveView('directory');
  };

  const handleConfirmDeleteCustomer = async () => {
    const target = deleteDialog.customer;
    if (!target?._id) return;
    setDeleteDialog((prev) => ({ ...prev, loading: true }));
    try {
      await customerApi.delete(target._id);
      toast.success(`Deleted ${target.name} and associated records`);
      if (selectedCustomerId === target._id) setSelectedCustomerId(null);
      setDeleteDialog({ open: false, customer: null, loading: false });
      bumpRefresh();
    } catch (err) {
      toast.error(err.message || 'Delete failed.');
      setDeleteDialog((prev) => ({ ...prev, loading: false }));
    }
  };

  if (!authReady) return null;

  if (!user) {
    return <AuthScreen onAuthSuccess={handleAuthSuccess} />;
  }

  const directorySub = activeView === 'directory' && typeof directoryTotal === 'number'
    ? `${directoryTotal} ${directoryTotal === 1 ? 'account' : 'accounts'}`
    : undefined;

  return (
    <div className="app-shell">
      <Sidebar
        user={user}
        activeView={activeView}
        onNavigate={handleNavigate}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        stats={stats}
        activeTagFilter={tagFilter}
        onSelectTag={handleSelectTag}
        onSwitchRole={handleSwitchRole}
        onLogout={handleLogout}
      />

      <div className={`main-area ${sidebarCollapsed ? 'rail-collapsed' : ''}`}>
        <TopBar
          activeView={activeView}
          subtitleOverride={directorySub}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenCommandPalette={() => setCommandOpen(true)}
          onAddCustomer={() => setCustomerDrawer({ open: true, customer: null })}
        />

        <main className={activeView === 'directory' ? 'workspace-full' : 'workspace'}>
          {activeView === 'overview' && (
            <OverviewPanel
              user={user}
              stats={stats}
              refreshKey={refreshKey}
              onOpenCustomer={handleOpenCustomer}
              onNavigate={handleNavigate}
              onSelectTag={handleSelectTag}
              onAddCustomer={() => setCustomerDrawer({ open: true, customer: null })}
              onSwitchRole={handleSwitchRole}
            />
          )}

          {activeView === 'directory' && (
            <DirectoryPanel
              selectedCustomerId={selectedCustomerId}
              onSelectCustomer={setSelectedCustomerId}
              onAddCustomer={() => setCustomerDrawer({ open: true, customer: null })}
              onEditCustomer={(cust) => setCustomerDrawer({ open: true, customer: cust })}
              onOpenInteraction={(cust) => setInteractionDrawer({ open: true, customer: cust })}
              onOpenPurchase={(cust) => setPurchaseDrawer({ open: true, customer: cust })}
              onDeleteCustomer={(cust) => setDeleteDialog({ open: true, customer: cust, loading: false })}
              tagFilter={tagFilter}
              onChangeTagFilter={setTagFilter}
              stats={stats}
              refreshKey={refreshKey}
              onTotalChange={setDirectoryTotal}
            />
          )}

          {activeView === 'invoices' && (
            <InvoicesPanel
              refreshKey={refreshKey}
              onOpenCustomer={handleOpenCustomer}
            />
          )}

          {activeView === 'revenue' && (
            <RevenuePanel
              user={user}
              refreshKey={refreshKey}
              onSwitchToOwner={() => handleSwitchRole('owner')}
              onOpenCustomer={handleOpenCustomer}
            />
          )}
        </main>
      </div>

      {/* Slide-Over Action Drawers */}
      <CustomerFormDrawer
        open={customerDrawer.open}
        customer={customerDrawer.customer}
        onClose={() => setCustomerDrawer({ open: false, customer: null })}
        onSaved={(savedCustomer, isEditing) => {
          setCustomerDrawer({ open: false, customer: null });
          toast.success(
            isEditing
              ? `Updated ${savedCustomer?.name || 'client record'}`
              : `Registered ${savedCustomer?.name || 'new client'}`
          );
          bumpRefresh();
          if (!isEditing && savedCustomer?._id) {
            setActiveView('directory');
            setSelectedCustomerId(savedCustomer._id);
          }
        }}
      />

      <InteractionDrawer
        open={interactionDrawer.open}
        customer={interactionDrawer.customer}
        onClose={() => setInteractionDrawer({ open: false, customer: null })}
        onSaved={() => {
          setInteractionDrawer({ open: false, customer: null });
          toast.success('Touchpoint logged to timeline');
          bumpRefresh();
        }}
      />

      <PurchaseDrawer
        open={purchaseDrawer.open}
        customer={purchaseDrawer.customer}
        onClose={() => setPurchaseDrawer({ open: false, customer: null })}
        onSaved={() => {
          setPurchaseDrawer({ open: false, customer: null });
          toast.success('Invoice recorded & client spend updated');
          bumpRefresh();
        }}
      />

      {/* Keyboard Command Palette */}
      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        user={user}
        onNavigate={handleNavigate}
        onSelectCustomer={handleOpenCustomer}
        onAddCustomer={() => setCustomerDrawer({ open: true, customer: null })}
        onSwitchRole={handleSwitchRole}
        onLogout={handleLogout}
      />

      {/* In-App Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        destructive
        loading={deleteDialog.loading}
        title="Delete client account?"
        description={
          deleteDialog.customer
            ? `This permanently deletes ${deleteDialog.customer.name} along with all associated touchpoint logs and purchase invoices.`
            : ''
        }
        confirmLabel="Delete Account"
        onCancel={() => setDeleteDialog({ open: false, customer: null, loading: false })}
        onConfirm={handleConfirmDeleteCustomer}
      />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <CrmWorkspace />
    </ToastProvider>
  );
}
