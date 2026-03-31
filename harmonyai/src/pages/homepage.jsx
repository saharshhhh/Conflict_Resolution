import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const workletCode = `
class PCMProcessor extends AudioWorkletProcessor {
  process(inputs, outputs, parameters) {
    const input = inputs[0];
    if (input && input.length > 0) {
      const outputChannel = input[0];
      
      // If multiple channels, mix them down to mono
      if (input.length > 1) {
        for (let i = 0; i < outputChannel.length; i++) {
          let sum = 0;
          for (let ch = 0; ch < input.length; ch++) {
            sum += input[ch][i];
          }
          outputChannel[i] = sum / input.length;
        }
      }
      
      this.port.postMessage(outputChannel);
    }
    return true; 
  }
}
registerProcessor('pcm-processor', PCMProcessor);
`;

const useAudioStream = (url) => {
    const [isConnected, setIsConnected] = useState(false);
    const [lastMessage, setLastMessage] = useState(null);
    const wsRef = useRef(null);
    const audioContextRef = useRef(null);
    const workletNodeRef = useRef(null);
    const sourceRef = useRef(null);

    const startStream = async () => {
        try {
            // A. Init WebSocket
            wsRef.current = new WebSocket(url);

            wsRef.current.onopen = async () => {
                setIsConnected(true);
                console.log("✅ WebSocket Connected");

                // Send token for authentication
                const token = localStorage.getItem('token');
                wsRef.current.send(token);

                // B. Init Audio Context (16kHz for Whisper)
                audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)({
                    sampleRate: 16000,
                });

                // FORCE RESUME just in case
                if (audioContextRef.current.state === 'suspended') {
                    await audioContextRef.current.resume();
                    console.log("🔊 AudioContext resumed");
                }

                // C. Load the Worklet (from Blob)
                const blob = new Blob([workletCode], { type: "application/javascript" });
                const workletUrl = URL.createObjectURL(blob);

                await audioContextRef.current.audioWorklet.addModule(workletUrl);

                // D. Create the Source & Worklet Node
                const stream = await navigator.mediaDevices.getUserMedia({
                    audio: true
                });

                const track = stream.getAudioTracks()[0];
                console.log(`🎤 Using Microphone: ${track.label}`);
                console.log(`🎤 Mic Status: ${track.readyState}, Enabled: ${track.enabled}`);
                console.log(`🎚️ AudioContext SampleRate: ${audioContextRef.current.sampleRate}`);

                sourceRef.current = audioContextRef.current.createMediaStreamSource(stream);

                workletNodeRef.current = new AudioWorkletNode(audioContextRef.current, 'pcm-processor');

                // Connect: Source -> Worklet -> Destination
                sourceRef.current.connect(workletNodeRef.current);
                workletNodeRef.current.connect(audioContextRef.current.destination);

                // E. Handle data from the AudioWorklet
                workletNodeRef.current.port.onmessage = (event) => {
                    if (wsRef.current?.readyState === WebSocket.OPEN) {
                        // event.data is the Float32Array
                        const float32Data = event.data;

                        // Debug: Check if data is silent
                        // Sample every ~50th chunk to avoid spamming console
                        if (Math.random() < 0.02) {
                            let sum = 0;
                            // Check first 50 samples
                            for (let i = 0; i < 50 && i < float32Data.length; i++) sum += Math.abs(float32Data[i]);
                            console.log(`🎤 Client Mic Level (first 50 sum): ${sum.toFixed(4)}`);
                        }

                        wsRef.current.send(float32Data.buffer);
                    }
                };

                // F. Connections already made above (Source -> Gain -> Worklet -> Dest)
            };

            wsRef.current.onmessage = (event) => {
                const data = JSON.parse(event.data);
                console.log("📥 Received:", data);
                setLastMessage(data);
            };

            wsRef.current.onclose = () => {
                setIsConnected(false);
                cleanupAudio();
            };

        } catch (err) {
            console.error("❌ Audio Error:", err);
        }
    };

    const cleanupAudio = () => {
        if (workletNodeRef.current) {
            workletNodeRef.current.disconnect();
            workletNodeRef.current = null;
        }
        if (sourceRef.current) {
            sourceRef.current.disconnect();
            sourceRef.current = null;
        }
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close();
        }
    };

    const stopStream = () => {
        if (wsRef.current) wsRef.current.close();
        cleanupAudio();
        setIsConnected(false);
    };

    // DEBUG: Send a synthetic beep
    const sendTestTone = () => {
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
        console.log("🔔 Sending Test Tone...");

        // Generate 1 second of 440Hz sine wave
        const sampleRate = 16000;
        const duration = 1.0;
        const bufferSize = sampleRate * duration;
        const buffer = new Float32Array(bufferSize);

        for (let i = 0; i < bufferSize; i++) {
            // Sine wave at 440Hz
            buffer[i] = Math.sin(2 * Math.PI * 440 * i / sampleRate) * 0.5;
        }

        wsRef.current.send(buffer.buffer);
    };

    // Cleanup on unmount
    useEffect(() => {
        return () => stopStream();
    }, []);

    return { isConnected, startStream, stopStream, lastMessage, sendTestTone };
};

export default function HarmonyDashboard() {
    const [recordingMode, setRecordingMode] = useState(null); // 'audio' or 'video'
    const [privacyMode, setPrivacyMode] = useState(false);
    const [sessionTime, setSessionTime] = useState(0);
    const [tensionLevel, setTensionLevel] = useState(0);
    const [sentimentData, setSentimentData] = useState([65, 58, 72, 68, 75, 70, 68, 72, 76, 74]);
    const [aiMessages, setAiMessages] = useState([]);
    const [userData, setUserData] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const token = localStorage.getItem('token');
                const response = await axios.get('http://localhost:8000/api/users/me', {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setUserData(response.data);
            } catch (err) {
                console.error("Error fetching user:", err);
                localStorage.removeItem('token');
                navigate('/login');
            }
        };
        fetchUser();
    }, []);

    // Video refs
    const videoRef = useRef(null);
    const videoRecorderRef = useRef(null);
    const videoStreamRef = useRef(null);
    const videoChunksRef = useRef([]);
    const lastAutoSosRef = useRef(0);

    // Audio WebSocket hook
    const { isConnected, startStream, stopStream, lastMessage, sendTestTone } = useAudioStream('ws://localhost:8000/ws/stream');

    // Handle WebSocket messages from backend
    // Handle WebSocket messages & Auto-SOS Logic
    useEffect(() => {
        if (lastMessage) {
            console.log("🔄 Processing message:", lastMessage);

            // 1. Update Risk/Tension Meter
            if (lastMessage.risk_score !== undefined) {
                const currentScore = Math.round(lastMessage.risk_score);
                setTensionLevel(currentScore);

                // --- AUTOMATED SOS LOGIC ---
                // Trigger if Risk > 40 (0.4) AND Cooldown > 60 seconds
                if (currentScore > 30) {
                    const now = Date.now();
                    const COOLDOWN = 60000; // 60 Seconds

                    if (now - lastAutoSosRef.current > COOLDOWN) {
                        console.warn(`🔥 Risk ${currentScore}% exceeds threshold. Sending Auto-SOS.`);
                        lastAutoSosRef.current = now; // Reset cooldown
                        sendSOSAlert(true); // Call with isAuto = true
                    }
                }
            }

            // 2. Update sentiment chart
            if (lastMessage.sentiment_data !== undefined) {
                setSentimentData(prev => [...prev.slice(-9), lastMessage.sentiment_data]);
            }

            // 3. Handle Transcript & Interventions
            if (lastMessage.type === 'error') {
                 alert(lastMessage.message);
                 stopRecording();
            }

            if (lastMessage.intervention) {
                const intervention = lastMessage.intervention;
                setAiMessages(prev => [...prev, {
                    speaker: 'AI Mediator',
                    time: intervention.timestamp,
                    text: intervention.message,
                    sentiment: intervention.decision === 'INTERVENE' ? 'Alert' : 'Neutral',
                    color: intervention.decision === 'INTERVENE' ? 'red' : 'teal'
                }].slice(-10));
            }
        }
    }, [lastMessage]);

    // Session timer
    useEffect(() => {
        if (recordingMode) {
            const interval = setInterval(() => {
                setSessionTime(prev => prev + 1);
            }, 1000);
            return () => clearInterval(interval);
        }
    }, [recordingMode]);

    // Ensure video plays when switching to video mode
    useEffect(() => {
        if (recordingMode === 'video' && videoRef.current && videoStreamRef.current) {
            console.log("📺 Attaching video stream to element");
            videoRef.current.srcObject = videoStreamRef.current;
            videoRef.current.play().catch(e => console.error('Video play error:', e));
        }
    }, [recordingMode]);

    // Format time as HH:MM:SS
    const formatTime = (seconds) => {
        const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
        const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${h}:${m}:${s}`;
    };

    // Start Audio-Only Recording
    const startAudioRecording = async () => {
        try {
            await startStream();
            setRecordingMode('audio');
            console.log("🎤 Audio recording started");
        } catch (err) {
            console.error("Error starting audio:", err);
        }
    };

    // Start Video Recording (with audio)
    const startVideoRecording = async () => {
        try {
            // Start audio WebSocket stream first (same as audio-only)
            await startStream();

            // Start video recording for visual playback only
            const stream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: false // Audio handled by WebSocket
            });

            videoStreamRef.current = stream;
            setRecordingMode('video');
            console.log("📹 Video playback started (audio processing via WebSocket)");
        } catch (err) {
            console.error("Error starting video:", err);
            alert('Could not access camera. Please grant permissions.');
        }
    };

    // Stop Recording
    const stopRecording = () => {
        // Stop audio WebSocket
        stopStream();

        // Stop video if active
        if (videoRecorderRef.current && recordingMode === 'video') {
            videoRecorderRef.current.stop();

            if (videoStreamRef.current) {
                videoStreamRef.current.getTracks().forEach(track => track.stop());
            }

            // Send remaining video chunks
            if (videoChunksRef.current.length > 0) {
                sendVideoToBackend(new Blob(videoChunksRef.current, { type: 'video/webm' }));
            }
        }

        setRecordingMode(null);
        setSessionTime(0);
        console.log("⏹️ Recording stopped");
    };

    // Send video chunks to backend
    const sendVideoToBackend = async (blob) => {
        const formData = new FormData();
        const token = localStorage.getItem('token');
        formData.append('video', blob);
        formData.append('sessionId', '8291');
        formData.append('timestamp', Date.now().toString());

        try {
            console.log("📤 Sending video chunk:", blob.size, "bytes");
            const response = await fetch('http://localhost:8000/api/analyze-video', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            });

            if (response.ok) {
                const data = await response.json();
                console.log("📥 Video analysis response:", data);
                // You can handle video-specific updates here if needed
            }
        } catch (error) {
            console.error('❌ Error sending video:', error);
        }
    };

    // Send SOS alert
    // Modified SOS Alert function
    const sendSOSAlert = async (isAuto = false) => {
        // 1. Check if Geolocation is supported
        if (!navigator.geolocation) {
            console.error("Geolocation is not supported");
            return;
        }

        // 2. ONLY ask for confirmation if it is a MANUAL click
        if (!isAuto) {
            const confirmSOS = window.confirm("🚨 ARE YOU SURE? This will send your real location to authorities.");
            if (!confirmSOS) return;
        }

        console.log(isAuto ? "🤖 Automated SOS Triggered" : "🚨 Manual SOS Triggered");

        navigator.geolocation.getCurrentPosition(async (position) => {
            const { latitude, longitude } = position.coords;

            try {
                const token = localStorage.getItem('token');
                const response = await fetch('http://localhost:8000/api/sos-alert', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        sessionId: '8291',
                        latitude: latitude,
                        longitude: longitude,
                        timestamp: Date.now(),
                        urgency: 'CRITICAL',
                        service_needed: 'Emergency Intervention'
                    })
                });

                const result = await response.json();

                if (response.ok && result.sms_sent) {
                    // Only show alert popup for manual clicks to avoid freezing the UI during auto-mode
                    if (!isAuto) alert(`✅ SOS SENT!\n\nLocation: ${latitude}, ${longitude}\nSMS sent.`);

                    // Log to the AI chat interface for visual confirmation
                    setAiMessages(prev => [...prev, {
                        speaker: 'SYSTEM',
                        time: new Date().toLocaleTimeString(),
                        text: isAuto ? `🚨 HIGH RISK (${tensionLevel}%) DETECTED. AUTO-SOS SENT.` : `🚨 MANUAL SOS SENT.`,
                        sentiment: 'CRITICAL',
                        color: 'red'
                    }]);
                }

            } catch (error) {
                console.error('Error sending SOS:', error);
            }

        }, (error) => {
            console.error("Geolocation error:", error);
        }, {
            enableHighAccuracy: true,
            timeout: 5000,
            maximumAge: 0
        });
    };

    // Export report
    const exportReport = () => {
        const report = {
            sessionId: '8291',
            duration: formatTime(sessionTime),
            tensionLevel,
            messages: aiMessages,
            timestamp: new Date().toISOString()
        };

        const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `harmony-report-${Date.now()}.json`;
        a.click();
    };

    return (
        <div className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 text-slate-800 dark:text-slate-100 min-h-screen flex flex-col">

            {/* Background Blobs */}
            <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-200/40 dark:bg-blue-900/20 rounded-full blur-[120px]" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-teal-200/40 dark:bg-teal-900/20 rounded-full blur-[120px]" />
            </div>

            {/* Header */}
            <header className="backdrop-blur-md bg-white/70 dark:bg-slate-800/70 sticky top-0 z-50 border-b border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between px-4 md:px-6 py-3 max-w-7xl mx-auto">

                    <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center size-10 rounded-xl bg-gradient-to-br from-red-500 to-pink-600 text-white shadow-lg">
                            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                            </svg>
                        </div>
                        <div>
                            <h1 className="text-lg font-bold">Harmony Monitor</h1>
                            <div className="flex items-center gap-2">
                                <span className={`inline-flex size-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-slate-400'} animate-pulse`} />
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                    {userData ? `${userData.username} • ${userData.credits} Credits` : 'Loading...'}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="hidden md:flex items-center gap-6 px-4 py-2 rounded-full bg-white/50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600">
                        <div className="flex items-center gap-2 text-sm">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.5-13H11v6l5.2 3.2.8-1.3-4.5-2.7V7z" />
                            </svg>
                            <span className="font-mono">{formatTime(sessionTime)}</span>
                        </div>
                        <div className="w-px h-4 bg-slate-300 dark:bg-slate-600" />
                        <div className="flex items-center gap-2 text-sm">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
                            </svg>
                            <span>4 Participants</span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => {
                                localStorage.removeItem('token');
                                navigate('/login');
                            }}
                            className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 font-medium transition-colors"
                        >
                            Logout
                        </button>
                        <button
                            onClick={sendSOSAlert}
                            className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white font-medium transition-colors shadow-lg"
                        >
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />
                            </svg>
                            SOS
                        </button>
                        <button className="size-10 flex items-center justify-center rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2zm-2 1H8v-6c0-2.48 1.51-4.5 4-4.5s4 2.02 4 4.5v6z" />
                            </svg>
                        </button>
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-purple-600" />
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 p-4 md:p-6 max-w-7xl mx-auto w-full">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">

                    {/* Left Column - Video/Audio Feed */}
                    <div className="lg:col-span-1 space-y-4">
                        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl p-4 border border-slate-200 dark:border-slate-700 shadow-xl">
                            <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                    <div className={`w-2 h-2 rounded-full ${recordingMode ? 'bg-red-500 animate-pulse' : 'bg-slate-400'}`} />
                                    <h3 className="font-bold text-sm">Sentinel Feed</h3>
                                    {recordingMode && (
                                        <span className="px-2 py-0.5 rounded-full bg-green-500 text-white text-xs font-medium">
                                            {recordingMode === 'video' ? 'VIDEO' : 'AUDIO'}
                                        </span>
                                    )}
                                </div>
                                <button
                                    onClick={sendTestTone}
                                    disabled={!isConnected}
                                    className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600 disabled:opacity-50"
                                >
                                    🔔 Test Tone
                                </button>
                            </div>

                            <div className="relative aspect-video bg-slate-900 rounded-xl overflow-hidden mb-3">
                                {recordingMode === 'video' ? (
                                    <video
                                        ref={videoRef}
                                        autoPlay
                                        muted
                                        playsInline
                                        className={`w-full h-full object-cover ${privacyMode ? 'blur-3xl' : ''}`}
                                    />
                                ) : (
                                    <div className="absolute inset-0 flex items-center justify-center bg-slate-800/50">
                                        <div className="text-center text-white">
                                            {recordingMode === 'audio' ? (
                                                <>
                                                    <svg className="w-16 h-16 mx-auto mb-2 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
                                                        <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
                                                        <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
                                                    </svg>
                                                    <p className="text-sm">Audio Recording</p>
                                                </>
                                            ) : (
                                                <>
                                                    <svg className="w-16 h-16 mx-auto mb-2 opacity-50" fill="currentColor" viewBox="0 0 24 24">
                                                        <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z" />
                                                    </svg>
                                                    <p className="text-sm">Camera Off</p>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {recordingMode === 'video' && (
                                <div className="flex items-center justify-between mb-3">
                                    <span className="text-sm font-medium">Privacy Mode</span>
                                    <button
                                        onClick={() => setPrivacyMode(!privacyMode)}
                                        className={`relative w-12 h-6 rounded-full transition-colors ${privacyMode ? 'bg-red-500' : 'bg-slate-300 dark:bg-slate-600'}`}
                                    >
                                        <div className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${privacyMode ? 'translate-x-6' : ''}`} />
                                    </button>
                                </div>
                            )}

                            <div className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                                End-to-end encrypted • WebSocket {isConnected ? 'Connected' : 'Disconnected'}
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                                <div className="bg-slate-100 dark:bg-slate-700/50 rounded-lg p-2">
                                    <div className="text-slate-500 dark:text-slate-400">Status</div>
                                    <div className="font-bold">{isConnected ? '🟢 Live' : '🔴 Offline'}</div>
                                </div>
                                <div className="bg-slate-100 dark:bg-slate-700/50 rounded-lg p-2">
                                    <div className="text-slate-500 dark:text-slate-400">Mode</div>
                                    <div className="font-bold">{recordingMode || 'Idle'}</div>
                                </div>
                            </div>

                            {!recordingMode ? (
                                <div className="space-y-2">
                                    <button
                                        onClick={startAudioRecording}
                                        className="w-full py-3 rounded-xl font-bold bg-gradient-to-r from-blue-500 to-teal-500 hover:from-blue-600 hover:to-teal-600 text-white transition-all flex items-center justify-center gap-2"
                                    >
                                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                            <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
                                        </svg>
                                        Start Audio Only
                                    </button>
                                    <button
                                        onClick={startVideoRecording}
                                        className="w-full py-3 rounded-xl font-bold bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white transition-all flex items-center justify-center gap-2"
                                    >
                                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                            <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z" />
                                        </svg>
                                        Start Video + Audio
                                    </button>
                                </div>
                            ) : (
                                <button
                                    onClick={stopRecording}
                                    className="w-full py-3 rounded-xl font-bold bg-red-500 hover:bg-red-600 text-white transition-all"
                                >
                                    Stop Recording
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Middle Column - Tension Meter & Sentiment */}
                    <div className="lg:col-span-1 space-y-4">
                        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-xl">
                            <h3 className="font-bold mb-4">Tension Meter</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Real-time conflict probability</p>

                            <div className="relative w-48 h-48 mx-auto mb-6">
                                <svg className="w-full h-full transform -rotate-90">
                                    <circle cx="96" cy="96" r="80" fill="none" stroke="currentColor" strokeWidth="12" className="text-slate-200 dark:text-slate-700" />
                                    <circle
                                        cx="96"
                                        cy="96"
                                        r="80"
                                        fill="none"
                                        stroke="url(#gradient)"
                                        strokeWidth="12"
                                        strokeDasharray={`${tensionLevel * 5.03} 503`}
                                        strokeLinecap="round"
                                        className="transition-all duration-500"
                                    />
                                    <defs>
                                        <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                            <stop offset="0%" stopColor="#10b981" />
                                            <stop offset="50%" stopColor="#fbbf24" />
                                            <stop offset="100%" stopColor="#ef4444" />
                                        </linearGradient>
                                    </defs>
                                </svg>
                                <div className="absolute inset-0 flex flex-col items-center justify-center">
                                    <div className="text-4xl font-bold">{tensionLevel}%</div>
                                    <div className={`text-sm font-medium ${tensionLevel < 30 ? 'text-green-600' :
                                        tensionLevel < 60 ? 'text-amber-600' :
                                            'text-red-600'
                                        }`}>
                                        {tensionLevel < 30 ? 'CALM' : tensionLevel < 60 ? 'ELEVATED' : 'HIGH RISK'}
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-2 text-xs text-center">
                                <div>
                                    <div className="text-slate-500 dark:text-slate-400">THRESHOLD</div>
                                    <div className="font-bold">30%</div>
                                </div>
                                <div>
                                    <div className="text-slate-500 dark:text-slate-400">CURRENT</div>
                                    <div className={`font-bold ${tensionLevel > 30 ? 'text-red-500' : 'text-green-500'}`}>
                                        {tensionLevel}%
                                    </div>
                                </div>
                                <div>
                                    <div className="text-slate-500 dark:text-slate-400">TREND</div>
                                    <div className="font-bold text-slate-500">--</div>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-xl">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="font-bold">Sentiment Volatility</h3>
                                <div className="flex gap-2">
                                    <button className="px-3 py-1 rounded-lg text-xs font-medium bg-slate-200 dark:bg-slate-700">Live</button>
                                </div>
                            </div>

                            <div className="relative h-32">
                                <svg className="w-full h-full">
                                    <defs>
                                        <linearGradient id="area-gradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#f87171" stopOpacity="0.3" />
                                            <stop offset="100%" stopColor="#f87171" stopOpacity="0.05" />
                                        </linearGradient>
                                    </defs>
                                    <path
                                        d={`M 0 ${128 - sentimentData[0]} ${sentimentData.map((v, i) => `L ${i * (300 / (sentimentData.length - 1))} ${128 - v}`).join(' ')} L 300 128 L 0 128 Z`}
                                        fill="url(#area-gradient)"
                                    />
                                    <path
                                        d={`M 0 ${128 - sentimentData[0]} ${sentimentData.map((v, i) => `L ${i * (300 / (sentimentData.length - 1))} ${128 - v}`).join(' ')}`}
                                        fill="none"
                                        stroke="#f87171"
                                        strokeWidth="2"
                                    />
                                </svg>
                            </div>
                        </div>
                    </div>

                    {/* Right Column - AI Log */}
                    <div className="lg:col-span-1">
                        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl p-4 border border-slate-200 dark:border-slate-700 shadow-xl h-full flex flex-col">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-teal-500" />
                                    <h3 className="font-bold">AI Mediator Log</h3>
                                </div>
                                <button
                                    onClick={exportReport}
                                    className="text-xs font-medium text-red-500 hover:text-red-600"
                                >
                                    Export Report
                                </button>
                            </div>

                            <div className="flex-1 space-y-3 overflow-y-auto max-h-96">
                                {aiMessages.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center h-full text-slate-400">
                                        <svg className="w-16 h-16 mb-3" fill="currentColor" viewBox="0 0 24 24">
                                            <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />
                                        </svg>
                                        <p className="text-sm text-center">Start recording to see AI analysis</p>
                                    </div>
                                ) : (
                                    aiMessages.map((msg, idx) => (
                                        <div key={idx} className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-3 border border-slate-200 dark:border-slate-700 animate-in fade-in">
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="font-bold text-sm">{msg.speaker}</span>
                                                <span className="text-xs text-slate-500">{msg.time}</span>
                                            </div>
                                            <p className="text-sm mb-2">{msg.text}</p>
                                            <div className="flex gap-2">
                                                <span className={`px-2 py-1 rounded-md text-xs font-medium ${msg.color === 'red' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                                                    msg.color === 'orange' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' :
                                                        'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400'
                                                    }`}>
                                                    {msg.sentiment}
                                                </span>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}