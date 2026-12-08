'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Network,
  Users,
  UserPlus,
  FileText,
  HardDrive,
  ChevronDown,
  Check,
} from 'lucide-react';
import { FOCUS_RING } from './astryx/tokens';

export type ActiveTab = 'graph' | 'profiles' | 'new' | 'reports' | 'data';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  targetCount?: number;
  companyCount?: number;
  handleCount?: number;
}

export function Navbar({
  activeTab,
  setActiveTab,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  const navItems: { id: ActiveTab; label: string; shortLabel: string; icon: React.ReactNode }[] = [
    { id: 'graph', label: 'Entity Graph', shortLabel: 'Graph', icon: <Network className="w-4 h-4" strokeWidth={1.5} /> },
    { id: 'profiles', label: 'Dossiers', shortLabel: 'Dossiers', icon: <Users className="w-4 h-4" strokeWidth={1.5} /> },
    { id: 'reports', label: 'Reports', shortLabel: 'Reports', icon: <FileText className="w-4 h-4" strokeWidth={1.5} /> },
    { id: 'data', label: 'Storage', shortLabel: 'Storage', icon: <HardDrive className="w-4 h-4" strokeWidth={1.5} /> },
  ];

  const activeNavItem = navItems.find((item) => item.id === activeTab) || {
    id: 'new' as ActiveTab,
    label: 'New Target',
    shortLabel: 'New',
    icon: <UserPlus className="w-4 h-4" strokeWidth={1.5} />,
  };

  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const handleSelectTab = (tab: ActiveTab) => {
    setMenuOpen(false);
    setActiveTab(tab);
  };

  return (
    <header className="border-b border-white/[0.08] bg-[#080f1d]/78 backdrop-blur-xl sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4 h-14">
          {/* Zone 1 (Left): Desktop Frosted Tab Pill & Mobile Menu Pill */}
          <div className="justify-self-start flex items-center min-w-0">
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-1 rounded-full bg-[#060c18]/70 border border-white/10 p-1"
            >
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-200 ease-out cursor-pointer ${FOCUS_RING} ${
                      isActive
                        ? 'bg-white/[0.13] text-white shadow-sm'
                        : 'text-white/70 hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    <span className={isActive ? 'text-cyan-300' : 'text-white/65'}>
                      {item.icon}
                    </span>
                    <span>{item.shortLabel}</span>
                  </button>
                );
              })}
            </nav>

            <div ref={menuContainerRef} className="relative lg:hidden">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label={`Navigation menu, current view ${activeNavItem.label}`}
                className={`inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-full bg-[#060c18]/75 hover:bg-[#0d182d]/85 border border-white/12 text-xs font-medium text-white shadow-sm whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer ${FOCUS_RING}`}
              >
                <span className="text-cyan-300 shrink-0 [&>svg]:w-3.5 [&>svg]:h-3.5">
                  {activeNavItem.icon}
                </span>
                <span>{activeNavItem.shortLabel}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-white/65 shrink-0 transition-transform duration-200 ${
                    menuOpen ? 'rotate-180' : ''
                  }`}
                  strokeWidth={1.75}
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label="Workspace views"
                  className="absolute left-0 top-full mt-2 w-48 rounded-2xl bg-[#09101f]/[0.98] backdrop-blur-2xl border border-white/14 p-1.5 shadow-[0_20px_50px_rgba(2,5,11,0.88)] z-50"
                >
                  {navItems.map((item) => {
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitem"
                        onClick={() => handleSelectTab(item.id)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`w-full flex items-center justify-between gap-2 px-3 min-h-[38px] rounded-xl text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer ${FOCUS_RING} ${
                          isActive
                            ? 'bg-white/[0.12] text-white'
                            : 'text-white/75 hover:text-white hover:bg-white/[0.07]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className={isActive ? 'text-cyan-300' : 'text-white/65'}>
                            {item.icon}
                          </span>
                          <span>{item.label}</span>
                        </span>
                        {isActive && (
                          <Check className="w-3.5 h-3.5 text-cyan-300 shrink-0" strokeWidth={1.75} />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Zone 2 (Center): Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleSelectTab('graph')}
            className={`justify-self-center flex items-center gap-2 shrink-0 cursor-pointer rounded-xl px-1.5 py-1 ${FOCUS_RING}`}
            aria-label="Specter OSINT Home"
          >
            <span className="w-7 h-7 rounded-xl border border-white/12 bg-white/[0.07] overflow-hidden flex items-center justify-center shrink-0">
              <img
                src="/logo.jpg"
                alt="Specter OSINT"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </span>
            <span className="font-sans font-semibold tracking-tight text-white text-base whitespace-nowrap shrink-0">
              SPECTER
            </span>
          </button>

          {/* Zone 3 (Right): Icon-Only Primary Cyan Add Target Action */}
          <div className="justify-self-end flex items-center shrink-0">
            <button
              type="button"
              onClick={() => handleSelectTab('new')}
              aria-label="Add Target"
              title="Add Target"
              aria-pressed={activeTab === 'new'}
              className={`w-10 h-10 rounded-full inline-flex items-center justify-center bg-cyan-500 hover:bg-cyan-400 text-slate-950 border border-cyan-300/45 shadow-sm active:scale-[0.97] transition-all duration-200 ease-out cursor-pointer ${
                activeTab === 'new' ? 'ring-2 ring-cyan-300/80 ring-offset-2 ring-offset-[#080f1d]' : ''
              } ${FOCUS_RING}`}
            >
              <UserPlus className="w-4 h-4" strokeWidth={1.9} />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
