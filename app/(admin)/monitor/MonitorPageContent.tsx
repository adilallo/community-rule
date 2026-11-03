"use client";

import WebVitalsDashboard from "./_components/WebVitalsDashboard";
import Top from "../../components/navigation/Top";
import Footer from "../../components/navigation/Footer";
import { useMessages } from "../../contexts/MessagesContext";

export default function MonitorPageContent() {
  const m = useMessages();
  const p = m.pages.monitor;

  return (
    <div className="min-h-screen bg-[var(--color-surface-default-primary)]">
      <Top folderTop={false} />

      <main className="container mx-auto px-[var(--space-600)] py-[var(--space-800)]">
        <div className="max-w-6xl mx-auto">
          <div className="mb-[var(--space-800)]">
            <h1 className="text-4xl font-bold text-[var(--color-content-default-primary)] mb-[var(--space-400)]">
              {p.title}
            </h1>
            <p className="text-[var(--font-size-body-large)] text-[var(--color-content-default-secondary)]">
              {p.description}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-[var(--space-800)] mb-[var(--space-800)]">
            <div className="p-[var(--space-600)] bg-[var(--color-surface-default-secondary)] rounded-[var(--radius-400)]">
              <h2 className="text-2xl font-semibold mb-[var(--space-400)] text-[var(--color-content-default-primary)]">
                {p.performanceTargets.title}
              </h2>
              <div className="space-y-[var(--space-300)]">
                <div className="flex justify-between items-center">
                  <span className="text-[var(--font-size-body-medium)]">
                    {p.performanceTargets.loadTime}
                  </span>
                  <span className="font-semibold text-green-600">
                    {p.performanceTargets.loadTimeTarget}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[var(--font-size-body-medium)]">
                    {p.performanceTargets.lcp}
                  </span>
                  <span className="font-semibold text-green-600">
                    {p.performanceTargets.lcpTarget}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[var(--font-size-body-medium)]">
                    {p.performanceTargets.fid}
                  </span>
                  <span className="font-semibold text-green-600">
                    {p.performanceTargets.fidTarget}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[var(--font-size-body-medium)]">
                    {p.performanceTargets.cls}
                  </span>
                  <span className="font-semibold text-green-600">
                    {p.performanceTargets.clsTarget}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[var(--font-size-body-medium)]">
                    {p.performanceTargets.lighthouse}
                  </span>
                  <span className="font-semibold text-green-600">
                    {p.performanceTargets.lighthouseTarget}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-[var(--space-600)] bg-[var(--color-surface-default-secondary)] rounded-[var(--radius-400)]">
              <h2 className="text-2xl font-semibold mb-[var(--space-400)] text-[var(--color-content-default-primary)]">
                {p.optimizationStatus.title}
              </h2>
              <div className="space-y-[var(--space-300)]">
                <div className="flex items-center gap-[var(--space-200)]">
                  <span className="text-green-600">✅</span>
                  <span className="text-[var(--font-size-body-medium)]">
                    {p.optimizationStatus.codeSplitting}
                  </span>
                </div>
                <div className="flex items-center gap-[var(--space-200)]">
                  <span className="text-green-600">✅</span>
                  <span className="text-[var(--font-size-body-medium)]">
                    {p.optimizationStatus.reactMemo}
                  </span>
                </div>
                <div className="flex items-center gap-[var(--space-200)]">
                  <span className="text-green-600">✅</span>
                  <span className="text-[var(--font-size-body-medium)]">
                    {p.optimizationStatus.imageOptimization}
                  </span>
                </div>
                <div className="flex items-center gap-[var(--space-200)]">
                  <span className="text-green-600">✅</span>
                  <span className="text-[var(--font-size-body-medium)]">
                    {p.optimizationStatus.fontPreloading}
                  </span>
                </div>
                <div className="flex items-center gap-[var(--space-200)]">
                  <span className="text-green-600">✅</span>
                  <span className="text-[var(--font-size-body-medium)]">
                    {p.optimizationStatus.bundleAnalysis}
                  </span>
                </div>
                <div className="flex items-center gap-[var(--space-200)]">
                  <span className="text-green-600">✅</span>
                  <span className="text-[var(--font-size-body-medium)]">
                    {p.optimizationStatus.errorBoundaries}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <WebVitalsDashboard />

          <div className="mt-[var(--space-800)] p-[var(--space-600)] bg-[var(--color-surface-default-secondary)] rounded-[var(--radius-400)]">
            <h2 className="text-2xl font-semibold mb-[var(--space-400)] text-[var(--color-content-default-primary)]">
              {p.monitoringCommands.title}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-[var(--space-400)]">
              <div>
                <h3 className="font-semibold mb-[var(--space-200)] text-[var(--color-content-default-primary)]">
                  {p.monitoringCommands.bundleAnalyze.title}
                </h3>
                <code className="block p-[var(--space-200)] bg-[var(--color-surface-invert-brand-primary)] text-[var(--color-content-invert-primary)] rounded-[var(--radius-300)] text-sm">
                  {p.monitoringCommands.bundleAnalyze.command}
                </code>
              </div>
              <div>
                <h3 className="font-semibold mb-[var(--space-200)] text-[var(--color-content-default-primary)]">
                  {p.monitoringCommands.e2ePerformance.title}
                </h3>
                <code className="block p-[var(--space-200)] bg-[var(--color-surface-invert-brand-primary)] text-[var(--color-content-invert-primary)] rounded-[var(--radius-300)] text-sm">
                  {p.monitoringCommands.e2ePerformance.command}
                </code>
              </div>
              <div>
                <h3 className="font-semibold mb-[var(--space-200)] text-[var(--color-content-default-primary)]">
                  {p.monitoringCommands.lhciDesktop.title}
                </h3>
                <code className="block p-[var(--space-200)] bg-[var(--color-surface-invert-brand-primary)] text-[var(--color-content-invert-primary)] rounded-[var(--radius-300)] text-sm">
                  {p.monitoringCommands.lhciDesktop.command}
                </code>
              </div>
              <div>
                <h3 className="font-semibold mb-[var(--space-200)] text-[var(--color-content-default-primary)]">
                  {p.monitoringCommands.performanceBudget.title}
                </h3>
                <code className="block p-[var(--space-200)] bg-[var(--color-surface-invert-brand-primary)] text-[var(--color-content-invert-primary)] rounded-[var(--radius-300)] text-sm">
                  {p.monitoringCommands.performanceBudget.command}
                </code>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
