import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function AlertOverlay() {
    const navigate = useNavigate();
    const [physicalRisk, setPhysicalRisk] = useState(false);
    const [showOverlay, setShowOverlay] = useState(true);

    // Sample data for the trend chart
    const trendData = [
        { time: '7 PM', score: 25 },
        { time: '', score: 28 },
        { time: '', score: 35 },
        { time: '', score: 42 },
        { time: '', score: 55 },
        { time: '', score: 68 },
        { time: 'NOW', score: 82 }
    ];

    const scripts = [
        "I can hear that you are frustrated, and I want to understand why.",
        "Let's take a moment to reset so we can figure this out together.",
        "My goal is to help you solve this, but I need you to lower your voice."
    ];

    if (!showOverlay) {
        return (
            <div className="relative h-screen overflow-hidden flex font-sans bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white">

                {/* Sidebar */}
                <aside className="hidden lg:flex w-72 flex-col justify-between border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4">
                    <div className="flex flex-col gap-8">
                        <div className="px-2">
                            <h1 className="text-lg font-bold">Harmony Monitor</h1>
                            <p className="text-sm text-slate-500">
                                Conflict Resolution System
                            </p>
                        </div>

                        <nav className="flex flex-col gap-2">
                            {[
                                ["dashboard", "Dashboard", true],
                                ["warning", "Incidents"],
                                ["group", "Team"],
                                ["settings", "Settings"],
                            ].map(([icon, label, active]) => (
                                <div
                                    key={label}
                                    className={`flex items-center gap-3 px-3 py-3 rounded-lg cursor-pointer transition-colors ${active
                                            ? "bg-slate-100 dark:bg-slate-800"
                                            : "hover:bg-slate-50 dark:hover:bg-slate-900"
                                        }`}
                                >
                                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                        {icon === 'dashboard' && <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" />}
                                        {icon === 'warning' && <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />}
                                        {icon === 'group' && <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />}
                                        {icon === 'settings' && <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94L14.4 2.81c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" />}
                                    </svg>
                                    <p className="text-sm font-medium">{label}</p>
                                </div>
                            ))}
                        </nav>
                    </div>

                    <div
                        onClick={() => {
                            localStorage.removeItem('token');
                            navigate('/login');
                        }}
                        className="flex items-center gap-3 cursor-pointer px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-900 rounded-lg transition-colors"
                    >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z" />
                        </svg>
                        <p className="text-sm font-medium">Logout</p>
                    </div>
                </aside>

                {/* Main Content */}
                <main className="flex-1 p-8 opacity-50">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-2xl font-bold">Live Surveillance Feed #04</h2>
                        <div className="flex items-center gap-2 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 px-3 py-1 rounded-full text-sm font-semibold">
                            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                            Live
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-6">
                        <div className="col-span-2 h-96 bg-slate-200 dark:bg-slate-800 rounded-xl overflow-hidden">
                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                                <svg className="w-24 h-24" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z" />
                                </svg>
                            </div>
                        </div>
                        <div className="bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800" />
                    </div>
                </main>
            </div>
        );
    }

    return (
        <div className="relative h-screen overflow-hidden flex font-sans bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white">

            {/* Sidebar - Same as above, omitted for brevity */}
            <aside className="hidden lg:flex w-72 flex-col justify-between border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 opacity-30 blur-sm">
                <div className="flex flex-col gap-8">
                    <div className="px-2">
                        <h1 className="text-lg font-bold">Harmony Monitor</h1>
                        <p className="text-sm text-slate-500">Conflict Resolution System</p>
                    </div>
                </div>
            </aside>

            {/* Main Content - Blurred */}
            <main className="flex-1 p-8 opacity-30 blur-sm">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold">Live Surveillance Feed #04</h2>
                </div>
            </main>

            {/* Alert Overlay */}
            <div className="absolute inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-lg bg-slate-900/20">

                <div className="w-full max-w-5xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in duration-300">

                    {/* Header */}
                    <div className="flex justify-between items-start p-6 bg-red-50 dark:bg-red-950/30 border-b border-red-100 dark:border-red-900/50">
                        <div className="flex gap-4">
                            <div className="w-12 h-12 rounded-full bg-red-500 flex items-center justify-center text-white shadow-lg">
                                <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />
                                </svg>
                            </div>

                            <div>
                                <h2 className="text-xl md:text-2xl font-bold flex items-center gap-3 flex-wrap">
                                    High Conflict Probability Detected
                                    <span className="text-red-600 dark:text-red-400 font-mono bg-white dark:bg-slate-800 border border-red-200 dark:border-red-800 px-3 py-1 rounded-lg text-lg shadow-sm">
                                        82%
                                    </span>
                                </h2>
                                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                                    Critical threshold exceeded in Zone 4 (Conference Room B)
                                </p>
                            </div>
                        </div>

                        <button
                            onClick={() => setShowOverlay(false)}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                        >
                            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                            </svg>
                        </button>
                    </div>

                    {/* Body */}
                    <div className="p-6 md:p-8 flex flex-col lg:flex-row gap-8">

                        {/* Left Section - Script & Chart */}
                        <section className="flex-1 space-y-6">

                            {/* Strategy Header */}
                            <div>
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 mb-2">
                                    <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                                    </svg>
                                    <span className="text-xs font-bold uppercase text-blue-600 dark:text-blue-400">
                                        Recommended Strategy
                                    </span>
                                </div>
                                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                                    Empathic Mirroring & De-escalation
                                </h3>
                            </div>

                            {/* Script Box */}
                            <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
                                <div className="flex items-center gap-2 mb-4">
                                    <svg className="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />
                                    </svg>
                                    <span className="text-sm font-bold uppercase text-slate-700 dark:text-slate-300">
                                        Read Aloud Script
                                    </span>
                                </div>

                                <div className="space-y-4">
                                    {scripts.map((text, idx) => (
                                        <div key={idx} className="flex gap-3 items-start">
                                            <div className="w-6 h-6 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                                                <svg className="w-4 h-4 text-red-600 dark:text-red-400" fill="currentColor" viewBox="0 0 24 24">
                                                    <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />
                                                </svg>
                                            </div>
                                            <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                                                "{text}"
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Physical Risk Toggle */}
                            <div className="flex items-center justify-between p-4 bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800 rounded-xl">
                                <div className="flex items-center gap-3">
                                    <svg className="w-5 h-5 text-orange-600" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />
                                    </svg>
                                    <span className="text-sm font-medium text-orange-900 dark:text-orange-200">
                                        Is physical safety currently at risk?
                                    </span>
                                </div>
                                <button
                                    onClick={() => setPhysicalRisk(!physicalRisk)}
                                    className={`relative w-14 h-7 rounded-full transition-colors ${physicalRisk ? 'bg-orange-500' : 'bg-slate-300 dark:bg-slate-600'
                                        }`}
                                >
                                    <div className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform shadow-md ${physicalRisk ? 'translate-x-7' : ''
                                        }`} />
                                </button>
                            </div>

                            {/* Footer Info */}
                            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2">
                                <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                                    System Active & Recording
                                </div>
                                <span>Session ID: #8292-XM</span>
                            </div>
                        </section>

                        {/* Right Section - Chart & Actions */}
                        <aside className="w-full lg:w-80 space-y-6">

                            {/* Live Score Trend */}
                            <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl p-5">
                                <div className="flex items-center justify-between mb-4">
                                    <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                                        Live Score Trend
                                    </h4>
                                    <span className="text-xs font-bold text-red-600 dark:text-red-400 flex items-center gap-1">
                                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                                            <path d="M7 10l5 5 5-5z" />
                                        </svg>
                                        +82%
                                    </span>
                                </div>

                                {/* Chart */}
                                <div className="relative h-40">
                                    <svg className="w-full h-full" preserveAspectRatio="none">
                                        <defs>
                                            <linearGradient id="trend-gradient" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="#ef4444" stopOpacity="0.2" />
                                                <stop offset="100%" stopColor="#ef4444" stopOpacity="0.02" />
                                            </linearGradient>
                                        </defs>

                                        {/* Area fill */}
                                        <path
                                            d={`M 0 160 ${trendData.map((d, i) =>
                                                `L ${(i / (trendData.length - 1)) * 100}% ${160 - (d.score * 1.8)}`
                                            ).join(' ')} L 100% 160 Z`}
                                            fill="url(#trend-gradient)"
                                        />

                                        {/* Line */}
                                        <path
                                            d={`M 0 ${160 - (trendData[0].score * 1.8)} ${trendData.map((d, i) =>
                                                `L ${(i / (trendData.length - 1)) * 100}% ${160 - (d.score * 1.8)}`
                                            ).join(' ')}`}
                                            fill="none"
                                            stroke="#ef4444"
                                            strokeWidth="2.5"
                                        />

                                        {/* Points */}
                                        {trendData.map((d, i) => (
                                            <circle
                                                key={i}
                                                cx={`${(i / (trendData.length - 1)) * 100}%`}
                                                cy={160 - (d.score * 1.8)}
                                                r="4"
                                                fill="#ef4444"
                                                className={i === trendData.length - 1 ? 'animate-pulse' : ''}
                                            />
                                        ))}
                                    </svg>

                                    {/* X-axis labels */}
                                    <div className="flex justify-between text-xs text-slate-400 mt-2">
                                        <span>7 PM</span>
                                        <span className="font-bold text-red-600">NOW</span>
                                    </div>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="space-y-3">
                                <button className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-3.5 rounded-xl transition-colors shadow-lg shadow-red-500/30 flex items-center justify-center gap-2">
                                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56-.35-.12-.74-.03-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z" />
                                    </svg>
                                    Contact Authorities
                                </button>

                                <button className="w-full border-2 border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold py-3.5 rounded-xl transition-colors">
                                    Log Incident
                                </button>

                                <button className="w-full text-sm text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 underline transition-colors py-2">
                                    Mark as false alarm
                                </button>
                            </div>
                        </aside>
                    </div>
                </div>
            </div>
        </div>
    );
}