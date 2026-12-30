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

function getEdgeGradient(faceplateColor) {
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
    onChassisClick,
}) {
    const [internalClicker, setInternalClicker] = useState(true);
    const clickerEnabled = clickerProp ?? internalClicker;
    const toggleClicker = onToggleClicker ?? (() => setInternalClicker((v) => !v));

    const [navStack, setNavStack] = useState(() =>
        initialScreen === 'nowPlaying'
            ? [
                { screen: 'menu', selectedIdx: 3 },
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

    const customCap = getStorageLabel(storageOption);
    const customBat = getBatteryLabel(batteryOption);

    const getScreenConfig = (screenId) => {
        const homeTitle = isMini ? 'iPod mini' : 'iPod';
        switch (screenId) {
            case 'menu':
                return {
                    title: homeTitle,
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
                return { title: homeTitle, items: [] };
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

    const getPointerAngle = (clientX, clientY) => {
        const el = wheelRef.current;
        if (!el) return 0;
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        return Math.atan2(clientY - cy, clientX - cx);
    };

    const handleWheelPointerDown = (e) => {
        e.stopPropagation();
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
            // Safe fallback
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

    const handleShellClick = (e) => {
        if (!onChassisClick) return;
        if (e.target.closest('button') || e.target.closest('[data-ipod-interactive="true"]')) {
            return;
        }
        triggerClick('press');
        onChassisClick();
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

    // Authentic per-model geometry matching real hardware & Sprout proportions
    const chassisAspect = isMini
        ? '51.6 / 91.4'
        : isClassicColor
            ? '443.198 / 728.931'
            : '369 / 621';

    const chassisWidthClass =
        size === 'compact'
            ? isMini
                ? 'w-[170px] sm:w-[186px]'
                : 'w-[196px] sm:w-[214px]'
            : isMini
                ? 'w-[208px] sm:w-[222px]'
                : 'w-[244px] sm:w-[264px]';

    // Crisp square corners on Mini, Sprout 34px/369px radius on 3G/4G, anodized Classic chamfer on 6G/7G
    const chassisRadius = isMini
        ? '2px'
        : isClassicColor
            ? '8.62% / 5.24%'
            : '9.21% / 5.48%';

    const use3DTilt = !flat && isClassicColor;

    let frontBackground = getFaceplateGradient(faceplateColor);
    let frontBoxShadow =
        faceplateColor === 'silver' || faceplateColor === 'gold' || faceplateColor === 'yellow'
            ? 'inset 0 1.5px 2px rgba(255,255,255,0.65), inset 0 -18px 26px rgba(0,0,0,0.22), inset 12px 0 20px rgba(0,0,0,0.12), inset -12px 0 20px rgba(0,0,0,0.12), 0 0 0 1px rgba(255,255,255,0.22)'
            : 'inset 0 1.5px 2px rgba(255,255,255,0.2), inset 0 -18px 26px rgba(0,0,0,0.45), inset 12px 0 20px rgba(0,0,0,0.32), inset -12px 0 20px rgba(0,0,0,0.32), 0 0 0 1px rgba(255,255,255,0.1)';

    if (is4G || is3G) {
        frontBackground = 'linear-gradient(195deg, #fbfbfa 0%, #f3f2ef 100%)';
        frontBoxShadow =
            'inset 0 0 0 1.5px rgba(255,255,255,0.92), inset 10px 0 16px rgba(0,0,0,0.05), inset -10px 0 16px rgba(0,0,0,0.05), inset 0 -12px 18px rgba(0,0,0,0.065), inset 0 6px 12px rgba(255,255,255,0.9), 0 24px 48px -12px rgba(0,0,0,0.45)';
    } else if (isMini) {
        frontBackground = `linear-gradient(90deg, ${miniColorObj.ring} 0%, ${miniColorObj.hex} 18%, ${miniColorObj.hex} 82%, ${miniColorObj.ring} 100%)`;
        frontBoxShadow =
            'inset 0 1.5px 1px rgba(255,255,255,0.65), inset 0 -1.5px 2px rgba(0,0,0,0.22), inset 16px 0 22px rgba(0,0,0,0.12), inset -16px 0 22px rgba(0,0,0,0.12), 0 22px 42px -12px rgba(0,0,0,0.5)';
    }

    // Authentic screen bounding windows matching Sprout percentages
    const screenWindowStyle = isMini
        ? { top: '7.03%', left: '15.91%', width: '68.18%', height: '31.12%', borderRadius: '4px' }
        : is3G || is4G
            ? { top: '6.33%', left: '16.26%', width: '67.75%', height: '32.59%', borderRadius: '6px' }
            : { top: '5.55%', left: '9.39%', width: '81.13%', height: '37.0%', borderRadius: '5px' };

    const monoLcdBg = !backlightOn
        ? '#ced2c5'
        : is3G
            ? 'linear-gradient(180deg, #dceafc 0%, #cddff6 100%)'
            : 'linear-gradient(180deg, #e4eef9 0%, #d4e2f3 100%)';

    // Monochrome scrollbar thumb calculation
    const totalRows = screenConfig.items.length;
    const hasScroll = !isClassicColor && totalRows > maxVisibleRows && currentView.screen !== 'nowPlaying';
    const scrollRatio = totalRows > maxVisibleRows ? currentView.selectedIdx / Math.max(1, totalRows - 1) : 0;

    // Authentic Wheel geometries
    const wheelStyle = isMini
        ? {
            width: '75.58%',
            top: '67.3%',
            backgroundColor: '#ebeded',
            boxShadow:
                'inset 0 1px 2px rgba(255,255,255,0.9), inset 0 -1.5px 3px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.16)',
        }
        : is3G
            ? {
                width: '64.77%',
                top: '75.1%',
                backgroundColor: '#f5f5f3',
                boxShadow:
                    'inset 0 1.5px 4px rgba(0,0,0,0.09), inset 0 -1px 2px rgba(255,255,255,0.9), 0 0 0 1px rgba(0,0,0,0.07)',
            }
            : is4G
                ? {
                    width: '69.37%',
                    top: '68.76%',
                    backgroundColor: '#e6e8e9',
                    boxShadow:
                        'inset 0 1px 2px rgba(255,255,255,0.85), inset 0 -1.5px 3px rgba(0,0,0,0.09), 0 0 0 1px rgba(0,0,0,0.09)',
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
                onClick={handleShellClick}
                className={`relative ${chassisWidthClass} transition-all duration-500 ease-out ${
                    onChassisClick ? 'cursor-pointer' : ''
                }`}
                style={{
                    aspectRatio: chassisAspect,
                    transformStyle: 'preserve-3d',
                    transform: use3DTilt
                        ? 'rotateY(-15deg) rotateX(6deg) rotate(0.6deg)'
                        : flat
                            ? 'rotate(0deg)'
                            : 'rotate(-1deg)',
                }}
                title={onChassisClick ? 'Их бие дээр дарж дараагийн загварыг үзнэ үү' : undefined}
            >
                {/* Extruded Machined Aluminum Sidewall ONLY when Classic 3D tilt is active */}
                {use3DTilt && (
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 pointer-events-none transition-all duration-300"
                        style={{
                            borderRadius: chassisRadius,
                            background: getEdgeGradient(faceplateColor),
                            transform: 'translateZ(-12px) translateX(3px) translateY(1px)',
                            boxShadow:
                                '0 36px 46px -14px rgba(0, 0, 0, 0.72), 0 14px 20px -8px rgba(0, 0, 0, 0.5)',
                        }}
                    />
                )}

                {/* Front Chassis Face */}
                <div
                    className="relative w-full h-full transition-all duration-300"
                    style={{
                        borderRadius: chassisRadius,
                        background: frontBackground,
                        transformStyle: use3DTilt ? 'preserve-3d' : undefined,
                        transform: use3DTilt ? 'translateZ(2px)' : undefined,
                        boxShadow: frontBoxShadow,
                    }}
                >
                    {/* Mini Anodized Specular Vertical Band */}
                    {isMini && (
                        <div
                            aria-hidden="true"
                            className="absolute inset-0 pointer-events-none"
                            style={{
                                borderRadius: chassisRadius,
                                background:
                                    'linear-gradient(90deg, rgba(0,0,0,0.16) 0%, rgba(255,255,255,0.22) 14%, rgba(255,255,255,0.03) 34%, transparent 65%, rgba(255,255,255,0.09) 86%, rgba(0,0,0,0.2) 100%)',
                            }}
                        />
                    )}

                    {/* Recessed Dark Display Bezel for Classic 6G/7G */}
                    {isClassicColor && (
                        <div
                            className="absolute rounded-[8px] bg-[#2a2a2d] border border-white/10 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] pointer-events-none"
                            style={{
                                top: '4.55%',
                                left: '7.65%',
                                width: '84.7%',
                                height: '39.0%',
                            }}
                        />
                    )}

                    {/* Active Screen Window */}
                    <div
                        data-ipod-interactive="true"
                        className="absolute overflow-hidden flex flex-col justify-between transition-all duration-300"
                        style={{
                            ...screenWindowStyle,
                            padding: isClassicColor ? '0' : '3px',
                            background: isClassicColor
                                ? backlightOn
                                    ? '#f8f9fb'
                                    : '#4a4d54'
                                : monoLcdBg,
                            color: isClassicColor ? '#111113' : '#252d44',
                            boxShadow: isClassicColor
                                ? 'inset 0 1px 3px rgba(0,0,0,0.35)'
                                : '0 0 0 1.5px rgba(24,26,32,0.45), inset 0 2px 5px rgba(0,0,0,0.22)',
                            fontFamily: isClassicColor
                                ? '"Helvetica Neue", -apple-system, BlinkMacSystemFont, sans-serif'
                                : '"SF Mono", ui-monospace, "Helvetica Neue", monospace',
                        }}
                    >
                        {/* Inner Monochrome Recessed Border Frame */}
                        <div
                            className={`flex-1 flex flex-col justify-between overflow-hidden ${
                                isClassicColor ? '' : 'border border-[#252d44]/40 rounded-[2px]'
                            }`}
                        >
                            {/* Top Status Chrome */}
                            <div
                                className={`relative px-1.5 flex items-center justify-between shrink-0 ${
                                    isMini
                                        ? 'h-[14px] text-[7.5px]'
                                        : isClassicColor
                                            ? 'h-[18px] text-[8.5px]'
                                            : 'h-[16px] text-[8px]'
                                } ${
                                    isClassicColor
                                        ? 'bg-gradient-to-b from-[#fcfcfd] via-[#eceeef] to-[#d9dcdf] border-b border-[#b9bdc2] font-semibold text-[#1d1d1f]'
                                        : 'border-b border-[#252d44]/55 font-bold text-[#252d44]'
                                }`}
                            >
                                <span
                                    className={`text-[6.5px] z-10 ${
                                        isClassicColor ? 'text-[#0066cc]' : 'text-[#252d44]'
                                    }`}
                                >
                                    {playing ? '▶' : '❚❚'}
                                </span>

                                <span
                                    className={`${
                                        isClassicColor
                                            ? 'flex-1 pl-1 truncate'
                                            : 'absolute inset-x-0 text-center truncate px-5 pointer-events-none'
                                    }`}
                                >
                                    {currentView.screen === 'nowPlaying' ? 'Now Playing' : screenConfig.title}
                                </span>

                                <div className="flex items-center gap-1 shrink-0 z-10">
                                    {isClassicColor && lcdReplaced && (
                                        <span className="px-1 py-[0.5px] rounded-[2px] bg-indigo-600 text-white text-[6px] font-mono uppercase leading-none">
                                            New LCD
                                        </span>
                                    )}
                                    <div className="flex items-center">
                                        <div
                                            className={`w-[13px] h-[7px] border rounded-[1px] p-[1px] flex ${
                                                isClassicColor
                                                    ? 'border-[#52565c] bg-white'
                                                    : 'border-[#252d44] bg-transparent'
                                            }`}
                                        >
                                            <div
                                                className={`h-full w-[85%] rounded-[0.5px] ${
                                                    isClassicColor
                                                        ? 'bg-gradient-to-b from-[#7fe362] via-[#3bc427] to-[#289618]'
                                                        : 'bg-[#252d44]'
                                                }`}
                                            />
                                        </div>
                                        <div
                                            className={`w-[1.5px] h-[3px] rounded-r-[1px] ${
                                                isClassicColor ? 'bg-[#52565c]' : 'bg-[#252d44]'
                                            }`}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Screen Body */}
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
                                    /* Crisp Monochrome Classic Now Playing */
                                    <div className={`flex-1 flex flex-col justify-between ${isMini ? 'px-1.5 py-1' : 'px-2 py-1.5'}`}>
                                        <div className="flex justify-between text-[6.5px] font-bold opacity-80">
                                            <span>
                                                {trackIdx + 1} of {SIM_TRACKS.length}
                                            </span>
                                            <span>{shuffleOn ? 'SHF' : ''}</span>
                                        </div>

                                        <div className="text-center my-auto space-y-0.5">
                                            <div className={`${isMini ? 'text-[8.5px]' : 'text-[9.5px]'} font-bold truncate`}>
                                                {activeTrack.title}
                                            </div>
                                            <div className={`${isMini ? 'text-[7px]' : 'text-[8px]'} opacity-90 truncate`}>
                                                {activeTrack.artist}
                                            </div>
                                            {!isMini && (
                                                <div className="text-[7px] opacity-75 truncate">{activeTrack.album}</div>
                                            )}
                                        </div>

                                        <div>
                                            <div className="w-full h-[4.5px] border border-[#252d44] p-[0.5px]">
                                                <div
                                                    className="h-full bg-[#252d44] transition-all duration-300"
                                                    style={{ width: progressPct }}
                                                />
                                            </div>
                                            <div className="flex justify-between text-[6.5px] font-bold mt-0.5">
                                                <span>{formatTime(elapsedSec)}</span>
                                                <span>-{formatTime(activeTrack.durationSec - elapsedSec)}</span>
                                            </div>
                                        </div>
                                    </div>
                                )
                            ) : (
                                /* Navigable Classic Color or Crisp Monochrome Menu List + Classic Scrollbar */
                                <div className="flex-1 flex overflow-hidden">
                                    <div className="flex-1 flex flex-col py-0.5 overflow-hidden">
                                        {visibleItems.map((item, idx) => {
                                            const actualIdx = windowStart + idx;
                                            const isSelected =
                                                actualIdx === currentView.selectedIdx && currentView.screen !== 'about';
                                            return (
                                                <button
                                                    key={`${currentView.screen}-${item.label}`}
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setNavStack((prev) => [
                                                            ...prev.slice(0, -1),
                                                            { ...prev[prev.length - 1], selectedIdx: actualIdx },
                                                        ]);
                                                        if (item.action) {
                                                            triggerClick('press');
                                                            item.action();
                                                        }
                                                    }}
                                                    className={`w-full px-1.5 flex items-center justify-between text-left transition-colors cursor-pointer ${
                                                        isMini
                                                            ? 'py-[1.5px] text-[7.5px] leading-[1.2]'
                                                            : isClassicColor
                                                                ? 'py-[2.5px] text-[9px]'
                                                                : 'py-[1.5px] text-[8px] leading-[1.22]'
                                                    } ${
                                                        isSelected
                                                            ? isClassicColor
                                                                ? 'bg-gradient-to-b from-[#499ef8] to-[#1a73e8] text-white font-semibold'
                                                                : 'bg-[#252d44] text-[#e4eef8] font-bold'
                                                            : 'font-semibold'
                                                    }`}
                                                >
                                                    <span className="truncate pr-1">{item.label}</span>
                                                    <span className="shrink-0 flex items-center gap-1 text-[7.5px]">
                                                        {item.value && (
                                                            <span
                                                                className={
                                                                    isSelected ? 'opacity-95' : 'opacity-75 font-mono text-[7px]'
                                                                }
                                                            >
                                                                {item.value}
                                                            </span>
                                                        )}
                                                        {item.arrow && <span className="opacity-80">&gt;</span>}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {/* Authentic Monochrome Vertical Scrollbar Track */}
                                    {hasScroll && (
                                        <div className="w-[5px] border-l border-[#252d44]/40 p-[1px] flex flex-col justify-start shrink-0">
                                            <div
                                                className="w-full bg-[#252d44] rounded-[0.5px] transition-all duration-150"
                                                style={{
                                                    height: '45%',
                                                    marginTop: `${Math.round(scrollRatio * 55)}%`,
                                                }}
                                            />
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Ultra-Subtle Monochrome LCD Micro-Grid */}
                        {!isClassicColor && (
                            <div
                                aria-hidden="true"
                                className="absolute inset-0 pointer-events-none opacity-[0.06]"
                                style={{
                                    backgroundImage:
                                        'repeating-linear-gradient(0deg, rgba(0,0,0,0.4) 0px, rgba(0,0,0,0.4) 1px, transparent 1px, transparent 2px), repeating-linear-gradient(90deg, rgba(0,0,0,0.25) 0px, rgba(0,0,0,0.25) 1px, transparent 1px, transparent 2px)',
                                }}
                            />
                        )}

                        {/* Diagonal Glass Specular Reflection */}
                        <div
                            aria-hidden="true"
                            className="absolute inset-0 pointer-events-none"
                            style={{
                                background:
                                    'linear-gradient(118deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 34%, rgba(255,255,255,0) 35%)',
                            }}
                        />
                    </div>

                    {/* Authentic 3rd Gen 4 Individual Circular Recessed Touch Buttons */}
                    {is3G && (
                        <div
                            data-ipod-interactive="true"
                            className="absolute flex items-center justify-between"
                            style={{
                                left: '8.2%',
                                width: '83.6%',
                                top: '42.83%',
                                height: '11.1%',
                                transform: use3DTilt ? 'translateZ(8px)' : undefined,
                            }}
                        >
                            {[
                                {
                                    label: 'Өмнөх мөр эсвэл дуу',
                                    onClick: handlePrevPress,
                                    content: (
                                        <svg width="10" height="7.5" viewBox="0 0 14 10" fill="currentColor">
                                            <rect x="0" y="1" width="1.8" height="8" rx="0.4" />
                                            <polygon points="8,1 8,9 2,5" />
                                            <polygon points="14,1 14,9 8,5" />
                                        </svg>
                                    ),
                                },
                                {
                                    label: 'MENU',
                                    onClick: goBack,
                                    content: (
                                        <span className="text-[7px] font-bold tracking-[0.04em]">MENU</span>
                                    ),
                                },
                                {
                                    label: 'Тоглуулах эсвэл зогсоох',
                                    onClick: handlePlayPause,
                                    content: (
                                        <svg width="11" height="7.5" viewBox="0 0 15 10" fill="currentColor">
                                            <polygon points="0,1 0,9 6.5,5" />
                                            <rect x="8.5" y="1.2" width="2" height="7.6" rx="0.4" />
                                            <rect x="12" y="1.2" width="2" height="7.6" rx="0.4" />
                                        </svg>
                                    ),
                                },
                                {
                                    label: 'Дараагийн мөр эсвэл дуу',
                                    onClick: handleNextPress,
                                    content: (
                                        <svg width="10" height="7.5" viewBox="0 0 14 10" fill="currentColor">
                                            <polygon points="0,1 0,9 6,5" />
                                            <polygon points="6,1 6,9 12,5" />
                                            <rect x="12.2" y="1" width="1.8" height="8" rx="0.4" />
                                        </svg>
                                    ),
                                },
                            ].map((btn) => (
                                <button
                                    key={btn.label}
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        btn.onClick();
                                    }}
                                    aria-label={btn.label}
                                    className="w-[22.4%] aspect-square rounded-full flex items-center justify-center transition-transform active:scale-95 hover:scale-105 cursor-pointer"
                                    style={{
                                        background: 'linear-gradient(160deg, #fafafa 0%, #eeeeec 100%)',
                                        color: backlightOn ? '#f12700' : '#8d8d88',
                                        textShadow: backlightOn ? '0 0 5px rgba(241, 39, 0, 0.72)' : 'none',
                                        filter: backlightOn ? 'drop-shadow(0 0 3.5px rgba(241, 39, 0, 0.65))' : 'none',
                                        boxShadow:
                                            '0 0 0 1px rgba(0,0,0,0.06), inset 0 1.5px 3px rgba(0,0,0,0.08), inset 0 -1.5px 2px rgba(255,255,255,0.9), 0 1px 2px rgba(0,0,0,0.05)',
                                    }}
                                >
                                    {btn.content}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Click Wheel / Touch Wheel */}
                    <div
                        ref={wheelRef}
                        data-ipod-interactive="true"
                        onPointerDown={handleWheelPointerDown}
                        onPointerMove={handleWheelPointerMove}
                        onPointerUp={handleWheelPointerUp}
                        onPointerCancel={handleWheelPointerUp}
                        className="absolute rounded-full flex items-center justify-center transition-colors duration-300 cursor-grab active:cursor-grabbing"
                        style={{
                            ...wheelStyle,
                            aspectRatio: '1 / 1',
                            left: '50%',
                            transformStyle: use3DTilt ? 'preserve-3d' : undefined,
                            transform: use3DTilt
                                ? 'translate(-50%, -50%) translateZ(6px)'
                                : 'translate(-50%, -50%)',
                            touchAction: 'pan-y',
                        }}
                        title="Цагираг дээр тойруулан эргүүлэх эсвэл товч дээр дарна уу"
                    >
                        {!is3G && (
                            <>
                                {/* MENU Top Control */}
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        goBack();
                                    }}
                                    className={`absolute top-[6%] left-1/2 -translate-x-1/2 px-2 py-1 font-bold tracking-[0.06em] transition-opacity hover:opacity-100 cursor-pointer ${
                                        isMini ? 'text-[7px]' : 'text-[8px]'
                                    } ${
                                        isMini
                                            ? ''
                                            : is4G || clickwheelColor === 'silver'
                                                ? 'text-[#6e7278]'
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
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handlePrevPress();
                                    }}
                                    className={`absolute left-[6%] top-1/2 -translate-y-1/2 p-1.5 transition-opacity hover:opacity-100 cursor-pointer ${
                                        isMini
                                            ? ''
                                            : is4G || clickwheelColor === 'silver'
                                                ? 'text-[#6e7278]'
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
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleNextPress();
                                    }}
                                    className={`absolute right-[6%] top-1/2 -translate-y-1/2 p-1.5 transition-opacity hover:opacity-100 cursor-pointer ${
                                        isMini
                                            ? ''
                                            : is4G || clickwheelColor === 'silver'
                                                ? 'text-[#6e7278]'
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
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handlePlayPause();
                                    }}
                                    className={`absolute bottom-[6%] left-1/2 -translate-x-1/2 p-1 transition-opacity hover:opacity-100 cursor-pointer ${
                                        isMini
                                            ? ''
                                            : is4G || clickwheelColor === 'silver'
                                                ? 'text-[#6e7278]'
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
                            onClick={(e) => {
                                e.stopPropagation();
                                handleSelectPress();
                            }}
                            aria-label="Сонгох (Select)"
                            className="rounded-full transition-all duration-300 active:scale-95 cursor-pointer"
                            style={{
                                width: isMini ? '31.7%' : is4G ? '32.0%' : is3G ? '35.5%' : '36.74%',
                                aspectRatio: '1 / 1',
                                background: isMini
                                    ? `linear-gradient(135deg, ${miniColorObj.hex} 0%, ${miniColorObj.ring} 100%)`
                                    : is4G || is3G
                                        ? 'linear-gradient(145deg, #fbfbfb 0%, #eaeae8 100%)'
                                        : getCenterGradient(faceplateColor),
                                boxShadow:
                                    isMini || is4G || is3G || faceplateColor === 'silver' || faceplateColor === 'gold' || faceplateColor === 'yellow'
                                        ? '0 0 0 1px rgba(0,0,0,0.08), inset 0 1.5px 3px rgba(0,0,0,0.09), inset 0 -1px 2px rgba(255,255,255,0.65)'
                                        : '0 0 0 1px rgba(0,0,0,0.45), inset 0 2px 6px rgba(0,0,0,0.55), inset 0 -1px 2px rgba(255,255,255,0.12)',
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
