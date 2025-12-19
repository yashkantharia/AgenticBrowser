import React, { useState } from 'react';
import { Globe, Sparkles, Cpu } from 'lucide-react';
import { Surfer } from './components/Surfer';
import { Vibe } from './components/Vibe';
import { System } from './components/System';

type Tab = 'surfer' | 'vibe' | 'system';

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('surfer');

  return (
    <div className="flex flex-col h-screen w-full bg-zinc-950 text-white overflow-hidden">
      {/* Header with Navigation */}
      <header className="border-b border-white/5 bg-zinc-900/50 backdrop-blur-xl shrink-0">
        <div className="flex items-center justify-between px-6 py-4">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-purple-500/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-semibold">Vibe Browser</h1>
              <p className="text-xs text-zinc-500">AI-Powered Workspace</p>
            </div>
          </div>

          {/* Tab Navigation */}
          <nav className="flex gap-2 bg-zinc-900/80 p-1.5 rounded-xl border border-white/5">
            <TabButton
              icon={<Globe className="w-4 h-4" />}
              label="Surfer"
              isActive={activeTab === 'surfer'}
              onClick={() => setActiveTab('surfer')}
            />
            <TabButton
              icon={<Sparkles className="w-4 h-4" />}
              label="Vibe"
              isActive={activeTab === 'vibe'}
              onClick={() => setActiveTab('vibe')}
            />
            <TabButton
              icon={<Cpu className="w-4 h-4" />}
              label="System"
              isActive={activeTab === 'system'}
              onClick={() => setActiveTab('system')}
            />
          </nav>

          {/* Status Indicator */}
          <div className="flex items-center gap-2 px-3 py-1.5 bg-green-500/10 border border-green-500/20 rounded-lg">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            <span className="text-xs text-green-400 font-medium">Online</span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden">
        {activeTab === 'surfer' && <Surfer />}
        {activeTab === 'vibe' && <Vibe />}
        {activeTab === 'system' && <System />}
      </main>
    </div>
  );
}

interface TabButtonProps {
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  onClick: () => void;
}

function TabButton({ icon, label, isActive, onClick }: TabButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all ${isActive
          ? 'bg-white text-black shadow-lg'
          : 'text-zinc-400 hover:text-white hover:bg-white/5'
        }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

export default App;
