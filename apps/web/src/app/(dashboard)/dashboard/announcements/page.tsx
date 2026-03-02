'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Megaphone, Copy, Check, Pencil, Trash2, Power } from 'lucide-react';
import { useWorkspace } from '@/app/(dashboard)/layout';

interface Announcement {
  id: string;
  title: string;
  type: 'top_bar' | 'bottom_bar' | 'toast' | 'modal';
  isActive: boolean;
  impressionCount: number;
  clickCount: number;
  createdAt: string;
}

const TYPE_LABELS: Record<string, string> = {
  top_bar: 'Top Bar',
  bottom_bar: 'Bottom Bar',
  toast: 'Toast',
  modal: 'Modal',
};

const TYPE_COLORS: Record<string, string> = {
  top_bar: 'bg-blue-500/20 text-blue-400',
  bottom_bar: 'bg-green-500/20 text-green-400',
  toast: 'bg-purple-500/20 text-purple-400',
  modal: 'bg-orange-500/20 text-orange-400',
};

function TypeBadge({ type }: { type: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${TYPE_COLORS[type] ?? 'bg-gray-700 text-gray-300'}`}>
      {TYPE_LABELS[type] ?? type}
    </span>
  );
}

function StatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${isActive ? 'bg-green-500/20 text-green-400' : 'bg-gray-600/40 text-gray-400'}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-green-400' : 'bg-gray-500'}`} />
      {isActive ? 'Active' : 'Paused'}
    </span>
  );
}

function ctr(a: Announcement): string {
  if (!a.impressionCount) return '0%';
  return ((a.clickCount / a.impressionCount) * 100).toFixed(1) + '%';
}

export default function AnnouncementsPage() {
  const router = useRouter();
  const { workspace } = useWorkspace();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchAnnouncements = useCallback(async () => {
    try {
      const res = await fetch('/api/announcements');
      const data = await res.json() as { announcements: Announcement[] };
      setAnnouncements(data.announcements ?? []);
    } catch {
      setError('Failed to load announcements');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAnnouncements();
  }, [fetchAnnouncements]);

  const handleToggle = async (id: string) => {
    setToggling(id);
    try {
      await fetch(`/api/announcements/${id}/toggle`, { method: 'POST' });
      await fetchAnnouncements();
    } finally {
      setToggling(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this announcement? This cannot be undone.')) return;
    setDeleting(id);
    try {
      await fetch(`/api/announcements/${id}`, { method: 'DELETE' });
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
    } finally {
      setDeleting(null);
    }
  };

  const copyScript = async () => {
    const key = workspace?.workspaceKey ?? 'YOUR_KEY';
    const snippet = `<script src="https://cdn.announckit.io/widget.js" data-workspace="${key}"></script>`;
    await navigator.clipboard.writeText(snippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="h-8 w-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Announcements</h1>
          <p className="text-sm text-gray-400 mt-0.5">{announcements.length} total</p>
        </div>
        <Link
          href="/dashboard/announcements/new"
          className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-gray-900 font-semibold py-2 px-4 rounded-lg transition-colors text-sm"
        >
          <Plus className="h-4 w-4" />
          New Announcement
        </Link>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Table or Empty State */}
      {announcements.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-[#1f2937] rounded-xl border border-gray-700">
          <Megaphone className="h-12 w-12 text-gray-600 mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">No announcements yet</h3>
          <p className="text-gray-400 text-sm mb-6">Create your first announcement to start reaching your users.</p>
          <Link
            href="/dashboard/announcements/new"
            className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-gray-900 font-semibold py-2 px-4 rounded-lg transition-colors text-sm"
          >
            <Plus className="h-4 w-4" />
            Create your first announcement
          </Link>
        </div>
      ) : (
        <div className="bg-[#1f2937] rounded-xl border border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="text-left px-6 py-3 text-gray-400 font-medium">Name</th>
                  <th className="text-left px-6 py-3 text-gray-400 font-medium">Type</th>
                  <th className="text-left px-6 py-3 text-gray-400 font-medium">Status</th>
                  <th className="text-right px-6 py-3 text-gray-400 font-medium">Impressions</th>
                  <th className="text-right px-6 py-3 text-gray-400 font-medium">CTR</th>
                  <th className="text-right px-6 py-3 text-gray-400 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {announcements.map((a) => (
                  <tr key={a.id} className="border-b border-gray-700/50 hover:bg-gray-700/20 transition-colors">
                    <td className="px-6 py-4">
                      <span className="font-medium text-white">{a.title}</span>
                    </td>
                    <td className="px-6 py-4">
                      <TypeBadge type={a.type} />
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge isActive={a.isActive} />
                    </td>
                    <td className="px-6 py-4 text-right text-gray-300">
                      {(a.impressionCount ?? 0).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right text-gray-300">
                      {ctr(a)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => router.push(`/dashboard/announcements/${a.id}/edit`)}
                          className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-600 rounded transition-colors"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleToggle(a.id)}
                          disabled={toggling === a.id}
                          className={`p-1.5 rounded transition-colors ${a.isActive ? 'text-green-400 hover:text-green-300 hover:bg-green-500/10' : 'text-gray-500 hover:text-gray-300 hover:bg-gray-600'}`}
                          title={a.isActive ? 'Pause' : 'Activate'}
                        >
                          <Power className={`h-4 w-4 ${toggling === a.id ? 'opacity-50' : ''}`} />
                        </button>
                        <button
                          onClick={() => handleDelete(a.id)}
                          disabled={deleting === a.id}
                          className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
                          title="Delete"
                        >
                          <Trash2 className={`h-4 w-4 ${deleting === a.id ? 'opacity-50' : ''}`} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Install Script Card */}
      <div className="bg-[#1f2937] rounded-xl border border-gray-700 p-6">
        <h3 className="text-base font-semibold text-white mb-1">Install Widget</h3>
        <p className="text-sm text-gray-400 mb-4">Add this script tag to your website's <code className="text-amber-400">&lt;head&gt;</code> or before <code className="text-amber-400">&lt;/body&gt;</code>.</p>
        <div className="flex items-stretch gap-2">
          <div className="flex-1 bg-gray-900 rounded-lg px-4 py-3 font-mono text-sm text-gray-300 overflow-x-auto">
            {`<script src="https://cdn.announckit.io/widget.js" data-workspace="${workspace?.workspaceKey ?? 'YOUR_KEY'}"></script>`}
          </div>
          <button
            onClick={copyScript}
            className="flex-shrink-0 flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 hover:text-white rounded-lg transition-colors text-sm font-medium"
          >
            {copied ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
      </div>
    </div>
  );
}
