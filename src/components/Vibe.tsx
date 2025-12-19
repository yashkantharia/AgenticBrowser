import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, ArrowRight, Code, Play, Terminal, Cpu, Save, RefreshCw, Plus, Trash2, Download, FileCode } from 'lucide-react';

import CurrentApp from './generated/CurrentApp';

interface VibeApp {
    id: string;
    name: string;
    code: string;
    createdAt: number;
}

export function Vibe() {
    const [apps, setApps] = useState<VibeApp[]>([]);
    const [currentAppId, setCurrentAppId] = useState<string | null>(null);
    const [prompt, setPrompt] = useState('');
    const [isThinking, setIsThinking] = useState(false);
    const [messages, setMessages] = useState<{ role: 'user' | 'assistant', content: string }[]>([]);
    const [viewMode, setViewMode] = useState<'code' | 'preview'>('preview');
    const [isSaving, setIsSaving] = useState(false);
    const [componentKey, setComponentKey] = useState(0);
    const codeChangeTimerRef = useRef<number | null>(null);

    // Load apps from localStorage on mount
    useEffect(() => {
        const savedApps = localStorage.getItem('vibeApps');
        if (savedApps) {
            const parsedApps = JSON.parse(savedApps);
            setApps(parsedApps);
            if (parsedApps.length > 0) {
                setCurrentAppId(parsedApps[0].id);
            }
        }
    }, []);

    // Save apps to localStorage whenever they change
    useEffect(() => {
        if (apps.length > 0) {
            localStorage.setItem('vibeApps', JSON.stringify(apps));
        } else {
            localStorage.removeItem('vibeApps'); // Clear storage when no apps
        }
    }, [apps]);

    const currentApp = apps.find(app => app.id === currentAppId);
    const generatedCode = currentApp?.code || null;

    // Auto-refresh preview when code is edited
    useEffect(() => {
        if (generatedCode && viewMode === 'code') {
            if (codeChangeTimerRef.current) {
                clearTimeout(codeChangeTimerRef.current);
            }

            codeChangeTimerRef.current = setTimeout(() => {
                handleUpdate();
            }, 2000);
        }

        return () => {
            if (codeChangeTimerRef.current) {
                clearTimeout(codeChangeTimerRef.current);
            }
        };
    }, [generatedCode, viewMode]);

    // Clear messages when switching apps
    useEffect(() => {
        if (currentAppId) {
            setMessages([]);
            setViewMode('preview');
        }
    }, [currentAppId]);

    const handleCreateNewApp = () => {
        if (apps.length >= 5) {
            alert('Maximum 5 apps allowed. Please delete an app to create a new one.');
            return;
        }

        const newApp: VibeApp = {
            id: Date.now().toString(),
            name: `App ${apps.length + 1}`,
            code: '',
            createdAt: Date.now()
        };

        setApps([...apps, newApp]);
        setCurrentAppId(newApp.id);
        setMessages([]);
        setViewMode('preview');
    };

    const handleDeleteApp = (appId: string) => {
        if (!confirm('Are you sure you want to delete this app?')) return;

        const newApps = apps.filter(app => app.id !== appId);
        setApps(newApps);

        // If we deleted the current app, switch to another one or null
        if (currentAppId === appId) {
            const nextAppId = newApps.length > 0 ? newApps[0].id : null;
            setCurrentAppId(nextAppId);
            setMessages([]); // Clear messages when switching apps
            setViewMode('preview');
        }
    };

    const handleRenameApp = (appId: string) => {
        const app = apps.find(a => a.id === appId);
        if (!app) return;

        const newName = window.prompt('Enter new name:', app.name);
        if (!newName) return;

        setApps(apps.map(a => a.id === appId ? { ...a, name: newName } : a));
    };

    const handleExportApp = (appId: string) => {
        const app = apps.find(a => a.id === appId);
        if (!app) return;

        const blob = new Blob([app.code], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${app.name}.tsx`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const handleSend = async () => {
        if (!prompt.trim()) return;

        const userMsg = prompt;
        setPrompt(''); // Clear prompt immediately

        let targetAppId = currentAppId;

        // If no app is selected, create one automatically
        if (!targetAppId) {
            if (apps.length >= 5) {
                alert('Maximum 5 apps allowed. Please delete an app to create a new one.');
                setPrompt(userMsg); // Restore prompt
                return;
            }

            const newApp: VibeApp = {
                id: Date.now().toString(),
                name: `App ${apps.length + 1}`,
                code: '',
                createdAt: Date.now()
            };
            targetAppId = newApp.id;

            setApps(prev => [...prev, newApp]);
            setCurrentAppId(targetAppId);
            setMessages([{ role: 'user', content: userMsg }]);
        } else {
            setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
            // Clear code for existing app to show loading state effectively
            setApps(prev => prev.map(app =>
                app.id === targetAppId ? { ...app, code: '' } : app
            ));
        }

        setIsThinking(true);
        setViewMode('code');

        try {
            const res = await fetch('http://localhost:5000/vibe/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt: userMsg }),
            });

            if (!res.body) throw new Error("No response body");

            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let accumulatedCode = "";

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                accumulatedCode += chunk;

                // Update target app with streaming code
                setApps(prevApps => prevApps.map(app =>
                    app.id === targetAppId ? { ...app, code: accumulatedCode } : app
                ));
            }

            setTimeout(() => {
                setComponentKey(prev => prev + 1);
                setViewMode('preview');
                setMessages(prev => [...prev, { role: 'assistant', content: "I've built that for you. Check the preview!" }]);
            }, 1500);

        } catch (e) {
            console.error(e);
            setMessages(prev => [...prev, { role: 'assistant', content: "Error connecting to Vibe Backend." }]);
        } finally {
            setIsThinking(false);
        }
    };

    const handleReset = () => {
        setMessages([]);
        if (currentAppId) {
            setApps(apps.map(app =>
                app.id === currentAppId ? { ...app, code: '' } : app
            ));
        }
        setViewMode('preview');
    };

    const handleSave = async () => {
        if (!currentApp) return;

        setIsSaving(true);
        try {
            await fetch('http://localhost:5000/vibe/save', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: currentApp.name }),
            });
            alert("App saved to Portal!");
        } catch (e) {
            alert("Failed to save app.");
        } finally {
            setIsSaving(false);
        }
    };

    const handleUpdate = async () => {
        if (!generatedCode || !currentAppId) return;
        try {
            await fetch('http://localhost:5000/vibe/update', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code: generatedCode }),
            });
            setComponentKey(prev => prev + 1);
            setViewMode('preview');
        } catch (e) {
            alert("Failed to update app.");
        }
    };

    const handleCodeChange = (newCode: string) => {
        if (!currentAppId) return;
        setApps(apps.map(app =>
            app.id === currentAppId ? { ...app, code: newCode } : app
        ));
    };

    return (
        <div className="flex h-full">
            {/* Sidebar - App List */}
            <div className="w-64 bg-zinc-900/50 border-r border-white/5 p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-semibold text-zinc-400">Your Apps ({apps.length}/5)</h3>
                    <button
                        onClick={handleCreateNewApp}
                        disabled={apps.length >= 5}
                        className="p-1.5 bg-purple-600/20 hover:bg-purple-600/30 rounded-lg text-purple-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                        title="Create New App"
                    >
                        <Plus className="w-4 h-4" />
                    </button>
                </div>

                <div className="flex-1 overflow-auto space-y-2">
                    {apps.length === 0 ? (
                        <div className="text-center text-zinc-500 text-sm mt-8">
                            <FileCode className="w-12 h-12 mx-auto mb-2 opacity-30" />
                            <p>No apps yet</p>
                            <p className="text-xs mt-1">Click + to create one</p>
                        </div>
                    ) : (
                        apps.map(app => (
                            <div
                                key={app.id}
                                className={`p-3 rounded-xl border transition-all cursor-pointer ${currentAppId === app.id
                                    ? 'bg-purple-600/20 border-purple-500/30'
                                    : 'bg-zinc-800/30 border-white/5 hover:bg-zinc-800/50'
                                    }`}
                                onClick={() => setCurrentAppId(app.id)}
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <span
                                        className="text-sm font-medium text-white truncate flex-1"
                                        onDoubleClick={() => handleRenameApp(app.id)}
                                        title="Double-click to rename"
                                    >
                                        {app.name}
                                    </span>
                                    <div className="flex gap-1">
                                        <button
                                            onClick={(e) => { e.stopPropagation(); handleExportApp(app.id); }}
                                            className="p-1 hover:bg-white/10 rounded text-zinc-400 hover:text-white"
                                            title="Export"
                                        >
                                            <Download className="w-3 h-3" />
                                        </button>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); handleDeleteApp(app.id); }}
                                            className="p-1 hover:bg-red-500/20 rounded text-zinc-400 hover:text-red-400"
                                            title="Delete"
                                        >
                                            <Trash2 className="w-3 h-3" />
                                        </button>
                                    </div>
                                </div>
                                <div className="text-xs text-zinc-500">
                                    {app.code ? `${app.code.length} chars` : 'Empty'}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col p-6 gap-6">
                <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-0">
                    {/* Chat Column */}
                    <div className="flex flex-col bg-zinc-900/50 border border-white/5 rounded-2xl backdrop-blur-sm overflow-hidden">
                        <div className="p-4 border-b border-white/5 flex items-center justify-between bg-zinc-900/80">
                            <div className="flex items-center gap-2">
                                <Sparkles className="w-4 h-4 text-purple-400" />
                                <span className="text-sm font-medium text-zinc-300">
                                    {currentApp ? currentApp.name : 'Vibe Designer'}
                                </span>
                            </div>
                            <button
                                onClick={handleReset}
                                className="p-1.5 hover:bg-white/5 rounded-lg text-zinc-400 hover:text-white transition-colors"
                                title="Reset Chat"
                            >
                                <RefreshCw className="w-3 h-3" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-auto p-4 space-y-4">
                            {!currentApp ? (
                                <div className="h-full flex flex-col items-center justify-center text-center text-zinc-500 opacity-60">
                                    <Cpu className="w-12 h-12 mb-4" />
                                    <p>Start a new project</p>
                                    <p className="text-xs mt-2">Type below or click + to create an app</p>
                                </div>
                            ) : messages.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-center text-zinc-500 opacity-60">
                                    <Cpu className="w-12 h-12 mb-4" />
                                    <p>Describe what you want to build</p>
                                    <p className="text-xs mt-2">"Create a todo list with dark theme"</p>
                                </div>
                            ) : (
                                messages.map((msg, i) => (
                                    <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                        <div className={`max-w-[80%] rounded-xl p-3 text-sm ${msg.role === 'user'
                                            ? 'bg-purple-600/20 text-purple-100 border border-purple-500/20'
                                            : 'bg-zinc-800/50 text-zinc-300 border border-white/5'
                                            }`}>
                                            {msg.content}
                                        </div>
                                    </div>
                                ))
                            )}
                            {isThinking && (
                                <div className="flex justify-start">
                                    <div className="bg-zinc-800/50 rounded-xl p-3 flex items-center gap-2">
                                        <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" />
                                        <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                                        <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="p-4 border-t border-white/5 bg-zinc-900/80">
                            <div className="relative">
                                <input
                                    className="w-full bg-zinc-950/50 border border-white/10 rounded-xl pl-4 pr-12 py-3 text-sm text-white focus:outline-none focus:border-purple-500/50 transition-colors disabled:opacity-50"
                                    placeholder={currentApp ? "What should we build?" : "Describe an app to create..."}
                                    value={prompt}
                                    onChange={e => setPrompt(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && handleSend()}
                                    disabled={isThinking}
                                />
                                <button
                                    onClick={handleSend}
                                    disabled={!prompt || isThinking}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors disabled:opacity-50"
                                >
                                    <ArrowRight className="w-4 h-4 text-white" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Preview/Code Column */}
                    <div className="flex flex-col bg-zinc-900/50 border border-white/5 rounded-2xl backdrop-blur-sm overflow-hidden">
                        <div className="p-4 border-b border-white/5 flex items-center gap-2 bg-zinc-900/80 justify-between">
                            <div className="flex items-center gap-2">
                                <Code className="w-4 h-4 text-blue-400" />
                                <span className="text-sm font-medium text-zinc-300">App Preview</span>
                            </div>
                            <div className="flex gap-2">
                                {generatedCode && (
                                    <>
                                        <button
                                            onClick={handleUpdate}
                                            className="flex items-center gap-1.5 px-3 py-1 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 text-xs rounded-md transition-colors mr-2"
                                            title="Run Code"
                                        >
                                            <Play className="w-3 h-3" />
                                            Run
                                        </button>
                                        <button
                                            onClick={handleSave}
                                            disabled={isSaving}
                                            className="flex items-center gap-1.5 px-3 py-1 bg-green-500/10 hover:bg-green-500/20 text-green-400 text-xs rounded-md transition-colors mr-2 disabled:opacity-50"
                                        >
                                            <Save className="w-3 h-3" />
                                            Save
                                        </button>
                                    </>
                                )}
                                <button
                                    onClick={() => setViewMode('preview')}
                                    className={`px-2 py-1 text-xs rounded-md transition-colors ${viewMode === 'preview' ? 'bg-white/10 text-white' : 'text-zinc-500 hover:text-white'}`}
                                >
                                    Preview
                                </button>
                                <button
                                    onClick={() => setViewMode('code')}
                                    className={`px-2 py-1 text-xs rounded-md transition-colors ${viewMode === 'code' ? 'bg-white/10 text-white' : 'text-zinc-500 hover:text-white'}`}
                                >
                                    Code
                                </button>
                            </div>
                        </div>
                        <div className="flex-1 overflow-auto bg-zinc-950 relative">
                            {viewMode === 'preview' ? (
                                <div className="h-full w-full p-4">
                                    {generatedCode ? (
                                        <AppErrorBoundary key={componentKey}>
                                            <CurrentApp />
                                        </AppErrorBoundary>
                                    ) : (
                                        <div className="h-full flex flex-col items-center justify-center text-zinc-500 opacity-60">
                                            <Terminal className="w-12 h-12 mb-4" />
                                            <p className="text-sm">No app generated yet</p>
                                            <p className="text-xs mt-2">Describe what you want to build</p>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <textarea
                                    value={generatedCode || ''}
                                    onChange={(e) => handleCodeChange(e.target.value)}
                                    className="w-full h-full bg-zinc-950 p-4 font-mono text-xs text-zinc-400 resize-none focus:outline-none"
                                    spellCheck={false}
                                    placeholder="// Code will appear here..."
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, error: Error | null }> {
    constructor(props: { children: React.ReactNode }) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error: Error) {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        console.error("Vibe App Error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="flex flex-col items-center justify-center h-full text-red-400 p-4 text-center">
                    <p className="font-bold mb-2">Preview Crashed</p>
                    <p className="text-xs font-mono bg-red-900/20 p-2 rounded max-w-full overflow-auto">
                        {this.state.error?.message}
                    </p>
                    <button
                        onClick={() => this.setState({ hasError: false })}
                        className="mt-4 px-3 py-1 bg-red-500/10 hover:bg-red-500/20 rounded text-xs transition-colors"
                    >
                        Try Again
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}
