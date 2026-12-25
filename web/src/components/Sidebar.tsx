'use client';

import { useState } from 'react';
import Link from 'next/link';

const NAV = [
  { href: '/profile', label: 'Profile', icon: 'person' },
  { href: '/tracker', label: 'Tracker', icon: 'view_kanban' },
  { href: '/cv', label: 'CV', icon: 'description' },
  { href: '/followup', label: 'Follow-up', icon: 'mark_email_read' },
  { href: '/interview', label: 'Interview', icon: 'groups' },
];

export function Sidebar({ active }: { active: 'profile' | 'tracker' | 'cv' | 'followup' | 'interview' }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <>
      <aside
        className={`hidden md:flex md:flex-col shrink-0 min-h-screen bg-bg px-gutter-lg py-gutter-xl justify-between transition-all duration-panel-transition ease-panel-transition ${
          collapsed ? 'md:w-20' : 'md:w-60'
        }`}
      >
        <div className="flex flex-col gap-gutter-2xl">
          <div className={`flex items-center gap-gutter-sm px-gutter-xs ${collapsed ? 'flex-col' : 'justify-between'}`}>
            <div className="flex items-center gap-gutter-sm min-w-0">
              <div className="w-8 h-8 rounded-control bg-primary text-on-primary flex items-center justify-center shrink-0" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="16" rx="3"></rect>
                  <path d="M8 10h8"></path>
                  <path d="M8 14h5"></path>
                </svg>
              </div>
              {!collapsed && (
                <span className="font-title text-title-md text-text truncate">Open-Career</span>
              )}
            </div>
            <button
              type="button"
              aria-label={collapsed ? 'Lebarkan sidebar' : 'Ciutkan sidebar'}
              onClick={() => setCollapsed(c => !c)}
              className="inline-flex items-center justify-center w-8 h-8 rounded-control bg-surface text-muted border border-border transition-colors duration-state-change ease-state-change hover:bg-inset hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">dock_to_right</span>
            </button>
          </div>

          <nav aria-label="Menu utama" className="flex flex-col gap-gutter-xs">
            {!collapsed && (
              <span className="px-gutter-sm pb-gutter-xs font-label text-label-sm text-muted uppercase">MENU</span>
            )}
            {NAV.map(item => {
              const isActive = item.href === `/${active}`;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded-control transition-colors duration-state-change ${
                    isActive
                      ? 'bg-surface border border-border text-text shadow-sm'
                      : 'text-muted hover:bg-surface hover:text-text'
                  }`}
                >
                  <span className={`material-symbols-outlined text-[18px] shrink-0 ${isActive ? 'text-text' : ''}`} aria-hidden="true">
                    {item.icon}
                  </span>
                  {!collapsed && <span className="font-body text-body-medium">{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        {!collapsed && (
          <div className="px-gutter-sm py-gutter-sm rounded-control bg-inset border border-border flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-muted tabular-nums">127.0.0.1 · Lokal</span>
            <span className="w-2 h-2 rounded-pill bg-on-pill-green shrink-0" aria-hidden="true"></span>
          </div>
        )}
      </aside>

      <nav
        aria-label="Menu utama ponsel"
        className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-surface border-t border-border px-gutter-lg py-gutter-sm flex items-center justify-around"
      >
        {NAV.map(item => {
          const isActive = item.href === `/${active}`;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-control ${
                isActive ? 'bg-inset text-text' : 'text-muted hover:text-text'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{item.icon}</span>
              <span className="font-label text-label-md">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}

export function AppShell({ active, children }: { active: 'profile' | 'tracker' | 'cv' | 'followup' | 'interview'; children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-bg">
      <Sidebar active={active} />
      <main className="flex-1 min-w-0 p-gutter-md md:p-gutter-lg pb-24 md:pb-gutter-lg">
        {children}
      </main>
    </div>
  );
}
