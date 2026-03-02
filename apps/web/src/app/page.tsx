import Link from 'next/link';
import { Megaphone, Zap, Target, Package, BarChart2, CreditCard, Hammer, Check, X } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#111827] text-white">
      {/* ─── Sticky Nav ──────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 bg-[#111827]/90 backdrop-blur-md border-b border-gray-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <Megaphone className="h-6 w-6 text-amber-400" />
            <span className="font-bold text-lg text-white">AnnouncKit</span>
          </div>
          <nav className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm text-gray-400 hover:text-white transition-colors">Features</a>
            <a href="#pricing" className="text-sm text-gray-400 hover:text-white transition-colors">Pricing</a>
            <a href="#" className="text-sm text-gray-400 hover:text-white transition-colors">Docs</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="hidden sm:block text-sm text-gray-400 hover:text-white transition-colors">
              Sign in
            </Link>
            <Link
              href="/signup"
              className="bg-amber-500 hover:bg-amber-400 text-gray-900 font-semibold px-4 py-2 rounded-lg text-sm transition-colors"
            >
              Start Free
            </Link>
          </div>
        </div>
      </header>

      {/* ─── Hero ─────────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-20 pb-24 px-4 sm:px-6">
        {/* Glow */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="h-[500px] w-[900px] bg-amber-500/5 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 text-amber-400 px-3 py-1.5 rounded-full text-sm font-medium mb-6">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
            Hello Bar alternative — 3× cheaper
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight mb-6 leading-tight">
            Announcement bars that take{' '}
            <span className="text-amber-400">5 minutes</span>,<br />
            not 5 days.
          </h1>

          <p className="text-lg sm:text-xl text-gray-400 max-w-2xl mx-auto mb-10">
            Add product notices, sale banners, and feature announcements to your SaaS with one script tag.
            Hello Bar alternative at $9/mo.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/signup"
              className="w-full sm:w-auto bg-amber-500 hover:bg-amber-400 text-gray-900 font-bold px-8 py-3.5 rounded-xl text-base transition-colors shadow-lg shadow-amber-500/20"
            >
              Start for Free →
            </Link>
            <a
              href="#features"
              className="w-full sm:w-auto border border-gray-600 hover:border-gray-400 text-white font-semibold px-8 py-3.5 rounded-xl text-base transition-colors"
            >
              View Demo
            </a>
          </div>

          {/* Browser Mockup */}
          <div className="mt-14 max-w-2xl mx-auto">
            <div className="rounded-xl border border-gray-700 overflow-hidden shadow-2xl">
              {/* Browser chrome */}
              <div className="flex items-center gap-2 px-4 py-3 bg-gray-800 border-b border-gray-700">
                <div className="flex gap-1.5">
                  <div className="h-3 w-3 rounded-full bg-red-500/70" />
                  <div className="h-3 w-3 rounded-full bg-yellow-500/70" />
                  <div className="h-3 w-3 rounded-full bg-green-500/70" />
                </div>
                <div className="flex-1 bg-gray-700 rounded px-3 py-1 text-xs text-gray-400 text-center">
                  yourapp.com
                </div>
              </div>
              {/* Amber top bar */}
              <div className="bg-amber-500 text-gray-900 py-2.5 px-6 flex items-center justify-between text-sm font-semibold">
                <span>🎉 New feature: Auto-targeting is now live!</span>
                <a href="#" className="underline font-bold whitespace-nowrap">Learn more →</a>
              </div>
              {/* Page content placeholder */}
              <div className="bg-gray-900 p-6 space-y-3">
                <div className="h-5 bg-gray-700 rounded w-1/2" />
                <div className="h-3 bg-gray-700 rounded w-3/4" />
                <div className="h-3 bg-gray-700 rounded w-2/3" />
                <div className="mt-4 grid grid-cols-3 gap-3">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-20 bg-gray-800 rounded-lg border border-gray-700" />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Features ─────────────────────────────────────────────────────────── */}
      <section id="features" className="py-24 px-4 sm:px-6 bg-gray-900/30">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Everything you need to reach your users
            </h2>
            <p className="text-gray-400 max-w-xl mx-auto">
              One script tag gives you a full announcement toolkit — no complex setup, no dev time.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: <Hammer className="h-6 w-6" />,
                title: 'No-Code Builder',
                desc: 'Design announcement bars with our visual editor. Choose colors, types, and targeting — no dev needed.',
              },
              {
                icon: <Zap className="h-6 w-6" />,
                title: 'Instant Setup',
                desc: 'One script tag. Works on any website or SaaS app in under 5 minutes. Copy, paste, done.',
              },
              {
                icon: <Target className="h-6 w-6" />,
                title: 'Smart Targeting',
                desc: 'Show announcements on specific pages, to specific users, at specific times. Right message, right moment.',
              },
              {
                icon: <Package className="h-6 w-6" />,
                title: '5 Types',
                desc: 'Top bar, bottom bar, toast, modal, and inline — pick what fits your use case and brand.',
              },
              {
                icon: <BarChart2 className="h-6 w-6" />,
                title: 'Analytics Included',
                desc: 'Track impressions, clicks, CTR, and dismiss rates for every announcement. Know what works.',
              },
              {
                icon: <CreditCard className="h-6 w-6" />,
                title: 'Stripe Billing',
                desc: 'Simple per-seat pricing. Upgrade or downgrade anytime. No hidden fees, no lock-in.',
              },
            ].map((f) => (
              <div key={f.title} className="bg-[#1f2937] rounded-xl border border-gray-700 p-6 hover:border-amber-500/30 transition-colors">
                <div className="p-2.5 bg-amber-500/10 rounded-lg text-amber-400 w-fit mb-4">{f.icon}</div>
                <h3 className="text-base font-semibold text-white mb-2">{f.title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Pricing ──────────────────────────────────────────────────────────── */}
      <section id="pricing" className="py-24 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">Simple, transparent pricing</h2>
            <p className="text-gray-400">Start free. Upgrade when you grow.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Free */}
            <div className="bg-[#1f2937] rounded-2xl border border-gray-700 p-7 flex flex-col">
              <div className="mb-6">
                <h3 className="text-lg font-bold text-white mb-1">Free</h3>
                <p className="text-gray-400 text-sm">Perfect for getting started</p>
                <div className="mt-4">
                  <span className="text-4xl font-extrabold text-white">$0</span>
                  <span className="text-gray-400 text-sm ml-1">/mo</span>
                </div>
              </div>
              <ul className="space-y-3 mb-8 flex-1">
                {['1 announcement', '10K impressions/mo', 'Basic analytics', 'Community support'].map((f) => (
                  <li key={f} className="flex items-center gap-2.5 text-sm text-gray-300">
                    <Check className="h-4 w-4 text-green-400 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link href="/signup" className="block text-center border border-gray-600 hover:border-gray-400 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-colors">
                Start Free
              </Link>
            </div>

            {/* Indie — highlighted */}
            <div className="bg-[#1f2937] rounded-2xl border-2 border-amber-500 p-7 flex flex-col relative">
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                <span className="bg-amber-500 text-gray-900 text-xs font-bold px-3 py-1 rounded-full">Most Popular</span>
              </div>
              <div className="mb-6">
                <h3 className="text-lg font-bold text-white mb-1">Indie</h3>
                <p className="text-gray-400 text-sm">For growing indie products</p>
                <div className="mt-4">
                  <span className="text-4xl font-extrabold text-amber-400">$9</span>
                  <span className="text-gray-400 text-sm ml-1">/mo</span>
                </div>
              </div>
              <ul className="space-y-3 mb-8 flex-1">
                {['10 announcements', '100K impressions/mo', 'Full analytics', 'Email support', 'Custom colors', 'All announcement types'].map((f) => (
                  <li key={f} className="flex items-center gap-2.5 text-sm text-gray-300">
                    <Check className="h-4 w-4 text-amber-400 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link href="/signup" className="block text-center bg-amber-500 hover:bg-amber-400 text-gray-900 font-bold py-2.5 px-4 rounded-xl text-sm transition-colors shadow-lg shadow-amber-500/20">
                Get Started →
              </Link>
            </div>

            {/* Pro */}
            <div className="bg-[#1f2937] rounded-2xl border border-gray-700 p-7 flex flex-col">
              <div className="mb-6">
                <h3 className="text-lg font-bold text-white mb-1">Pro</h3>
                <p className="text-gray-400 text-sm">For teams and high-traffic apps</p>
                <div className="mt-4">
                  <span className="text-4xl font-extrabold text-white">$19</span>
                  <span className="text-gray-400 text-sm ml-1">/mo</span>
                </div>
              </div>
              <ul className="space-y-3 mb-8 flex-1">
                {['Unlimited announcements', 'Unlimited impressions', 'Advanced analytics', 'Priority support', 'Custom domains', 'API access'].map((f) => (
                  <li key={f} className="flex items-center gap-2.5 text-sm text-gray-300">
                    <Check className="h-4 w-4 text-green-400 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link href="/signup" className="block text-center border border-gray-600 hover:border-gray-400 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-colors">
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Competitor Comparison ────────────────────────────────────────────── */}
      <section className="py-16 px-4 sm:px-6 bg-gray-900/30">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3">How we compare</h2>
            <p className="text-gray-400">Same features. A fraction of the price.</p>
          </div>

          <div className="bg-[#1f2937] rounded-2xl border border-gray-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-700">
                    <th className="text-left px-6 py-4 text-gray-400 font-medium w-1/4">Feature</th>
                    <th className="px-6 py-4 text-center font-semibold text-amber-400 bg-amber-500/5 w-1/4">AnnouncKit</th>
                    <th className="px-6 py-4 text-center font-medium text-gray-400 w-1/4">Hello Bar</th>
                    <th className="px-6 py-4 text-center font-medium text-gray-400 w-1/4">Wisepops</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { feature: 'Starting price', announckit: '$9/mo', hellobar: '$29/mo', wisepops: '$39/mo', highlight: true },
                    { feature: 'Free tier', announckit: true, hellobar: true, wisepops: false },
                    { feature: 'Announcement types', announckit: '5 types', hellobar: '3 types', wisepops: '4 types' },
                    { feature: 'Analytics', announckit: true, hellobar: false, wisepops: true },
                    { feature: 'Custom colors', announckit: true, hellobar: true, wisepops: true },
                    { feature: 'Simple pricing', announckit: true, hellobar: false, wisepops: false },
                  ].map((row, idx) => (
                    <tr key={idx} className={`border-b border-gray-700/50 ${row.highlight ? 'bg-amber-500/3' : ''}`}>
                      <td className="px-6 py-4 text-gray-300 font-medium">{row.feature}</td>
                      {[
                        { val: row.announckit, amber: true },
                        { val: row.hellobar, amber: false },
                        { val: row.wisepops, amber: false },
                      ].map(({ val, amber }, i) => (
                        <td key={i} className={`px-6 py-4 text-center ${amber ? 'bg-amber-500/5' : ''}`}>
                          {typeof val === 'boolean' ? (
                            val
                              ? <Check className={`h-5 w-5 mx-auto ${amber ? 'text-amber-400' : 'text-green-400'}`} />
                              : <X className="h-5 w-5 mx-auto text-red-400/60" />
                          ) : (
                            <span className={`font-semibold ${amber ? 'text-amber-400' : 'text-gray-300'}`}>{val}</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* ─── CTA ──────────────────────────────────────────────────────────────── */}
      <section className="py-24 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Start reaching your users today
          </h2>
          <p className="text-gray-400 mb-8">
            Free tier forever. No credit card required. Set up in 5 minutes.
          </p>
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-gray-900 font-bold px-8 py-3.5 rounded-xl text-base transition-colors shadow-lg shadow-amber-500/20"
          >
            Start for Free →
          </Link>
        </div>
      </section>

      {/* ─── Footer ───────────────────────────────────────────────────────────── */}
      <footer className="border-t border-gray-800 py-12 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-8 mb-10">
            {/* Brand */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Megaphone className="h-5 w-5 text-amber-400" />
                <span className="font-bold text-white">AnnouncKit</span>
              </div>
              <p className="text-sm text-gray-500">Announcement bars for indie SaaS founders.</p>
            </div>
            {/* Product */}
            <div>
              <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Product</h4>
              <ul className="space-y-2">
                {['Features', 'Pricing', 'Docs', 'Changelog'].map((l) => (
                  <li key={l}>
                    <a href="#" className="text-sm text-gray-500 hover:text-white transition-colors">{l}</a>
                  </li>
                ))}
              </ul>
            </div>
            {/* Company */}
            <div>
              <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Company</h4>
              <ul className="space-y-2">
                {['Blog', 'About', 'Contact'].map((l) => (
                  <li key={l}>
                    <a href="#" className="text-sm text-gray-500 hover:text-white transition-colors">{l}</a>
                  </li>
                ))}
              </ul>
            </div>
            {/* Legal */}
            <div>
              <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Legal</h4>
              <ul className="space-y-2">
                {['Privacy Policy', 'Terms of Service', 'Cookie Policy'].map((l) => (
                  <li key={l}>
                    <a href="#" className="text-sm text-gray-500 hover:text-white transition-colors">{l}</a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-6 text-sm text-gray-600 text-center">
            © 2025 AnnouncKit. Built for indie SaaS founders.
          </div>
        </div>
      </footer>
    </div>
  );
}
