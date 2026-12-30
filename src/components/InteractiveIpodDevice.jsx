/* eslint-disable react/prop-types -- React 19 workspace without prop-types package */
import { useState, useEffect, useRef, useCallback } from 'react';
import { IPOD_MODELS, MINI_COLORS, SIM_TRACKS } from '../utils/ipodSimulatorData';

function formatTime(totalSec) {
    const clamped = Math.max(0, Math.floor(totalSec));
    const m = Math.floor(clamped / 60);
    const s = clamped % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function getStorageLabel(storageOption) {
    if (!storageOption || storageOption === 'none') return null;
    const map = {
        sd_32: '32 GB Flash',
        sd_64: '64 GB Flash',
        sd_128: '128 GB Flash',
        sd_256: '256 GB Flash',
        sd_512: '512 GB Flash',
    };
    return map[storageOption] || null;
}

function getBatteryLabel(batteryOption) {
    if (!batteryOption || batteryOption === 'none') return null;
    if (batteryOption === 'battery_650') return '650 mAh Li-Po';
    if (batteryOption === 'battery_2000') return '2000 mAh Li-Po';
    return null;
}

function getFaceplateGradient(color) {
    if (color === 'gold') return 'linear-gradient(175deg, #f3dc93 0%, #d8b24c 52%, #b58a24 100%)';
    if (color === 'silver') return 'linear-gradient(175deg, #ebebed 0%, #d4d4d8 52%, #b8b8be 100%)';
    if (color === 'blue') return 'linear-gradient(175deg, #5b9cf7 0%, #2563eb 55%, #1a3f9e 100%)';
    if (color === 'green') return 'linear-gradient(175deg, #52df85 0%, #16a34a 55%, #12582c 100%)';
    if (color === 'red') return 'linear-gradient(175deg, #f16767 0%, #dc2626 55%, #891a1a 100%)';
    if (color === 'purple') return 'linear-gradient(175deg, #c388fc 0%, #9333ea 55%, #5b1d91 100%)';
    if (color === 'yellow') return 'linear-gradient(175deg, #fef08a 0%, #eab308 55%, #a16207 100%)';
    return 'linear-gradient(175deg, #323236 0%, #1d1d20 55%, #121214 100%)';
}

function getEdgeGradient(model, faceplateColor, miniColorObj) {
    if (model === '4g' || model === '3g') {
        return 'linear-gradient(90deg, #989aa0 0%, #f1f2f5 30%, #c6c8ce 70%, #86888e 100%)';
    }
    if (model === 'mini') {
        return `linear-gradient(90deg, ${miniColorObj.ring} 0%, ${miniColorObj.hex} 35%, ${miniColorObj.ring} 100%)`;
    }
    if (faceplateColor === 'silver') return 'linear-gradient(90deg, #8d8e91 0%, #e9eaec 30%, #b8b9bc 70%, #7c7d80 100%)';
    if (faceplateColor === 'gold') return 'linear-gradient(90deg, #8a6c1c 0%, #ebd284 30%, #b68f2c 70%, #755913 100%)';
    return 'linear-gradient(90deg, #4a4b50 0%, #8b8d94 28%, #5e6066 68%, #2e2f33 100%)';
}

function getCenterGradient(color) {
    if (color === 'gold') return 'linear-gradient(180deg, #ebd284 0%, #c89f36 100%)';
    if (color === 'silver') return 'linear-gradient(180deg, #c4c4c8 0%, #e6e6ea 100%)';
    if (color === 'red') return 'linear-gradient(180deg, #b91c1c 0%, #ef4444 100%)';
    if (color === 'blue') return 'linear-gradient(180deg, #1d4ed8 0%, #3b82f6 100%)';
    if (color === 'green') return 'linear-gradient(180deg, #15803d 0%, #22c55e 100%)';
    if (color === 'purple') return 'linear-gradient(180deg, #7e22ce 0%, #a855f7 100%)';
    if (color === 'yellow') return 'linear-gradient(180deg, #ca8a04 0%, #facc15 100%)';
    return 'linear-gradient(180deg, #161618 0%, #2b2b2f 100%)';
}

export function InteractiveIpodDevice({
    model = 'classic',
    miniColor = 'blue',
    faceplateColor = 'black',
    clickwheelColor = 'black',
    storageOption = 'none',
    batteryOption = 'none',
    backplateName = null,
    lcdReplaced = false,
    flat = false,
    size = 'default',
    initialScreen = 'menu',
    clickerEnabled: clickerProp,
    onToggleClicker,
}) {
    const [internalClicker, setInternalClicker] = useState(true);
    const clickerEnabled = clickerProp ?? internalClicker;
    const toggleClicker = onToggleClicker ?? (() => setInternalClicker((v) => !v));
    const [navStack, setNavStack] = useState(() =>
        initialScreen === 'nowPlaying'
            ? [
                { screen: 'menu', selectedIdx: 2 },
                { screen: 'nowPlaying', selectedIdx: 0 },
            ]
            : [{ screen: 'menu', selectedIdx: 0 }]
    );
    const [trackIdx, setTrackIdx] = useState(0);
    const [elapsedSec, setElapsedSec] = useState(SIM_TRACKS[0].initialSec);
    const [playing, setPlaying] = useState(true);
    const [backlightOn, setBacklightOn] = useState(true);
    const [shuffleOn, setShuffleOn] = useState(false);

    const audioCtxRef = useRef(null);
    const wheelRef = useRef(null);
    const wheelDragRef = useRef({
        active: false,
        didScrub: false,
        lastAngle: 0,
        accumAngle: 0,
        startX: 0,
        startY: 0,
    });

    const currentView = navStack[navStack.length - 1];
    const activeTrack = SIM_TRACKS[trackIdx];
    const activeModelMeta = IPOD_MODELS.find((m) => m.id === model) || IPOD_MODELS[0];
    const miniColorObj = MINI_COLORS.find((c) => c.id === miniColor) || MINI_COLORS[0];
    const isClassicColor = model === 'classic';
    const isMini = model === 'mini';
    const is3G = model === '3g';
    const is4G = model === '4g';

    // Subtle mechanical piezo-speaker clicker via Web Audio API
    const triggerClick = useCallback(
        (pitch = 'tick') => {
            if (!clickerEnabled || typeof window === 'undefined') return;
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                if (!audioCtxRef.current) {
                    audioCtxRef.current = new AudioCtx();
                }
                const ctx = audioCtxRef.current;
                if (ctx.state === 'suspended') {
                    ctx.resume();
                }
                const now = ctx.currentTime;
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                const freq = pitch === 'press' ? 1450 : 2100;
                osc.frequency.setValueAtTime(freq, now);
                osc.frequency.exponentialRampToValueAtTime(520, now + 0.011);

                gain.gain.setValueAtTime(pitch === 'press' ? 0.055 : 0.035, now);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);

                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now);
                osc.stop(now + 0.013);
            } catch {
                // Ignore blocked audio contexts silently
            }
        },
        [clickerEnabled]
    );

    // Advance playback clock smoothly every second while playing
    useEffect(() => {
        if (!playing) return;
        const timer = window.setInterval(() => {
            setElapsedSec((prev) => {
                if (prev + 1 >= activeTrack.durationSec) {
                    const next = shuffleOn
                        ? (trackIdx + 2) % SIM_TRACKS.length
                        : (trackIdx + 1) % SIM_TRACKS.length;
                    setTrackIdx(next);
                    return SIM_TRACKS[next].initialSec;
                }
                return prev + 1;
            });
        }, 1000);
        return () => window.clearInterval(timer);
    }, [playing, trackIdx, activeTrack.durationSec, shuffleOn]);

    // Build dynamic menu items per screen
    const customCap = getStorageLabel(storageOption);
    const customBat = getBatteryLabel(batteryOption);

    const getScreenConfig = (screenId) => {
        switch (screenId) {
            case 'menu':
                return {
                    title: 'iPod',
                    items: [
                        { label: 'Music', arrow: true, action: () => pushScreen('music') },
                        { label: 'Playlists', arrow: true, action: () => pushScreen('playlists') },
                        { label: 'Songs', arrow: true, action: () => pushScreen('songs') },
                        { label: 'Now Playing', arrow: true, action: () => pushScreen('nowPlaying') },
                        { label: 'Settings', arrow: true, action: () => pushScreen('settings') },
                        { label: 'About', arrow: true, action: () => pushScreen('about') },
                    ],
                };
            case 'music':
                return {
                    title: 'Music',
                    items: [
                        { label: 'Songs', arrow: true, action: () => pushScreen('songs') },
                        { label: 'Artists', arrow: true, action: () => pushScreen('artists') },
                        { label: 'Playlists', arrow: true, action: () => pushScreen('playlists') },
                        { label: 'Now Playing', arrow: true, action: () => pushScreen('nowPlaying') },
                    ],
                };
            case 'playlists':
                return {
                    title: 'Playlists',
                    items: [
                        { label: 'Mongolian Rock', arrow: true, action: () => playTrackAt(0) },
                        { label: 'UB Chill Mix', arrow: true, action: () => playTrackAt(1) },
                        { label: '90s Classics', arrow: true, action: () => playTrackAt(2) },
                    ],
                };
            case 'artists':
                return {
                    title: 'Artists',
                    items: [
                        { label: 'The HU', arrow: true, action: () => playTrackAt(0) },
                        { label: 'ThunderZ', arrow: true, action: () => playTrackAt(1) },
                        { label: 'Хурд', arrow: true, action: () => playTrackAt(2) },
                    ],
                };
            case 'songs':
                return {
                    title: 'Songs',
                    items: SIM_TRACKS.map((t, idx) => ({
                        label: t.title,
                        sub: t.artist,
                        arrow: false,
                        action: () => playTrackAt(idx),
                    })),
                };
            case 'settings':
                return {
                    title: 'Settings',
                    items: [
                        {
                            label: 'Backlight',
                            value: backlightOn ? 'On' : 'Off',
                            action: () => setBacklightOn((b) => !b),
                        },
                        {
                            label: 'Clicker',
                            value: clickerEnabled ? 'On' : 'Off',
                            action: () => toggleClicker(),
                        },
                        {
                            label: 'Shuffle',
                            value: shuffleOn ? 'Songs' : 'Off',
                            action: () => setShuffleOn((s) => !s),
                        },
                        { label: 'About', arrow: true, action: () => pushScreen('about') },
                    ],
                };
            case 'about':
                return {
                    title: 'About',
                    items: [
                        { label: 'iPod Mongolia', value: activeModelMeta.shortName },
                        {
                            label: 'Capacity',
                            value: isClassicColor && customCap ? customCap : activeModelMeta.stockCapacity,
                        },
                        {
                            label: 'Battery',
                            value: isClassicColor && customBat ? customBat : activeModelMeta.stockBattery,
                        },
                        { label: 'Audio DAC', value: activeModelMeta.dac },
                        {
                            label: 'Songs',
                            value:
                                isClassicColor && (storageOption === 'sd_256' || storageOption === 'sd_512')
                                    ? '25,000+'
                                    : '1,420',
                        },
                        ...(isClassicColor && backplateName
                            ? [{ label: 'Backplate', value: backplateName.split('(')[0].trim() }]
                            : []),
                    ],
                };
            default:
                return { title: 'iPod', items: [] };
        }
    };

    const pushScreen = (screen) => {
        setNavStack((prev) => [...prev, { screen, selectedIdx: 0 }]);
    };

    const goBack = () => {
        triggerClick('press');
        setNavStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
    };

    const playTrackAt = (idx) => {
        setTrackIdx(idx);
        setElapsedSec(SIM_TRACKS[idx].initialSec);
        setPlaying(true);
        setNavStack((prev) => {
            if (prev[prev.length - 1].screen === 'nowPlaying') return prev;
            return [...prev, { screen: 'nowPlaying', selectedIdx: 0 }];
        });
    };

    const stepList = useCallback((delta) => {
        const listLengths = {
            menu: 6,
            music: 4,
            playlists: 3,
            artists: 3,
            songs: SIM_TRACKS.length,
            settings: 4,
            about: 0,
        };
        setNavStack((prev) => {
            const top = prev[prev.length - 1];
            const len = listLengths[top.screen] ?? 0;
            if (len === 0) return prev;
            const nextIdx = Math.max(0, Math.min(len - 1, top.selectedIdx + delta));
            if (nextIdx === top.selectedIdx) return prev;
            return [...prev.slice(0, -1), { ...top, selectedIdx: nextIdx }];
        });
    }, []);

    const handleSelectPress = () => {
        triggerClick('press');
        if (currentView.screen === 'nowPlaying') {
            const next = (trackIdx + 1) % SIM_TRACKS.length;
            setTrackIdx(next);
            setElapsedSec(SIM_TRACKS[next].initialSec);
            return;
        }
        const cfg = getScreenConfig(currentView.screen);
        const item = cfg.items[currentView.selectedIdx];
        if (item?.action) {
            item.action();
        }
    };

    const handlePrevPress = () => {
        triggerClick('press');
        if (currentView.screen === 'nowPlaying') {
            const prev = (trackIdx - 1 + SIM_TRACKS.length) % SIM_TRACKS.length;
            setTrackIdx(prev);
            setElapsedSec(SIM_TRACKS[prev].initialSec);
        } else {
            stepList(-1);
        }
    };

    const handleNextPress = () => {
        triggerClick('press');
        if (currentView.screen === 'nowPlaying') {
            const next = (trackIdx + 1) % SIM_TRACKS.length;
            setTrackIdx(next);
            setElapsedSec(SIM_TRACKS[next].initialSec);
        } else {
            stepList(1);
        }
    };

    const handlePlayPause = () => {
        triggerClick('press');
        setPlaying((p) => !p);
    };

    // Circular scroll tracking around the wheel center
    const getPointerAngle = (clientX, clientY) => {
        const el = wheelRef.current;
        if (!el) return 0;
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        return Math.atan2(clientY - cy, clientX - cx);
    };

    const handleWheelPointerDown = (e) => {
        if (e.target.closest('button')) return;
        const angle = getPointerAngle(e.clientX, e.clientY);
        wheelDragRef.current = {
            active: true,
            didScrub: false,
            lastAngle: angle,
            accumAngle: 0,
            startX: e.clientX,
            startY: e.clientY,
        };
        try {
            e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
            // Safe fallback on unsupported browsers
        }
    };

    const handleWheelPointerMove = (e) => {
        const state = wheelDragRef.current;
        if (!state.active) return;

        const dist = Math.hypot(e.clientX - state.startX, e.clientY - state.startY);
        if (!state.didScrub && dist > 6) {
            state.didScrub = true;
        }

        const angle = getPointerAngle(e.clientX, e.clientY);
        let delta = angle - state.lastAngle;
        if (delta > Math.PI) delta -= Math.PI * 2;
        if (delta < -Math.PI) delta += Math.PI * 2;
        state.lastAngle = angle;
        state.accumAngle += delta;

        const STEP_RAD = 0.44;
        if (Math.abs(state.accumAngle) >= STEP_RAD) {
            const steps = state.accumAngle > 0 ? 1 : -1;
            state.accumAngle = 0;
            triggerClick('tick');
            if (currentView.screen === 'nowPlaying') {
                setElapsedSec((prev) =>
                    Math.max(0, Math.min(activeTrack.durationSec - 1, prev + steps * 8))
                );
            } else {
                stepList(steps);
            }
        }
    };

    const handleWheelPointerUp = (e) => {
        wheelDragRef.current.active = false;
        try {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
            }
        } catch {
            // Safe fallback
        }
    };

    const screenConfig = getScreenConfig(currentView.screen);
    const maxVisibleRows = isMini ? 5 : 6;
    const windowStart = Math.max(
        0,
        Math.min(
            Math.max(0, screenConfig.items.length - maxVisibleRows),
            currentView.selectedIdx - Math.floor(maxVisibleRows / 2)
        )
    );
    const visibleItems = screenConfig.items.slice(windowStart, windowStart + maxVisibleRows);
    const progressPct = `${Math.min(100, Math.max(2, (elapsedSec / activeTrack.durationSec) * 100)).toFixed(1)}%`;

    // Model-specific geometry & finish
    const chassisAspect = isMini ? '50.8 / 91.4' : '443.198 / 728.931';
    const chassisWidthClass =
        size === 'compact'
            ? isMini
                ? 'w-[172px] sm:w-[192px]'
                : 'w-[198px] sm:w-[220px]'
            : isMini
                ? 'w-[216px] sm:w-[232px]'
                : 'w-[252px] sm:w-[272px]';
    const chassisRadius = isMini ? '14% / 7.8%' : '8.62% / 5.24%';

    let frontBackground = getFaceplateGradient(faceplateColor);
    let frontBoxShadow =
        faceplateColor === 'silver' || faceplateColor === 'gold' || faceplateColor === 'yellow'
            ? 'inset 0 1.5px 2px rgba(255,255,255,0.65), inset 0 -18px 26px rgba(0,0,0,0.22), inset 12px 0 20px rgba(0,0,0,0.12), inset -12px 0 20px rgba(0,0,0,0.12), 0 0 0 1px rgba(255,255,255,0.22)'
            : 'inset 0 1.5px 2px rgba(255,255,255,0.2), inset 0 -18px 26px rgba(0,0,0,0.45), inset 12px 0 20px rgba(0,0,0,0.32), inset -12px 0 20px rgba(0,0,0,0.32), 0 0 0 1px rgba(255,255,255,0.1)';

    if (is4G || is3G) {
        frontBackground = 'linear-gradient(175deg, #ffffff 0%, #f4f4f6 58%, #e2e3e8 100%)';
        frontBoxShadow =
            'inset 0 2px 3px rgba(255,255,255,0.95), inset 0 -18px 26px rgba(0,0,0,0.13), inset 10px 0 18px rgba(0,0,0,0.08), inset -10px 0 18px rgba(0,0,0,0.08), 0 0 0 1px rgba(255,255,255,0.5)';
    } else if (isMini) {
        frontBackground = `linear-gradient(175deg, ${miniColorObj.hex} 0%, ${miniColorObj.ring} 100%)`;
        frontBoxShadow =
            'inset 0 1.5px 2px rgba(255,255,255,0.55), inset 0 -14px 20px rgba(0,0,0,0.18), inset 10px 0 16px rgba(0,0,0,0.1), inset -10px 0 16px rgba(0,0,0,0.1), 0 0 0 1px rgba(255,255,255,0.25)';
    }

    const bezelStyle = isMini
        ? { top: '4.8%', left: '9.5%', width: '81%', height: '31.5%' }
        : is3G
            ? { top: '4.55%', left: '7.65%', width: '84.7%', height: '31.5%' }
            : { top: '4.55%', left: '7.65%', width: '84.7%', height: '39.0%' };

    const screenStyle = isMini
        ? { top: '5.8%', left: '11.4%', width: '77.2%', height: '29.5%' }
        : is3G
            ? { top: '5.55%', left: '9.39%', width: '81.13%', height: '29.5%' }
            : { top: '5.55%', left: '9.39%', width: '81.13%', height: '37.0%' };

    // Monochrome LCD colors (4G, 3G, Mini)
    const monoLcdBg = !backlightOn
        ? '#b8c0c4'
        : is3G
            ? 'linear-gradient(180deg, #dceeff 0%, #c6e0fa 100%)'
            : 'linear-gradient(180deg, #eaf2fb 0%, #d4e3f2 100%)';

    const wheelStyle = isMini
        ? {
            width: '67%',
            top: '69.5%',
            backgroundColor: '#f6f7f9',
            boxShadow:
                'inset 0 1px 3px rgba(255,255,255,0.95), inset 0 -2px 5px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.15)',
        }
        : is3G
            ? {
                width: '54%',
                top: '74%',
                backgroundColor: '#f7f7f9',
                boxShadow:
                    'inset 0 1px 2px rgba(255,255,255,0.95), inset 0 -2px 5px rgba(0,0,0,0.1), 0 0 0 1px rgba(0,0,0,0.11)',
            }
            : is4G
                ? {
                    width: '60.3%',
                    top: '72.86%',
                    backgroundColor: '#dfe0e4',
                    boxShadow:
                        'inset 0 1px 3px rgba(255,255,255,0.85), inset 0 -2px 5px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.14)',
                }
                : {
                    width: '60.3%',
                    top: '72.86%',
                    backgroundColor:
                        clickwheelColor === 'silver'
                            ? '#f3f3f4'
                            : clickwheelColor === 'red'
                                ? '#cc1f1f'
                                : '#222225',
                    boxShadow:
                        clickwheelColor === 'silver'
                            ? 'inset 0 1px 3px rgba(255,255,255,0.9), inset 0 -2px 5px rgba(0,0,0,0.09), 0 0 0 1px rgba(0,0,0,0.12)'
                            : 'inset 0 1px 2px rgba(255,255,255,0.12), inset 0 -2px 5px rgba(0,0,0,0.45), 0 0 0 1px rgba(0,0,0,0.45)',
                };

    return (
        <div
            className="relative my-2 flex items-center justify-center select-none"
            style={{ perspective: '1200px' }}
        >
            <div
                className={`relative ${chassisWidthClass} transition-all duration-500 ease-out`}
                style={{
                    aspectRatio: chassisAspect,
                    transformStyle: 'preserve-3d',
                    transform: flat
                        ? 'rotateY(0deg) rotateX(0deg) rotate(0deg)'
                        : 'rotateY(-15deg) rotateX(6deg) rotate(0.6deg)',
                }}
            >
                {/* Extruded Machined Sidewall */}
                <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none transition-all duration-300"
                    style={{
                        borderRadius: chassisRadius,
                        background: getEdgeGradient(model, faceplateColor, miniColorObj),
                        transform: 'translateZ(-12px) translateX(3px) translateY(1px)',
                        boxShadow:
                            '0 36px 46px -14px rgba(0, 0, 0, 0.72), 0 14px 20px -8px rgba(0, 0, 0, 0.5)',
                    }}
                />

                {/* Front Chassis Face */}
                <div
                    className="relative w-full h-full transition-all duration-300"
                    style={{
                        borderRadius: chassisRadius,
                        background: frontBackground,
                        transformStyle: 'preserve-3d',
                        transform: 'translateZ(2px)',
                        boxShadow: frontBoxShadow,
                    }}
                >
                    {/* Perimeter Chamfer Rim Glow */}
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 pointer-events-none"
                        style={{
                            borderRadius: chassisRadius,
                            background:
                                'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.03) 38%, rgba(0,0,0,0.16) 100%)',
                        }}
                    />

                    {/* Recessed Screen Bezel */}
                    <div
                        className={`absolute rounded-[8px] border shadow-[inset_0_2px_5px_rgba(0,0,0,0.45)] transition-all duration-300 ${
                            isClassicColor ? 'bg-[#2a2a2d] border-white/10' : 'bg-[#d0d3d8] border-black/15'
                        }`}
                        style={bezelStyle}
                    />

                    {/* Active Screen Layer */}
                    <div
                        className="absolute overflow-hidden rounded-[5px] flex flex-col justify-between shadow-[inset_0_1px_3px_rgba(0,0,0,0.35)] transition-all duration-300"
                        style={{
                            ...screenStyle,
                            background: isClassicColor
                                ? backlightOn
                                    ? '#f8f9fb'
                                    : '#4a4d54'
                                : monoLcdBg,
                            color: isClassicColor ? '#111113' : '#1b2432',
                            fontFamily: isClassicColor
                                ? '"Helvetica Neue", -apple-system, BlinkMacSystemFont, sans-serif'
                                : '"SF Mono", ui-monospace, "Helvetica Neue", monospace',
                        }}
                    >
                        {/* Top Status Chrome */}
                        <div
                            className={`px-2 flex items-center justify-between border-b font-semibold shrink-0 ${
                                isMini ? 'h-[15px] text-[7.5px]' : 'h-[18px] text-[8.5px]'
                            } ${
                                isClassicColor
                                    ? 'bg-gradient-to-b from-[#fcfcfd] via-[#eceeef] to-[#d9dcdf] border-[#b9bdc2] text-[#1d1d1f]'
                                    : 'border-[#5c6c82]/40 text-[#1b2432]'
                            }`}
                        >
                            <div className="flex items-center gap-1 min-w-0">
                                <span className={`text-[7px] ${isClassicColor ? 'text-[#0066cc]' : 'text-[#1b2432]'}`}>
                                    {playing ? '▶' : '❚❚'}
                                </span>
                                <span className="truncate">
                                    {currentView.screen === 'nowPlaying' ? 'Now Playing' : screenConfig.title}
                                </span>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                                {isClassicColor && lcdReplaced && (
                                    <span className="px-1 py-[0.5px] rounded-[2px] bg-indigo-600 text-white text-[6px] font-mono uppercase leading-none">
                                        New LCD
                                    </span>
                                )}
                                <div className="flex items-center">
                                    <div
                                        className={`w-[14px] h-[7.5px] border rounded-[1.5px] p-[1px] flex ${
                                            isClassicColor
                                                ? 'border-[#52565c] bg-white'
                                                : 'border-[#1b2432] bg-transparent'
                                        }`}
                                    >
                                        <div
                                            className={`h-full w-[85%] rounded-[0.5px] ${
                                                isClassicColor
                                                    ? 'bg-gradient-to-b from-[#7fe362] via-[#3bc427] to-[#289618]'
                                                    : 'bg-[#1b2432]'
                                            }`}
                                        />
                                    </div>
                                    <div
                                        className={`w-[1.5px] h-[3.5px] rounded-r-[1px] ${
                                            isClassicColor ? 'bg-[#52565c]' : 'bg-[#1b2432]'
                                        }`}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Screen Body: Now Playing vs Navigable List */}
                        {currentView.screen === 'nowPlaying' ? (
                            isClassicColor ? (
                                <div className="flex-1 flex flex-col justify-between bg-gradient-to-b from-white to-[#f2f4f7]">
                                    <div className="flex-1 px-2.5 py-2 flex items-center gap-2.5">
                                        <div
                                            className={`w-[58px] h-[58px] rounded-[3px] bg-gradient-to-br ${activeTrack.accent} border border-black/15 shadow-[0_3px_8px_rgba(0,0,0,0.22)] flex flex-col items-center justify-center text-white shrink-0 relative overflow-hidden`}
                                        >
                                            <span className="text-[12px] font-extrabold tracking-tight leading-none">
                                                {activeTrack.badge}
                                            </span>
                                            <span className="text-[6px] font-mono uppercase opacity-75 mt-0.5 tracking-wider">
                                                iPod
                                            </span>
                                            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-white/25 pointer-events-none" />
                                        </div>

                                        <div className="min-w-0 flex-1 flex flex-col justify-center">
                                            <div className="text-[10px] font-bold text-[#111113] leading-tight truncate">
                                                {activeTrack.title}
                                            </div>
                                            <div className="text-[8.5px] font-medium text-[#52525b] leading-tight truncate mt-0.5">
                                                {activeTrack.artist}
                                            </div>
                                            <div className="text-[7.5px] text-[#71717a] leading-tight truncate mt-0.5">
                                                {activeTrack.album}
                                            </div>
                                            <div className="text-[7px] text-[#71717a] mt-1 font-medium">
                                                {trackIdx + 1} of {SIM_TRACKS.length}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="px-2.5 pb-2 pt-0.5">
                                        <div className="w-full h-[6px] rounded-full bg-gradient-to-b from-[#cfd4da] to-[#e7eaee] border border-[#b9bfc7] overflow-hidden p-[0.5px]">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-b from-[#6ab8ff] via-[#2084eb] to-[#1164c4] transition-all duration-300"
                                                style={{ width: progressPct }}
                                            />
                                        </div>
                                        <div className="flex justify-between text-[7px] font-semibold text-[#52525b] mt-1 font-mono">
                                            <span>{formatTime(elapsedSec)}</span>
                                            <span>-{formatTime(activeTrack.durationSec - elapsedSec)}</span>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                /* Authentic Monochrome Now Playing (4G, 3G, Mini) */
                                <div className={`flex-1 flex flex-col justify-between ${isMini ? 'px-2 py-1.5' : 'px-2.5 py-2'}`}>
                                    <div className="flex justify-between text-[7px] font-bold opacity-75">
                                        <span>
                                            {trackIdx + 1} of {SIM_TRACKS.length}
                                        </span>
                                        <span>{shuffleOn ? 'SHF' : ''}</span>
                                    </div>

                                    <div className="text-center my-auto space-y-0.5">
                                        <div className={`${isMini ? 'text-[9.5px]' : 'text-[10.5px]'} font-bold truncate`}>
                                            {activeTrack.title}
                                        </div>
                                        <div className={`${isMini ? 'text-[8px]' : 'text-[8.5px]'} opacity-90 truncate`}>
                                            {activeTrack.artist}
                                        </div>
                                        {!isMini && (
                                            <div className="text-[7.5px] opacity-75 truncate">{activeTrack.album}</div>
                                        )}
                                    </div>

                                    <div>
                                        <div className="w-full h-[5px] border border-[#1b2432] p-[0.5px]">
                                            <div
                                                className="h-full bg-[#1b2432] transition-all duration-300"
                                                style={{ width: progressPct }}
                                            />
                                        </div>
                                        <div className="flex justify-between text-[7px] font-bold mt-0.5">
                                            <span>{formatTime(elapsedSec)}</span>
                                            <span>-{formatTime(activeTrack.durationSec - elapsedSec)}</span>
                                        </div>
                                    </div>
                                </div>
                            )
                        ) : (
                            /* Navigable Classic / Monochrome List Screen */
                            <div className="flex-1 flex flex-col py-0.5 overflow-hidden">
                                {visibleItems.map((item, idx) => {
                                    const actualIdx = windowStart + idx;
                                    const isSelected = actualIdx === currentView.selectedIdx && currentView.screen !== 'about';
                                    return (
                                        <button
                                            key={`${currentView.screen}-${item.label}`}
                                            type="button"
                                            onClick={() => {
                                                setNavStack((prev) => [
                                                    ...prev.slice(0, -1),
                                                    { ...prev[prev.length - 1], selectedIdx: actualIdx },
                                                ]);
                                                if (item.action) {
                                                    triggerClick('press');
                                                    item.action();
                                                }
                                            }}
                                            className={`w-full px-2 flex items-center justify-between text-left transition-colors cursor-pointer ${
                                                isMini ? 'py-[2px] text-[8px]' : 'py-[2.5px] text-[9px]'
                                            } ${
                                                isSelected
                                                    ? isClassicColor
                                                        ? 'bg-gradient-to-b from-[#499ef8] to-[#1a73e8] text-white font-semibold'
                                                        : 'bg-[#1b2432] text-[#e4eef8] font-bold'
                                                    : 'font-medium'
                                            }`}
                                        >
                                            <span className="truncate pr-1">{item.label}</span>
                                            <span className="shrink-0 flex items-center gap-1 text-[8px]">
                                                {item.value && (
                                                    <span className={isSelected ? 'opacity-95' : 'opacity-70 font-mono text-[7.5px]'}>
                                                        {item.value}
                                                    </span>
                                                )}
                                                {item.arrow && <span className="opacity-75">›</span>}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {/* Subtle Dot-Matrix Pixel Mesh on Monochrome LCDs */}
                        {!isClassicColor && (
                            <div
                                aria-hidden="true"
                                className="absolute inset-0 pointer-events-none opacity-25"
                                style={{
                                    backgroundImage:
                                        'repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 1px, transparent 1px, transparent 2px), repeating-linear-gradient(90deg, rgba(0,0,0,0.14) 0px, rgba(0,0,0,0.14) 1px, transparent 1px, transparent 2px)',
                                }}
                            />
                        )}

                        {/* Diagonal Glass Specular Reflection */}
                        <div
                            aria-hidden="true"
                            className="absolute inset-0 pointer-events-none"
                            style={{
                                background:
                                    'linear-gradient(118deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.05) 34%, rgba(255,255,255,0) 35%)',
                            }}
                        />
                    </div>

                    {/* Iconic 3rd Gen Row of 4 Red/Orange Backlit Touch Buttons */}
                    {is3G && (
                        <div
                            className="absolute inset-x-[9.5%] flex items-center justify-between px-2 rounded-full bg-white/80 border border-black/10 shadow-[inset_0_1px_2px_rgba(0,0,0,0.08)]"
                            style={{
                                top: '40.5%',
                                height: '8.5%',
                                transformStyle: 'preserve-3d',
                                transform: 'translateZ(3px)',
                            }}
                        >
                            <button
                                type="button"
                                onClick={handlePrevPress}
                                aria-label="Өмнөх мөр эсвэл дуу"
                                className="p-1.5 text-[#ff3b30] hover:scale-110 transition-transform cursor-pointer"
                                style={{ filter: 'drop-shadow(0 0 4px rgba(255, 59, 48, 0.75))' }}
                            >
                                <svg width="11" height="8" viewBox="0 0 14 10" fill="currentColor">
                                    <rect x="0" y="1" width="1.8" height="8" rx="0.4" />
                                    <polygon points="8,1 8,9 2,5" />
                                    <polygon points="14,1 14,9 8,5" />
                                </svg>
                            </button>

                            <button
                                type="button"
                                onClick={goBack}
                                className="px-1.5 py-1 text-[7.5px] font-bold tracking-[0.06em] text-[#ff3b30] hover:scale-105 transition-transform cursor-pointer"
                                style={{ textShadow: '0 0 6px rgba(255, 59, 48, 0.8)' }}
                            >
                                MENU
                            </button>

                            <button
                                type="button"
                                onClick={handlePlayPause}
                                aria-label="Тоглуулах эсвэл зогсоох"
                                className="p-1.5 text-[#ff3b30] hover:scale-110 transition-transform cursor-pointer"
                                style={{ filter: 'drop-shadow(0 0 4px rgba(255, 59, 48, 0.75))' }}
                            >
                                <svg width="12" height="8" viewBox="0 0 15 10" fill="currentColor">
                                    <polygon points="0,1 0,9 6.5,5" />
                                    <rect x="8.5" y="1.2" width="2" height="7.6" rx="0.4" />
                                    <rect x="12" y="1.2" width="2" height="7.6" rx="0.4" />
                                </svg>
                            </button>

                            <button
                                type="button"
                                onClick={handleNextPress}
                                aria-label="Дараагийн мөр эсвэл дуу"
                                className="p-1.5 text-[#ff3b30] hover:scale-110 transition-transform cursor-pointer"
                                style={{ filter: 'drop-shadow(0 0 4px rgba(255, 59, 48, 0.75))' }}
                            >
                                <svg width="11" height="8" viewBox="0 0 14 10" fill="currentColor">
                                    <polygon points="0,1 0,9 6,5" />
                                    <polygon points="6,1 6,9 12,5" />
                                    <rect x="12.2" y="1" width="1.8" height="8" rx="0.4" />
                                </svg>
                            </button>
                        </div>
                    )}

                    {/* Click Wheel / Touch Wheel */}
                    <div
                        ref={wheelRef}
                        onPointerDown={handleWheelPointerDown}
                        onPointerMove={handleWheelPointerMove}
                        onPointerUp={handleWheelPointerUp}
                        onPointerCancel={handleWheelPointerUp}
                        className="absolute rounded-full flex items-center justify-center transition-colors duration-300 cursor-grab active:cursor-grabbing"
                        style={{
                            ...wheelStyle,
                            aspectRatio: '1 / 1',
                            left: '50%',
                            transformStyle: 'preserve-3d',
                            transform: 'translate(-50%, -50%) translateZ(3px)',
                            touchAction: 'pan-y',
                        }}
                        title="Цагираг дээр тойруулан эргүүлэх эсвэл товч дээр дарна уу"
                    >
                        {!is3G && (
                            <>
                                {/* MENU Top Control */}
                                <button
                                    type="button"
                                    onClick={goBack}
                                    className={`absolute top-[6.5%] left-1/2 -translate-x-1/2 px-2 py-1 font-bold tracking-[0.08em] transition-opacity hover:opacity-100 cursor-pointer ${
                                        isMini ? 'text-[7px]' : 'text-[8px]'
                                    } ${
                                        isMini
                                            ? ''
                                            : is4G || clickwheelColor === 'silver'
                                                ? 'text-black/50'
                                                : 'text-white/75'
                                    }`}
                                    style={isMini ? { color: miniColorObj.legend } : undefined}
                                    title="Өмнөх цэс рүү буцах"
                                >
                                    MENU
                                </button>

                                {/* Previous Left Control */}
                                <button
                                    type="button"
                                    onClick={handlePrevPress}
                                    className={`absolute left-[6%] top-1/2 -translate-y-1/2 p-1.5 transition-opacity hover:opacity-100 cursor-pointer ${
                                        isMini
                                            ? ''
                                            : is4G || clickwheelColor === 'silver'
                                                ? 'text-black/50'
                                                : 'text-white/75'
                                    }`}
                                    style={isMini ? { color: miniColorObj.legend } : undefined}
                                    aria-label="Дээш эсвэл Өмнөх дуу"
                                >
                                    <svg width="11" height="8" viewBox="0 0 14 10" fill="currentColor">
                                        <rect x="0" y="1" width="1.8" height="8" rx="0.4" />
                                        <polygon points="8,1 8,9 2,5" />
                                        <polygon points="14,1 14,9 8,5" />
                                    </svg>
                                </button>

                                {/* Next Right Control */}
                                <button
                                    type="button"
                                    onClick={handleNextPress}
                                    className={`absolute right-[6%] top-1/2 -translate-y-1/2 p-1.5 transition-opacity hover:opacity-100 cursor-pointer ${
                                        isMini
                                            ? ''
                                            : is4G || clickwheelColor === 'silver'
                                                ? 'text-black/50'
                                                : 'text-white/75'
                                    }`}
                                    style={isMini ? { color: miniColorObj.legend } : undefined}
                                    aria-label="Доош эсвэл Дараагийн дуу"
                                >
                                    <svg width="11" height="8" viewBox="0 0 14 10" fill="currentColor">
                                        <polygon points="0,1 0,9 6,5" />
                                        <polygon points="6,1 6,9 12,5" />
                                        <rect x="12.2" y="1" width="1.8" height="8" rx="0.4" />
                                    </svg>
                                </button>

                                {/* Play / Pause Bottom Control */}
                                <button
                                    type="button"
                                    onClick={handlePlayPause}
                                    className={`absolute bottom-[6.5%] left-1/2 -translate-x-1/2 p-1 transition-opacity hover:opacity-100 cursor-pointer ${
                                        isMini
                                            ? ''
                                            : is4G || clickwheelColor === 'silver'
                                                ? 'text-black/50'
                                                : 'text-white/75'
                                    }`}
                                    style={isMini ? { color: miniColorObj.legend } : undefined}
                                    aria-label="Тоглуулах эсвэл зогсоох"
                                >
                                    <svg width="12" height="8" viewBox="0 0 15 10" fill="currentColor">
                                        <polygon points="0,1 0,9 6.5,5" />
                                        <rect x="8.5" y="1.2" width="2" height="7.6" rx="0.4" />
                                        <rect x="12" y="1.2" width="2" height="7.6" rx="0.4" />
                                    </svg>
                                </button>
                            </>
                        )}

                        {/* Center Select Button */}
                        <button
                            type="button"
                            onClick={handleSelectPress}
                            aria-label="Сонгох (Select)"
                            className="rounded-full transition-all duration-300 active:scale-95 cursor-pointer"
                            style={{
                                width: isMini ? '36%' : '36.74%',
                                aspectRatio: '1 / 1',
                                background: isMini
                                    ? `linear-gradient(180deg, ${miniColorObj.hex} 0%, ${miniColorObj.ring} 100%)`
                                    : is4G || is3G
                                        ? 'linear-gradient(180deg, #fafafa 0%, #e4e5ea 100%)'
                                        : getCenterGradient(faceplateColor),
                                boxShadow:
                                    isMini || is4G || is3G || faceplateColor === 'silver' || faceplateColor === 'gold' || faceplateColor === 'yellow'
                                        ? '0 0 0 1px rgba(0,0,0,0.14), inset 0 2px 5px rgba(0,0,0,0.14), inset 0 -1px 2px rgba(255,255,255,0.55)'
                                        : '0 0 0 1px rgba(0,0,0,0.45), inset 0 2px 6px rgba(0,0,0,0.55), inset 0 -1px 2px rgba(255,255,255,0.12)',
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
