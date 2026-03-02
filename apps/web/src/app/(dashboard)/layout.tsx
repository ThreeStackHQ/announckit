'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import Link from 'next/link';
import {
  Megaphone,
  BarChart2,
  Settings,
  CreditCard,
  Plus,
  Menu,
  X,
  LogOut,
  ChevronRight,
} from 'lucide-react';

// ─── WorkspaceContext ───────────────────────────────────────────────────────
interface WorkspaceData {
  workspaceKey: string;
  name: string;
  tier: string;
}

interface WorkspaceContextType {
  workspace: WorkspaceData | null;
  loading: boolean;
}

const WorkspaceContext = createContext<WorkspaceContextType>({
  workspace: null,
  loading: true,
});

export function useWorkspace() {
  return useContext(WorkspaceContext);
}

// ─── Nav Items ──────────────────────────────────────────────────────────────
const navItems = [
  { label: 'Announcements', href: '/dashboard/announcements', icon: Megaphone },
  { label: 'Analytics', href: '/dashboard/analytics', icon: BarChart2 },
  { label: 'Settings', href: '/dashboard/settings', icon: Settings },
  { label: 'Billing', href: '/dashboard/billing', icon: CreditCard },
];

// ─── Sidebar Component ──────────────────────────────────────────────────────
function Sidebar({ onClose }: { onClose?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <div className="flex flex-col h-full bg-[#1f2937] w-64">
      {/* Logo */}
      <div className="flex items-center gap-2 px-6 py-5 border-b border-gray-700">
        <Megaphone className="h-6 w-6 text-amber-400" />
        <span className="text-white font-bold text-lg tracking-tight">AnnouncKit</span>
        {onClose && (
          <button
            onClick={onClose}
            className="ml-auto text-gray-400 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Create Button */}
      <div className="px-4 py-4">
        <button
          onClick={() => {
            router.push('/dashboard/announcements/new');
            onClose?.();
          }}
          className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-gray-900 font-semibold py-2.5 px-4 rounded-lg transition-colors text-sm"
        >
          <Plus className="h-4 w-4" />
          Create Announcement
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-2 space-y-1">
        {navItems.map(({ label, href, icon: Icon }) => {
          const isActive = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-amber-500/10 text-amber-400'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700'
              }`}
            >
              <Icon className={`h-4 w-4 ${isActive ? 'text-amber-400' : ''}`} />
              {label}
              {isActive && <ChevronRight className="h-3 w-3 ml-auto text-amber-400/50" />}
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="p-4 border-t border-gray-700">
        <p className="text-xs text-gray-500 px-2 mb-2">v1.0</p>
      </div>
    </div>
  );
}

// ─── Dashboard Layout ───────────────────────────────────────────────────────
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [wsLoading, setWsLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    fetch('/api/workspace')
      .then((r) => r.json())
      .then((data: WorkspaceData) => {
        setWorkspace(data);
        setWsLoading(false);
      })
      .catch(() => setWsLoading(false));
  }, []);

  const userEmail = (session?.user as { email?: string })?.email ?? '';

  return (
    <WorkspaceContext.Provider value={{ workspace, loading: wsLoading }}>
      <div className="flex h-screen bg-[#111827] overflow-hidden">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex flex-col flex-shrink-0">
          <Sidebar />
        </aside>

        {/* Mobile slide-over */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            {/* Sidebar */}
            <div className="relative z-10 flex flex-col">
              <Sidebar onClose={() => setMobileOpen(false)} />
            </div>
          </div>
        )}

        {/* Main */}
        <div className="flex flex-col flex-1 overflow-hidden">
          {/* Top Header */}
          <header className="flex items-center justify-between px-4 md:px-6 h-14 bg-[#111827] border-b border-gray-800 flex-shrink-0">
            {/* Mobile hamburger */}
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden text-gray-400 hover:text-white transition-colors"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Workspace name */}
            <div className="hidden md:flex items-center gap-2">
              <span className="text-sm font-medium text-white">
                {wsLoading ? '...' : (workspace?.name ?? 'Workspace')}
              </span>
              {!wsLoading && workspace?.tier && (
                <span className="text-xs px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 font-medium capitalize">
                  {workspace.tier}
                </span>
              )}
            </div>

            {/* Mobile: show logo */}
            <div className="flex md:hidden items-center gap-2">
              <Megaphone className="h-5 w-5 text-amber-400" />
              <span className="text-white font-bold text-base">AnnouncKit</span>
            </div>

            {/* User info + sign out */}
            <div className="flex items-center gap-3">
              <span className="hidden sm:block text-sm text-gray-400 truncate max-w-[180px]">
                {userEmail}
              </span>
              <button
                onClick={() => signOut({ callbackUrl: '/login' })}
                className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition-colors"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:block">Sign out</span>
              </button>
            </div>
          </header>

          {/* Page Content */}
          <main className="flex-1 overflow-y-auto">
            {children}
          </main>
        </div>
      </div>
    </WorkspaceContext.Provider>
  );
}
