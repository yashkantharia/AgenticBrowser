import React, { useState, useEffect } from 'react';
import { Cpu, HardDrive, Share2, Activity, Zap, Server, Shield, Database } from 'lucide-react';

import { ManageModelsModal } from './modals/ManageModelsModal';

export function System() {
    const [stats, setStats] = useState({
        cpu: 12,
        memory: 45,
        agents: 3,
        uptime: '28m',
        models: ['llama3', 'llava', 'qwen2.5-coder']
    });
    const [isModelModalOpen, setIsModelModalOpen] = useState(false);

    useEffect(() => {
        // Mock data updates for "aliveness"
        const interval = setInterval(() => {
            setStats(prev => ({
                ...prev,
                cpu: Math.min(100, Math.max(5, prev.cpu + (Math.random() - 0.5) * 10)),
                memory: Math.min(100, Math.max(30, prev.memory + (Math.random() - 0.5) * 5)),
            }));
        }, 2000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="flex flex-col gap-6 p-8 h-full overflow-auto">
            <div className="flex items-center gap-4 mb-4">
                <div className="p-3 bg-purple-500/10 rounded-xl">
                    <Cpu className="w-8 h-8 text-purple-400" />
                </div>
                <div>
                    <h2 className="text-2xl font-light">System <span className="font-semibold text-white">Brain</span></h2>
                    <p className="text-zinc-500 text-sm">Monitor agent resources and local models</p>
                </div>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricCard
                    label="Neural Engine Load"
                    value={`${stats.cpu.toFixed(0)}%`}
                    icon={<Activity className="text-purple-400" />}
                    trend="active"
                />
                <MetricCard
                    label="Memory Usage"
                    value={`${stats.memory.toFixed(1)}%`}
                    icon={<HardDrive className="text-blue-400" />}
                    trend="stable"
                />
                <MetricCard
                    label="Active Agents"
                    value={stats.agents}
                    icon={<Share2 className="text-green-400" />}
                />
                <MetricCard
                    label="Session Uptime"
                    value={stats.uptime}
                    icon={<Zap className="text-yellow-400" />}
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-[300px]">
                {/* Model Status */}
                <div className="bg-zinc-900/50 border border-white/5 rounded-2xl p-6 backdrop-blur-sm flex flex-col">
                    <h3 className="text-sm font-medium text-zinc-400 mb-6 flex items-center gap-2">
                        <Database className="w-4 h-4" /> Loaded Models
                    </h3>
                    <div className="space-y-4">
                        {stats.models.map(model => (
                            <div key={model} className="flex items-center justify-between p-3 bg-zinc-950/50 border border-white/5 rounded-xl">
                                <span className="text-sm text-zinc-200">{model}</span>
                                <span className="px-2 py-1 bg-green-500/10 text-green-400 text-xs rounded-full">Ready</span>
                            </div>
                        ))}
                    </div>
                    <div className="mt-auto pt-6 text-center">
                        <button
                            onClick={() => setIsModelModalOpen(true)}
                            className="text-xs text-zinc-500 hover:text-white transition-colors"
                        >
                            Manage Models
                        </button>
                    </div>
                </div>

                {/* System Logs / Processes */}
                <div className="lg:col-span-2 bg-zinc-900/50 border border-white/5 rounded-2xl p-6 backdrop-blur-sm flex flex-col">
                    <h3 className="text-sm font-medium text-zinc-400 mb-6 flex items-center gap-2">
                        <Server className="w-4 h-4" /> Active Processes
                    </h3>

                    <div className="space-y-2 font-mono text-xs text-zinc-500">
                        <ProcessRow pid="8821" user="surfer_agent" status="idle" cpu="0.0%" mem="120MB" />
                        <ProcessRow pid="9923" user="coder_agent" status="sleeping" cpu="0.0%" mem="450MB" />
                        <ProcessRow pid="1102" user="ollama_service" status="running" cpu="1.2%" mem="4.2GB" />
                        <ProcessRow pid="4421" user="electron_main" status="running" cpu="4.5%" mem="180MB" />
                    </div>
                </div>
            </div>

            {/* Security Banner */}
            <div className="bg-gradient-to-r from-green-900/10 to-blue-900/10 border border-white/5 rounded-2xl p-4 flex items-center gap-4">
                <div className="p-2 bg-green-500/10 rounded-lg">
                    <Shield className="w-5 h-5 text-green-400" />
                </div>
                <div>
                    <h4 className="text-sm font-medium text-green-400">System Secure</h4>
                    <p className="text-xs text-zinc-400">Local-first privacy active. No data leaving device.</p>
                </div>
            </div>

            <ManageModelsModal isOpen={isModelModalOpen} onClose={() => setIsModelModalOpen(false)} />
        </div>
    );
}

function MetricCard({ label, value, icon, trend }: any) {
    return (
        <div className="bg-zinc-900/50 border border-white/5 rounded-2xl p-5 backdrop-blur-sm hover:border-white/10 transition-colors">
            <div className="flex justify-between items-start mb-4">
                <div className="p-2 bg-white/5 rounded-lg">{icon}</div>
                {trend && <span className="text-[10px] uppercase tracking-wider text-zinc-500">{trend}</span>}
            </div>
            <div className="text-2xl font-light text-white mb-1">{value}</div>
            <div className="text-xs text-zinc-500">{label}</div>
        </div>
    );
}

function ProcessRow({ pid, user, status, cpu, mem }: any) {
    return (
        <div className="grid grid-cols-5 p-2 hover:bg-white/5 rounded-lg transition-colors cursor-default">
            <span>{pid}</span>
            <span className="text-zinc-300">{user}</span>
            <span className={`${status === 'running' ? 'text-green-400' : 'text-zinc-500'}`}>{status}</span>
            <span>{cpu}</span>
            <span>{mem}</span>
        </div>
    );
}
