'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlignVerticalJustifyStart,
  AlignVerticalJustifyEnd,
  Bell,
  LayoutTemplate,
  ArrowLeft,
  Loader2,
} from 'lucide-react';

type AnnouncementType = 'top_bar' | 'bottom_bar' | 'toast' | 'modal';
type Targeting = 'all' | 'specific';

const TYPES: { value: AnnouncementType; label: string; icon: React.ReactNode; desc: string }[] = [
  { value: 'top_bar', label: 'Top Bar', icon: <AlignVerticalJustifyStart className="h-5 w-5" />, desc: 'Full-width bar at the top' },
  { value: 'bottom_bar', label: 'Bottom Bar', icon: <AlignVerticalJustifyEnd className="h-5 w-5" />, desc: 'Full-width bar at the bottom' },
  { value: 'toast', label: 'Toast', icon: <Bell className="h-5 w-5" />, desc: 'Floating card (bottom-right)' },
  { value: 'modal', label: 'Modal', icon: <LayoutTemplate className="h-5 w-5" />, desc: 'Centered overlay' },
];

interface FormState {
  title: string;
  body: string;
  type: AnnouncementType;
  ctaText: string;
  ctaUrl: string;
  bgColor: string;
  textColor: string;
  targeting: Targeting;
  urlPattern: string;
  isActive: boolean;
  startAt: string;
  endAt: string;
}

const DEFAULT_FORM: FormState = {
  title: '',
  body: '',
  type: 'top_bar',
  ctaText: '',
  ctaUrl: '',
  bgColor: '#f59e0b',
  textColor: '#ffffff',
  targeting: 'all',
  urlPattern: '',
  isActive: true,
  startAt: '',
  endAt: '',
};

// ─── Live Preview ────────────────────────────────────────────────────────────
function LivePreview({ form }: { form: FormState }) {
  const title = form.title || 'Your announcement title';
  const body = form.body || 'Your announcement message will appear here.';

  const barContent = (
    <div
      className="flex items-center justify-between gap-4 px-4 py-2 text-sm"
      style={{ backgroundColor: form.bgColor, color: form.textColor }}
    >
      <span className="font-medium truncate">{title} — {body}</span>
      {form.ctaText && (
        <span
          className="flex-shrink-0 px-3 py-1 rounded font-semibold text-xs border"
          style={{ borderColor: form.textColor, color: form.textColor }}
        >
          {form.ctaText}
        </span>
      )}
    </div>
  );

  const toastContent = (
    <div
      className="rounded-xl shadow-2xl p-4 max-w-xs text-sm"
      style={{ backgroundColor: form.bgColor, color: form.textColor }}
    >
      <p className="font-semibold mb-1">{title}</p>
      <p className="opacity-80 text-xs">{body}</p>
      {form.ctaText && (
        <button
          className="mt-3 px-3 py-1 rounded font-semibold text-xs border"
          style={{ borderColor: form.textColor, color: form.textColor }}
        >
          {form.ctaText}
        </button>
      )}
    </div>
  );

  const modalContent = (
    <div
      className="rounded-xl shadow-2xl p-6 max-w-sm w-full text-sm"
      style={{ backgroundColor: form.bgColor, color: form.textColor }}
    >
      <p className="font-semibold text-base mb-2">{title}</p>
      <p className="opacity-80 text-sm">{body}</p>
      {form.ctaText && (
        <button
          className="mt-4 px-4 py-2 rounded font-semibold text-sm border"
          style={{ borderColor: form.textColor, color: form.textColor }}
        >
          {form.ctaText}
        </button>
      )}
    </div>
  );

  return (
    <div className="bg-[#1f2937] rounded-xl border border-gray-700 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-700">
        <h3 className="text-sm font-medium text-gray-300">Live Preview</h3>
      </div>
      {/* Browser chrome mockup */}
      <div className="bg-gray-900 rounded-b-xl overflow-hidden">
        {/* Browser bar */}
        <div className="flex items-center gap-2 px-3 py-2 bg-gray-800">
          <div className="flex gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-red-500/70" />
            <div className="h-2.5 w-2.5 rounded-full bg-yellow-500/70" />
            <div className="h-2.5 w-2.5 rounded-full bg-green-500/70" />
          </div>
          <div className="flex-1 bg-gray-700 rounded px-2 py-1 text-xs text-gray-400 truncate">
            yourapp.com
          </div>
        </div>

        {/* Preview area */}
        <div className="relative min-h-[200px] bg-gray-900/50">
          {form.type === 'top_bar' && (
            <div className="w-full">{barContent}</div>
          )}

          {form.type === 'bottom_bar' && (
            <div className="absolute bottom-0 w-full">{barContent}</div>
          )}

          {form.type === 'toast' && (
            <div className="absolute bottom-4 right-4">{toastContent}</div>
          )}

          {form.type === 'modal' && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/30 p-4">
              {modalContent}
            </div>
          )}

          {/* Page content placeholder */}
          <div className="p-4 pt-8 space-y-2 opacity-20">
            <div className="h-4 bg-gray-600 rounded w-3/4" />
            <div className="h-3 bg-gray-600 rounded w-1/2" />
            <div className="h-3 bg-gray-600 rounded w-2/3" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Announcement Form ────────────────────────────────────────────────────────
export default function NewAnnouncementPage() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const body = {
        title: form.title,
        body: form.body,
        type: form.type,
        ctaText: form.ctaText || null,
        ctaUrl: form.ctaUrl || null,
        bgColor: form.bgColor,
        textColor: form.textColor,
        targetRules:
          form.targeting === 'specific' && form.urlPattern
            ? { urlPattern: form.urlPattern }
            : {},
        isActive: form.isActive,
        startAt: form.startAt ? new Date(form.startAt).toISOString() : null,
        endAt: form.endAt ? new Date(form.endAt).toISOString() : null,
      };

      const res = await fetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json() as { error?: string };
        setError(data.error ?? 'Failed to create announcement');
        return;
      }

      router.push('/dashboard/announcements');
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Link
          href="/dashboard/announcements"
          className="flex items-center gap-1.5 text-gray-400 hover:text-white transition-colors text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-white">New Announcement</h1>
          <p className="text-sm text-gray-400 mt-0.5">Create a new announcement for your users</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Form — 3/5 */}
          <div className="lg:col-span-3 space-y-6">
            {/* Title */}
            <div className="bg-[#1f2937] rounded-xl border border-gray-700 p-6 space-y-4">
              <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Content</h2>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">
                  Title <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => set('title', e.target.value)}
                  required
                  placeholder="e.g. New feature: Dark mode is here!"
                  className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-amber-500 transition-colors"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">
                  Body <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={form.body}
                  onChange={(e) => set('body', e.target.value)}
                  required
                  maxLength={1000}
                  rows={3}
                  placeholder="Write your announcement message..."
                  className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-amber-500 transition-colors resize-none"
                />
                <p className="text-xs text-gray-500 mt-1 text-right">{form.body.length}/1000</p>
              </div>

              {/* CTA */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">CTA Text</label>
                  <input
                    type="text"
                    value={form.ctaText}
                    onChange={(e) => set('ctaText', e.target.value)}
                    placeholder="Learn more"
                    className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-amber-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">CTA URL</label>
                  <input
                    type="url"
                    value={form.ctaUrl}
                    onChange={(e) => set('ctaUrl', e.target.value)}
                    placeholder="https://..."
                    className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-amber-500 transition-colors"
                  />
                </div>
              </div>
            </div>

            {/* Type Selector */}
            <div className="bg-[#1f2937] rounded-xl border border-gray-700 p-6 space-y-4">
              <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Type</h2>
              <div className="grid grid-cols-2 gap-3">
                {TYPES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => set('type', t.value)}
                    className={`flex items-start gap-3 p-3 rounded-lg border text-left transition-all ${
                      form.type === t.value
                        ? 'border-amber-500 bg-amber-500/10'
                        : 'border-gray-600 hover:border-gray-500 hover:bg-gray-700/30'
                    }`}
                  >
                    <span className={form.type === t.value ? 'text-amber-400' : 'text-gray-400'}>
                      {t.icon}
                    </span>
                    <div>
                      <p className={`text-sm font-medium ${form.type === t.value ? 'text-amber-400' : 'text-white'}`}>
                        {t.label}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">{t.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Appearance */}
            <div className="bg-[#1f2937] rounded-xl border border-gray-700 p-6 space-y-4">
              <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Appearance</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Background Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={form.bgColor}
                      onChange={(e) => set('bgColor', e.target.value)}
                      className="h-10 w-12 rounded cursor-pointer border border-gray-600 bg-transparent"
                    />
                    <input
                      type="text"
                      value={form.bgColor}
                      onChange={(e) => set('bgColor', e.target.value)}
                      pattern="#[0-9a-fA-F]{6}"
                      className="flex-1 bg-gray-900 border border-gray-600 rounded-lg px-3 py-2.5 text-white text-sm font-mono focus:outline-none focus:border-amber-500 transition-colors"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Text Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={form.textColor}
                      onChange={(e) => set('textColor', e.target.value)}
                      className="h-10 w-12 rounded cursor-pointer border border-gray-600 bg-transparent"
                    />
                    <input
                      type="text"
                      value={form.textColor}
                      onChange={(e) => set('textColor', e.target.value)}
                      pattern="#[0-9a-fA-F]{6}"
                      className="flex-1 bg-gray-900 border border-gray-600 rounded-lg px-3 py-2.5 text-white text-sm font-mono focus:outline-none focus:border-amber-500 transition-colors"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Targeting */}
            <div className="bg-[#1f2937] rounded-xl border border-gray-700 p-6 space-y-4">
              <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Targeting</h2>
              <div className="space-y-2">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="radio"
                    name="targeting"
                    value="all"
                    checked={form.targeting === 'all'}
                    onChange={() => set('targeting', 'all')}
                    className="text-amber-500 focus:ring-amber-500"
                  />
                  <span className="text-sm text-white">All pages</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="radio"
                    name="targeting"
                    value="specific"
                    checked={form.targeting === 'specific'}
                    onChange={() => set('targeting', 'specific')}
                    className="text-amber-500 focus:ring-amber-500"
                  />
                  <span className="text-sm text-white">Specific URL pattern</span>
                </label>
              </div>
              {form.targeting === 'specific' && (
                <input
                  type="text"
                  value={form.urlPattern}
                  onChange={(e) => set('urlPattern', e.target.value)}
                  placeholder="e.g. /pricing* or https://app.example.com/dashboard"
                  className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-amber-500 transition-colors"
                />
              )}
            </div>

            {/* Schedule & Status */}
            <div className="bg-[#1f2937] rounded-xl border border-gray-700 p-6 space-y-4">
              <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Schedule & Status</h2>

              {/* Active toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-white">Active</p>
                  <p className="text-xs text-gray-400">Show this announcement to users immediately</p>
                </div>
                <button
                  type="button"
                  onClick={() => set('isActive', !form.isActive)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${form.isActive ? 'bg-amber-500' : 'bg-gray-600'}`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${form.isActive ? 'translate-x-6' : 'translate-x-1'}`}
                  />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Start Date (optional)</label>
                  <input
                    type="datetime-local"
                    value={form.startAt}
                    onChange={(e) => set('startAt', e.target.value)}
                    className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-amber-500 transition-colors [color-scheme:dark]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">End Date (optional)</label>
                  <input
                    type="datetime-local"
                    value={form.endAt}
                    onChange={(e) => set('endAt', e.target.value)}
                    className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-amber-500 transition-colors [color-scheme:dark]"
                  />
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-gray-900 font-semibold py-2.5 px-6 rounded-lg transition-colors"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {saving ? 'Creating...' : 'Create Announcement'}
              </button>
              <Link
                href="/dashboard/announcements"
                className="py-2.5 px-4 text-gray-400 hover:text-white transition-colors text-sm"
              >
                Cancel
              </Link>
            </div>
          </div>

          {/* Preview — 2/5 */}
          <div className="lg:col-span-2">
            <div className="sticky top-4">
              <LivePreview form={form} />
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
