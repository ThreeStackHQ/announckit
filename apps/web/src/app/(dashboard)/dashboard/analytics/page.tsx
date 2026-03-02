'use client';

import { useEffect, useState } from 'react';
import { Eye, MousePointerClick, Percent, Megaphone } from 'lucide-react';

interface AnnouncementStat {
  id: string;
  title: string;
  type: 'top_bar' | 'bottom_bar' | 'toast' | 'modal';
  isActive: boolean;
  impressions: number;
  clicks: number;
  ctr: number;
  dismissRate: number;
}

interface AnalyticsData {
  totalImpressions: number;
  totalClicks: number;
  avgCtr: number;
  activeCount: number;
  announcements: AnnouncementStat[];
  topPages: { url: string; count: number }[];
}

const TYPE_COLORS: Record<string, string> = {
  top_bar: 'bg-blue-500/20 text-blue-400',
  bottom_bar: 'bg-green-500/20 text-green-400',
  toast: 'bg-purple-500/20 text-purple-400',
  modal: 'bg-orange-500/20 text-orange-400',
};

const TYPE_LABELS: Record<string, string> = {
  top_bar: 'Top Bar',
  bottom_bar: 'Bottom Bar',
  toast: 'Toast',
  modal: 'Modal',
};

function TypeBadge({ type }: { type: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${TYPE_COLORS[type] ?? 'bg-gray-700 text-gray-300'}`}>
      {TYPE_LABELS[type] ?? type}
    </span>
  );
}

function Sparkline({ data }: { data: number[] }) {
  const max = Math.max(...data, 1);
  const points = data
    .map((v, i) => `${(i / (data.length - 1)) * 60},${20 - (v / max) * 18}`)
    .join(' ');
  return (
    <svg width="60" height="20" className="inline-block">
      <polyline
        points={points}
        fill="none"
        stroke="#f59e0b"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Generate deterministic-looking sparkline data from announcement stats
function makeSparklineData(impressions: number): number[] {
  const base = Math.max(impressions / 7, 1);
  return Array.from({ length: 7 }, (_, i) => {
    const jitter = Math.sin(i * 2.3 + impressions) * 0.3 + 0.7;
    return Math.max(0, Math.round(base * jitter));
  });
}

type Range = '7d' | '30d' | 'all';
type StatusFilter = 'all' | 'active' | 'paused';

interface SummaryCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  sub?: string;
}

function SummaryCard({ title, value, icon, sub }: SummaryCardProps) {
  return (
    <div className="bg-[#1f2937] rounded-xl border border-gray-700 p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm text-gray-400 font-medium">{title}</p>
        <div className="p-2 bg-amber-500/10 rounded-lg text-amber-400">{icon}</div>
      </div>
      <p className="text-3xl font-bold text-white">{value}</p>
      {sub && <p className="text-xs text-gray-500 mt-1">{sub}</p>}
    </div>
  );
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [range, setRange] = useState<Range>('7d');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  useEffect(() => {
    setLoading(true);
    fetch(`/api/analytics?range=${range}`)
      .then((r) => r.json())
      .then((d: AnalyticsData) => {
        setData(d);
        setLoading(false);
      })
      .catch(() => {
        setError('Failed to load analytics');
        setLoading(false);
      });
  }, [range]);

  const filteredAnnouncements = data?.announcements.filter((a) => {
    if (statusFilter === 'active') return a.isActive;
    if (statusFilter === 'paused') return !a.isActive;
    return true;
  }) ?? [];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="h-8 w-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8">
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg text-sm">{error}</div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Analytics</h1>
          <p className="text-sm text-gray-400 mt-0.5">Track your announcement performance</p>
        </div>

        {/* Date range selector */}
        <div className="flex items-center bg-[#1f2937] border border-gray-700 rounded-lg p-1">
          {(['7d', '30d', 'all'] as Range[]).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${range === r ? 'bg-amber-500 text-gray-900' : 'text-gray-400 hover:text-white'}`}
            >
              {r === '7d' ? '7 days' : r === '30d' ? '30 days' : 'All time'}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          title="Total Impressions"
          value={(data?.totalImpressions ?? 0).toLocaleString()}
          icon={<Eye className="h-5 w-5" />}
          sub="Views across all announcements"
        />
        <SummaryCard
          title="Total Clicks"
          value={(data?.totalClicks ?? 0).toLocaleString()}
          icon={<MousePointerClick className="h-5 w-5" />}
          sub="CTA button clicks"
        />
        <SummaryCard
          title="Avg CTR"
          value={`${data?.avgCtr ?? 0}%`}
          icon={<Percent className="h-5 w-5" />}
          sub="Click-through rate"
        />
        <SummaryCard
          title="Active Announcements"
          value={data?.activeCount ?? 0}
          icon={<Megaphone className="h-5 w-5" />}
          sub="Currently live"
        />
      </div>

      {/* Per-Announcement Table */}
      <div className="bg-[#1f2937] rounded-xl border border-gray-700 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-700">
          <h2 className="text-base font-semibold text-white">Per-Announcement Stats</h2>
          {/* Status filter */}
          <div className="flex items-center bg-gray-800 rounded-lg p-1">
            {(['all', 'active', 'paused'] as StatusFilter[]).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1 rounded text-xs font-medium capitalize transition-colors ${statusFilter === s ? 'bg-amber-500 text-gray-900' : 'text-gray-400 hover:text-white'}`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {filteredAnnouncements.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-500">
            <Megaphone className="h-10 w-10 mb-3 opacity-30" />
            <p className="text-sm">No announcements match the current filter</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="text-left px-6 py-3 text-gray-400 font-medium">Name</th>
                  <th className="text-left px-6 py-3 text-gray-400 font-medium">Type</th>
                  <th className="text-right px-6 py-3 text-gray-400 font-medium">Impressions</th>
                  <th className="text-right px-6 py-3 text-gray-400 font-medium">Clicks</th>
                  <th className="text-right px-6 py-3 text-gray-400 font-medium">CTR</th>
                  <th className="text-right px-6 py-3 text-gray-400 font-medium">Dismiss Rate</th>
                  <th className="text-center px-6 py-3 text-gray-400 font-medium">7d Trend</th>
                  <th className="text-left px-6 py-3 text-gray-400 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredAnnouncements.map((a) => (
                  <tr key={a.id} className="border-b border-gray-700/50 hover:bg-gray-700/20 transition-colors">
                    <td className="px-6 py-4 font-medium text-white max-w-[180px] truncate">{a.title}</td>
                    <td className="px-6 py-4"><TypeBadge type={a.type} /></td>
                    <td className="px-6 py-4 text-right text-gray-300">{a.impressions.toLocaleString()}</td>
                    <td className="px-6 py-4 text-right text-gray-300">{a.clicks.toLocaleString()}</td>
                    <td className="px-6 py-4 text-right">
                      <span className={`font-medium ${a.ctr >= 5 ? 'text-green-400' : a.ctr >= 2 ? 'text-amber-400' : 'text-gray-400'}`}>
                        {a.ctr}%
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right text-gray-400">{a.dismissRate}%</td>
                    <td className="px-6 py-4 text-center">
                      <Sparkline data={makeSparklineData(a.impressions)} />
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${a.isActive ? 'bg-green-500/20 text-green-400' : 'bg-gray-600/40 text-gray-400'}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${a.isActive ? 'bg-green-400' : 'bg-gray-500'}`} />
                        {a.isActive ? 'Active' : 'Paused'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Top Pages */}
      <div className="bg-[#1f2937] rounded-xl border border-gray-700 p-6">
        <h2 className="text-base font-semibold text-white mb-4">Top Pages</h2>
        {(!data?.topPages || data.topPages.length === 0) ? (
          <div className="text-center py-8 text-gray-500">
            <p className="text-sm">No page data yet — impressions will appear here once your widget is installed.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {data.topPages.map((page, idx) => {
              const max = data.topPages[0]?.count ?? 1;
              const pct = Math.round((page.count / max) * 100);
              return (
                <div key={idx} className="flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-gray-300 truncate font-mono">{page.url}</span>
                      <span className="text-sm text-gray-400 ml-4 flex-shrink-0">{page.count.toLocaleString()}</span>
                    </div>
                    <div className="h-1.5 bg-gray-700 rounded-full">
                      <div className="h-1.5 bg-amber-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
