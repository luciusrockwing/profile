'use client';

import React from 'react';
import {
  Network,
  Users,
  UserPlus,
  FileText,
  HardDrive,
} from 'lucide-react';
import { AstryxButton } from './astryx/Button';
import { AstryxBadge } from './astryx/Badge';

export type ActiveTab = 'graph' | 'profiles' | 'new' | 'reports' | 'data';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  targetCount: number;
  companyCount: number;
  handleCount: number;
}

export function Navbar({
  activeTab,
  setActiveTab,
  targetCount,
  companyCount,
  handleCount,
}: NavbarProps) {
  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: 'graph', label: 'Entity Graph', icon: <Network className="w-4 h-4" /> },
    { id: 'profiles', label: 'Dossiers', icon: <Users className="w-4 h-4" /> },
    { id: 'reports', label: 'Forensic Reports', icon: <FileText className="w-4 h-4" /> },
    { id: 'data', label: 'Storage & DB', icon: <HardDrive className="w-4 h-4" /> },
  ];

  return (
    <header className="border-b border-[#121d33] bg-[#070b14]/95 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-2 gap-y-2 py-2 lg:py-0 lg:h-16">
          {/* Astryx Brand Mark */}
          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded border border-cyan-500/50 bg-black overflow-hidden flex items-center justify-center shadow-sm shadow-cyan-500/20 shrink-0">
              <img
                src="/logo.jpg"
                alt="Specter OSINT"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-1.5 sm:space-x-2 whitespace-nowrap">
                <span className="font-mono font-bold tracking-wider text-slate-100 text-xs sm:text-base">
                  SPECTER <span className="text-cyan-400 font-normal">/</span> OSINT
                </span>
                <AstryxBadge variant="hairline" color="emerald" dot>
                  ZERO-BLOB
                </AstryxBadge>
              </div>
              <p className="text-[10px] text-slate-400 font-mono hidden 2xl:block whitespace-nowrap">
                Astryx Cyber Engine • Direct-Link Client Architecture
              </p>
            </div>
          </div>

          {/* Astryx Live Telemetry Bar */}
          <div className="hidden xl:flex items-center space-x-3 text-xs font-mono text-slate-400 border-l border-r border-[#121d33] px-3 shrink-0 whitespace-nowrap">
            <div className="flex items-center space-x-1.5">
              <span className="text-slate-500">TARGETS:</span>
              <span className="text-cyan-400 font-semibold tabular-nums">{targetCount}</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="text-slate-500">CORPS:</span>
              <span className="text-amber-400 font-semibold tabular-nums">{companyCount}</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="text-slate-500">SLOTS:</span>
              <span className="text-emerald-400 font-semibold tabular-nums">{handleCount}</span>
            </div>
          </div>

          {/* Quick Action Button on Mobile right-side, grouped with nav on lg+ */}
          <div className="flex items-center lg:order-3 shrink-0 ml-auto lg:ml-0">
            <AstryxButton
              variant={activeTab === 'new' ? 'primary' : 'outline'}
              size="sm"
              icon={<UserPlus className="w-3.5 h-3.5" />}
              onClick={() => setActiveTab('new')}
              aria-label="Add New OSINT Target"
              className="px-2 sm:px-3"
            >
              <span className="font-mono font-medium hidden sm:inline">Add Target</span>
              <span className="font-mono font-medium sm:hidden">Add</span>
            </AstryxButton>
          </div>

          {/* Navigation Controls */}
          <nav className="w-full lg:w-auto lg:order-2 flex items-center justify-between lg:justify-start space-x-1 pt-1.5 lg:pt-0 border-t border-[#121d33]/70 lg:border-t-0 overflow-x-auto no-scrollbar">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center justify-center lg:justify-start flex-1 lg:flex-none space-x-1.5 px-2.5 py-1.5 rounded text-xs font-mono whitespace-nowrap transition-colors relative ${
                    isActive
                      ? 'text-cyan-300 bg-cyan-950/40 border border-cyan-500/40'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-[#0e1626] border border-transparent'
                  }`}
                  aria-label={item.label}
                >
                  <span className={isActive ? 'text-cyan-400' : 'text-slate-400'}>
                    {item.icon}
                  </span>
                  <span className="hidden md:inline">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
