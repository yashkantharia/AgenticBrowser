import React, { useState, useRef, useEffect } from 'react';
import { Play, Globe, Terminal, Loader2, Sparkles, ArrowRight } from 'lucide-react';

export function Surfer() {
    const [url, setUrl] = useState('');
    const [isRunning, setIsRunning] = useState(false);
    const [logs, setLogs] = useState<string[]>([]);
    const [isLanding, setIsLanding] = useState(true);
    const [isVisible, setIsVisible] = useState(false);
    const [hasImage, setHasImage] = useState(false);
    const [result, setResult] = useState<string | null>(null);
    const logsEndRef = useRef<HTMLDivElement>(null);

    // Animation on mount
    useEffect(() => {
        setIsVisible(true);
    }, []);

    // State polling
    useEffect(() => {
        let interval: any;
        if (isRunning) {
            interval = setInterval(async () => {
                try {
                    const res = await fetch('http://localhost:5000/surfer/state');
                    const data = await res.json();
                    setLogs(data.logs || []);
                    if (data.result) setResult(data.result);

                    if (data.image) {
                        const imgElement = document.getElementById('browser-view') as HTMLImageElement;
                        if (imgElement) {
                            imgElement.src = data.image;
                            setHasImage(true);
                        }
                    }

                    if (data.is_active === false && logs.length > 0) {
                        setIsRunning(false);
                    }
                } catch (e) {
                    console.error("Polling error", e);
                }
            }, 500);
        }
        return () => clearInterval(interval);
    }, [isRunning, logs.length]);

    // Auto-scroll logs
    useEffect(() => {
        logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [logs]);

    const handleRun = async () => {
        if (!url) return;
        setIsLanding(false);
        setIsRunning(true);
        setLogs([]); // Clear logs on new run
        setResult(null);
        setHasImage(false);

        try {
            await fetch('http://localhost:5000/surfer', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ task: url }),
            });
        } catch (error) {
            setLogs(prev => [...prev, `> Error starting task: ${error}`]);
            setIsRunning(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !isRunning && url) {
            handleRun();
        }
    };

    if (isLanding) {
        return (
            <div className={`flex flex-col items-center justify-center h-full w-full text-center p-8 transition-all duration-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
                <div className="mb-8 relative group">
                    <div className="absolute inset-0 bg-purple-500/20 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
                    <div className="w-24 h-24 bg-gradient-to-br from-purple-500 to-blue-600 rounded-3xl flex items-center justify-center shadow-2xl shadow-purple-500/20 relative z-10 transition-transform duration-500 group-hover:scale-110">
                        <Globe className="w-12 h-12 text-white" />
                    </div>
                </div>

                <h1 className="text-4xl md:text-5xl font-light mb-4">
                    Where do you want to <span className="font-semibold text-white bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-blue-400">surf</span>?
                </h1>
                <p className="text-zinc-400 mb-12 max-w-lg text-lg">
                    Vibe Browser uses AI to navigate the web for you. Just describe your mission.
                </p>

                <div className="relative w-full max-w-2xl group">
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-500/30 to-blue-500/30 rounded-2xl blur-lg opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />
                    <div className="relative flex items-center bg-zinc-900/80 backdrop-blur-xl border border-white/10 rounded-2xl p-2 shadow-2xl transition-all border-white/10 group-focus-within:border-white/20">
                        <div className="pl-4">
                            <Sparkles className="w-6 h-6 text-purple-400" />
                        </div>
                        <input
                            type="text"
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Ex: Find the cheapest flights to Tokyo in May..."
                            className="flex-1 bg-transparent border-none text-lg text-white placeholder:text-zinc-600 focus:ring-0 px-4 py-3 outline-none"
                            autoFocus
                        />
                        <button
                            onClick={handleRun}
                            disabled={!url}
                            className="bg-white text-black p-3 rounded-xl hover:bg-zinc-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <ArrowRight className="w-6 h-6" />
                        </button>
                    </div>
                </div>

                <div className="mt-12 flex gap-4 text-sm text-zinc-500">
                    <button className="px-3 py-1 bg-white/5 rounded-full hover:bg-white/10 cursor-pointer transition-colors" onClick={() => setUrl("Find the latest AI news on TechCrunch")}>Find AI news</button>
                    <button className="px-3 py-1 bg-white/5 rounded-full hover:bg-white/10 cursor-pointer transition-colors" onClick={() => setUrl("Check stock price of NVDA")}>Check NVDA stock</button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 lg:h-full p-8">
            {/* Search Bar Area */}
            <div className="bg-zinc-900/50 border border-white/5 rounded-2xl p-4 backdrop-blur-sm flex items-center gap-4 shrink-0">
                <button onClick={() => setIsLanding(true)} className="p-2 hover:bg-white/5 rounded-lg text-zinc-400 hover:text-white transition-colors">
                    <Globe className="w-5 h-5" />
                </button>
                <div className="flex-1 relative">
                    <input
                        type="text"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        disabled={isRunning}
                        className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-purple-500/50 transition-colors disabled:opacity-50"
                    />
                </div>
                <button
                    className={`px-4 py-2 rounded-xl font-medium flex items-center gap-2 text-sm transition-all ${isRunning
                        ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                        : 'bg-white text-black hover:bg-zinc-200'
                        }`}
                    disabled={isRunning}
                    onClick={handleRun}
                >
                    {isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
                    {isRunning ? 'Running...' : 'Run New'}
                </button>
            </div>

            {/* Browser View / Logs */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-0">
                {/* Main Viewport (Placeholder for BrowserView) */}
                <div className="lg:col-span-2 bg-zinc-950 border border-white/10 rounded-2xl overflow-hidden relative group min-h-[400px] lg:min-h-0 flex flex-col">
                    <div className="flex-1 relative bg-zinc-900/30 flex items-center justify-center">
                        {result && (
                            <div className="absolute top-4 left-4 right-4 z-20 animate-in fade-in slide-in-from-top-4 duration-500">
                                <div className="bg-zinc-900/90 border border-green-500/30 rounded-xl p-4 shadow-2xl backdrop-blur-xl">
                                    <div className="flex items-start gap-3">
                                        <div className="p-2 bg-green-500/10 rounded-lg shrink-0">
                                            <Sparkles className="w-5 h-5 text-green-400" />
                                        </div>
                                        <div>
                                            <h3 className="text-sm font-medium text-green-400 mb-1">Mission Accomplished</h3>
                                            <p className="text-zinc-200 leading-relaxed text-sm">{result}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                        <img
                            id="browser-view"
                            className="w-full h-full object-contain"
                            alt="Agent View"
                            style={{ display: hasImage ? 'block' : 'none' }}
                        />
                        {(!isRunning && logs.length === 0 && !hasImage) && (
                            <div className="text-center text-zinc-600">
                                <Globe className="w-12 h-12 mx-auto mb-4 opacity-20" />
                                <p>Browser Viewport</p>
                                <p className="text-xs opacity-50 mt-2">{url}</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Console / Logs */}
                <div className="bg-zinc-900/50 border border-white/5 rounded-2xl flex flex-col overflow-hidden backdrop-blur-sm min-h-[300px] lg:min-h-0">
                    <div className="p-4 border-b border-white/5 flex items-center gap-2 bg-zinc-900/50 shrink-0">
                        <Terminal className="w-4 h-4 text-purple-400" />
                        <span className="text-xs font-mono text-zinc-400">AGENT LOGS</span>
                    </div>
                    <div className="flex-1 p-4 font-mono text-xs text-zinc-300 overflow-auto scrollbar-thin scrollbar-thumb-zinc-800">
                        {logs.map((log, i) => (
                            <div key={i} className="mb-2 whitespace-pre-wrap border-l-2 border-white/5 pl-2 hover:border-purple-500/50 transition-colors">{log}</div>
                        ))}
                        <div ref={logsEndRef} />
                        {logs.length === 0 && <span className="text-zinc-700 italic">Ready to surf...</span>}
                    </div>
                </div>
            </div>
        </div>
    );
}
