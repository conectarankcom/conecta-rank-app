import { ReactNode } from 'react';

function SkeletonBox({ className }: { className?: string }) {
  return <div className={`bg-slate-800/60 rounded-xl animate-pulse ${className ?? ''}`} />;
}

function SkeletonLine({ className }: { className?: string }) {
  return <div className={`h-3 bg-slate-800/60 rounded animate-pulse ${className ?? ''}`} />;
}

function SkeletonAvatar() {
  return <div className="h-9 w-9 rounded-full bg-slate-800/60 animate-pulse shrink-0" />;
}

function SkeletonCard({ children, className }:   { children?: ReactNode; className?: string }) {
  return (
    <div className={`bg-slate-900/50 border border-slate-800/60 rounded-2xl p-5 space-y-4 ${className ?? ''}`}>
      {children}
    </div>
  );
}

function SkeletonHeader() {
  return (
    <div className="h-14 border-b border-slate-800/60 px-6 flex items-center gap-3">
      <SkeletonBox className="h-5 w-32" />
      <SkeletonBox className="h-5 w-48 ml-auto" />
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <SkeletonHeader />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <SkeletonCard key={i}>
              <SkeletonBox className="h-4 w-16" />
              <SkeletonBox className="h-8 w-24" />
              <SkeletonLine className="w-20" />
            </SkeletonCard>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <SkeletonCard>
              <SkeletonBox className="h-4 w-32" />
              <SkeletonBox className="h-64 w-full" />
            </SkeletonCard>
          </div>
          <SkeletonCard>
            <SkeletonBox className="h-4 w-28" />
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <SkeletonBox className="h-8 w-8 rounded-lg" />
                  <div className="flex-1 space-y-1.5">
                    <SkeletonLine className="w-3/4" />
                    <SkeletonLine className="w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          </SkeletonCard>
        </div>
      </div>
    </div>
  );
}

export function GeoSeoEditorSkeleton() {
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <SkeletonHeader />
      <div className="flex-1 overflow-y-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-4">
            <SkeletonCard>
              <SkeletonBox className="h-4 w-24" />
              <SkeletonBox className="h-32 w-full" />
              <SkeletonBox className="h-4 w-full" />
              <SkeletonBox className="h-4 w-3/4" />
            </SkeletonCard>
          </div>
          <div className="lg:col-span-2 space-y-4">
            <SkeletonCard>
              <div className="flex gap-2 mb-4">
                {[...Array(4)].map((_, i) => (
                  <SkeletonBox key={i} className="h-8 flex-1" />
                ))}
              </div>
              <SkeletonBox className="h-4 w-20" />
              <SkeletonBox className="h-10 w-full" />
              <SkeletonBox className="h-4 w-16" />
              <SkeletonBox className="h-10 w-full" />
              <SkeletonBox className="h-4 w-14" />
              <SkeletonBox className="h-24 w-full" />
            </SkeletonCard>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PostGeneratorSkeleton() {
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <SkeletonHeader />
      <div className="flex-1 overflow-y-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SkeletonCard>
            <SkeletonBox className="h-4 w-28" />
            <SkeletonBox className="h-10 w-full" />
            <SkeletonBox className="h-4 w-20" />
            <SkeletonBox className="h-10 w-full" />
            <SkeletonBox className="h-32 w-full" />
            <SkeletonBox className="h-20 w-full" />
          </SkeletonCard>
          <SkeletonCard className="min-h-[480px]">
            <SkeletonBox className="h-4 w-24" />
            <div className="space-y-3 pt-2">
              <SkeletonBox className="h-48 w-full" />
              <SkeletonLine className="w-full" />
              <SkeletonLine className="w-5/6" />
              <SkeletonLine className="w-4/6" />
            </div>
          </SkeletonCard>
        </div>
      </div>
    </div>
  );
}

export function ReviewsReplySkeleton() {
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <SkeletonHeader />
      <div className="flex-1 overflow-y-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {[...Array(4)].map((_, i) => (
              <SkeletonCard key={i}>
                <div className="flex items-start gap-3">
                  <SkeletonAvatar />
                  <div className="flex-1 space-y-2">
                    <SkeletonBox className="h-4 w-32" />
                    <SkeletonLine className="w-full" />
                    <SkeletonLine className="w-3/4" />
                  </div>
                </div>
              </SkeletonCard>
            ))}
          </div>
          <SkeletonCard className="min-h-[480px]">
            <SkeletonBox className="h-4 w-28" />
            <SkeletonBox className="h-32 w-full" />
            <SkeletonBox className="h-4 w-20" />
            <SkeletonBox className="h-24 w-full" />
          </SkeletonCard>
        </div>
      </div>
    </div>
  );
}

export function DirectoryScannerSkeleton() {
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <SkeletonHeader />
      <div className="flex-1 overflow-y-auto p-6 flex items-center justify-center">
        <SkeletonCard className="max-w-lg w-full text-center space-y-6 py-10">
          <SkeletonBox className="h-16 w-16 rounded-full mx-auto" />
          <SkeletonBox className="h-5 w-48 mx-auto" />
          <SkeletonLine className="w-64 mx-auto" />
          <SkeletonBox className="h-12 w-40 mx-auto rounded-xl" />
        </SkeletonCard>
      </div>
    </div>
  );
}

export function AdminPanelSkeleton() {
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <SkeletonHeader />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <SkeletonCard key={i}>
              <SkeletonBox className="h-4 w-20" />
              <SkeletonBox className="h-8 w-28" />
              <SkeletonLine className="w-16" />
            </SkeletonCard>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <SkeletonCard>
            <SkeletonBox className="h-4 w-32" />
            <SkeletonBox className="h-10 w-full" />
            <SkeletonBox className="h-10 w-full" />
            <SkeletonBox className="h-10 w-28" />
          </SkeletonCard>
          <div className="lg:col-span-2">
            <SkeletonCard>
              <SkeletonBox className="h-4 w-24" />
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 bg-slate-900/30 rounded-xl">
                    <SkeletonAvatar />
                    <div className="flex-1 space-y-1.5">
                      <SkeletonLine className="w-40" />
                      <SkeletonLine className="w-24" />
                    </div>
                    <SkeletonBox className="h-8 w-20 rounded-lg" />
                  </div>
                ))}
              </div>
            </SkeletonCard>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SettingsSkeleton() {
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <SkeletonHeader />
      <div className="flex-1 overflow-y-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SkeletonCard>
            <SkeletonBox className="h-4 w-28" />
            <SkeletonBox className="h-4 w-12" />
            <SkeletonBox className="h-10 w-full" />
            <SkeletonBox className="h-4 w-16" />
            <SkeletonBox className="h-10 w-full" />
            <SkeletonBox className="h-10 w-32" />
          </SkeletonCard>
          <SkeletonCard>
            <SkeletonBox className="h-4 w-32" />
            <div className="space-y-3">
              {[...Array(2)].map((_, i) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-slate-900/30 rounded-xl">
                  <SkeletonBox className="h-10 w-10 rounded-lg" />
                  <div className="flex-1 space-y-1.5">
                    <SkeletonLine className="w-36" />
                    <SkeletonLine className="w-24" />
                  </div>
                </div>
              ))}
            </div>
            <SkeletonBox className="h-10 w-40" />
          </SkeletonCard>
        </div>
      </div>
    </div>
  );
}

export function TabSkeleton({ tab }: { tab: string }) {
  switch (tab) {
    case 'dashboard': return <DashboardSkeleton />;
    case 'geoseo': return <GeoSeoEditorSkeleton />;
    case 'posts': return <PostGeneratorSkeleton />;
    case 'reviews': return <ReviewsReplySkeleton />;
    case 'scanner': return <DirectoryScannerSkeleton />;
    case 'admin': return <AdminPanelSkeleton />;
    case 'settings': return <SettingsSkeleton />;
    default: return <DashboardSkeleton />;
  }
}
