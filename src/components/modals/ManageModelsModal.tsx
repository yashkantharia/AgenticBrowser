import React, { useState, useEffect } from 'react';
import { X, Download, Trash2, Database, Loader2, Check, Cpu, Globe } from 'lucide-react';

interface ManageModelsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function ManageModelsModal({ isOpen, onClose }: ManageModelsModalProps) {
    const [installedModels, setInstalledModels] = useState<any[]>([]);
    const [config, setConfig] = useState<{ agents: { coder: string, surfer: string }, disabled_models: string[] }>({
        agents: { coder: '', surfer: '' },
        disabled_models: []
    });
    const [isLoading, setIsLoading] = useState(false);
    const [pullModel, setPullModel] = useState('');
    const [pullProgress, setPullProgress] = useState<string | null>(null);

    // Fetch models and config on open
    useEffect(() => {
        if (isOpen) {
            fetchModels();
            fetchConfig();
        }
    }, [isOpen]);

    const fetchModels = async () => {
        setIsLoading(true);
        try {
            const res = await fetch('http://localhost:5000/system/models');
            const data = await res.json();
            console.log("Fetched models:", data);
            setInstalledModels(data.models || []);
        } catch (e) {
            console.error("Failed to fetch models", e);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchConfig = async () => {
        try {
            const res = await fetch('http://localhost:5000/system/config');
            const data = await res.json();
            setConfig({
                agents: data.agents || { coder: '', surfer: '' },
                disabled_models: data.disabled_models || []
            });
        } catch (e) {
            console.error("Failed to fetch config", e);
        }
    };

    const updateConfig = async (newConfig: any) => {
        setConfig(newConfig);
        try {
            await fetch('http://localhost:5000/system/config', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newConfig),
            });
        } catch (e) {
            console.error("Failed to save config", e);
        }
    };

    const handleAssign = (agent: 'coder' | 'surfer', model: string) => {
        const newConfig = { ...config, agents: { ...config.agents, [agent]: model } };
        updateConfig(newConfig);
    };

    const toggleEnable = (modelName: string) => {
        const isDisabled = config.disabled_models.includes(modelName);
        let newDisabled = [...config.disabled_models];
        if (isDisabled) {
            newDisabled = newDisabled.filter(m => m !== modelName);
        } else {
            newDisabled.push(modelName);
        }
        updateConfig({ ...config, disabled_models: newDisabled });
    };

    const handlePull = async () => {
        if (!pullModel) return;
        setPullProgress("Starting pull...");
        try {
            const res = await fetch('http://localhost:5000/system/pull', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ model: pullModel }),
            });

            // Stream response for progress
            const reader = res.body?.getReader();
            const decoder = new TextDecoder();

            while (reader) {
                const { done, value } = await reader.read();
                if (done) break;
                const text = decoder.decode(value);
                setPullProgress(text);
                // If text contains "success", refresh list
                if (text.includes("success")) {
                    fetchModels();
                    setPullModel('');
                    setTimeout(() => setPullProgress(null), 2000);
                }
            }
        } catch (e) {
            setPullProgress("Error pulling model");
        }
    };

    const handleDelete = async (modelName: string) => {
        if (!confirm(`Delete ${modelName}?`)) return;
        try {
            await fetch('http://localhost:5000/system/delete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ model: modelName }),
            });
            fetchModels();
        } catch (e) {
            alert("Failed to delete model");
        }
    }

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-zinc-900 border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[85vh]">
                <div className="p-4 border-b border-white/5 flex items-center justify-between bg-zinc-950/50">
                    <h2 className="text-lg font-medium text-white flex items-center gap-2">
                        <Database className="w-5 h-5 text-purple-400" />
                        Manage Models
                    </h2>
                    <button onClick={onClose} className="p-1 hover:bg-white/5 rounded-lg transition-colors">
                        <X className="w-5 h-5 text-zinc-400" />
                    </button>
                </div>

                {/* Agent Assignment Section */}
                <div className="p-4 bg-zinc-900/50 border-b border-white/5 space-y-4 relative z-40">
                    <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Agent Assignment</h3>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-zinc-950 p-3 rounded-xl border border-white/5">
                            <div className="flex items-center gap-2 mb-2">
                                <Cpu className="w-4 h-4 text-blue-400" />
                                <span className="text-sm font-medium text-zinc-300">Coder Agent</span>
                            </div>
                            <select
                                className="w-full bg-zinc-900 border border-white/10 rounded-lg text-xs text-white p-2 focus:outline-none focus:border-blue-500/50 relative z-50"
                                value={config.agents.coder}
                                onChange={(e) => handleAssign('coder', e.target.value)}
                            >
                                <option value="" disabled>Select Model</option>
                                {installedModels.map((m: any) => {
                                    const name = m.model || m.name;
                                    return <option key={name} value={name}>{name}</option>
                                })}
                            </select>
                        </div>
                        <div className="bg-zinc-950 p-3 rounded-xl border border-white/5">
                            <div className="flex items-center gap-2 mb-2">
                                <Globe className="w-4 h-4 text-green-400" />
                                <span className="text-sm font-medium text-zinc-300">Surfer Agent</span>
                            </div>
                            <select
                                className="w-full bg-zinc-900 border border-white/10 rounded-lg text-xs text-white p-2 focus:outline-none focus:border-green-500/50 relative z-50"
                                value={config.agents.surfer}
                                onChange={(e) => handleAssign('surfer', e.target.value)}
                            >
                                <option value="" disabled>Select Model</option>
                                {installedModels.map((m: any) => {
                                    const name = m.model || m.name;
                                    return <option key={name} value={name}>{name}</option>
                                })}
                            </select>
                        </div>
                    </div>
                </div>

                {/* Pull Section */}
                <div className="p-4 bg-zinc-950/30 border-b border-white/5 space-y-2 relative z-30">
                    <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Install New Model</h3>
                    <div className="flex gap-2">
                        <input
                            className="flex-1 bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500/50"
                            placeholder="Model name (e.g. llama3, mistral)"
                            value={pullModel}
                            onChange={(e) => setPullModel(e.target.value)}
                        />
                        <button
                            onClick={handlePull}
                            disabled={!pullModel || !!pullProgress}
                            className="bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
                        >
                            {pullProgress ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                            Pull
                        </button>
                    </div>
                    {pullProgress && (
                        <p className="mt-2 text-xs text-zinc-400 font-mono truncate">{pullProgress}</p>
                    )}
                </div>

                {/* Installed List */}
                <div className="flex-1 overflow-auto p-4 space-y-2">
                    <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Installed Models</h3>
                    {isLoading ? (
                        <div className="flex justify-center p-8"><Loader2 className="w-6 h-6 animate-spin text-zinc-500" /></div>
                    ) : installedModels.length === 0 ? (
                        <div className="text-center text-zinc-500 p-8">No models found</div>
                    ) : (
                        installedModels.map((m: any) => {
                            const modelName = m.model || m.name; // Handle both cases for robustness
                            const isDisabled = config.disabled_models.includes(modelName);
                            return (
                                <div key={modelName} className={`flex items-center justify-between p-3 border rounded-xl group transition-colors ${isDisabled ? 'bg-zinc-900/30 border-white/5 opacity-60' : 'bg-zinc-800/30 border-white/10 hover:border-white/20'}`}>
                                    <div className="flex items-center gap-3">
                                        <button
                                            onClick={() => toggleEnable(modelName)}
                                            className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${isDisabled ? 'bg-zinc-800 text-zinc-600' : 'bg-green-500/20 text-green-400'}`}
                                            title={isDisabled ? "Enable Model" : "Disable Model"}
                                        >
                                            <Check className={`w-3 h-3 ${isDisabled ? 'opacity-0' : 'opacity-100'}`} />
                                        </button>
                                        <div>
                                            <div className="text-sm font-medium text-white">{modelName}</div>
                                            <div className="text-xs text-zinc-500">{(m.size / 1024 / 1024 / 1024).toFixed(2)} GB • {m.details?.family || 'Unknown family'}</div>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => handleDelete(modelName)}
                                        className="p-2 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                                        title="Delete Model"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
}
