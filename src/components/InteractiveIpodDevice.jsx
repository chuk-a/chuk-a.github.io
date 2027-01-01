/* eslint-disable react/prop-types -- React 19 workspace without prop-types package */
/*
 * Multi-Generation Interactive iPod Simulator
 * Classic 6G/7G Header, 3D BatteryIndicator, ActionSheet & Brick Breakout adapted from
 * ipod-classic-js (https://github.com/tvillarete/ipod-classic-js) — MIT License Copyright (c) 2019 Tanner Villarete
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { IPOD_MODELS, MINI_COLORS, SIM_SHOWCASE_COVERS, SIM_TRACKS } from '../utils/ipodSimulatorData';
import { IpodBrickGame } from './IpodBrickGame';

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
    if (color === 'silver') return 'linear-gradient(180deg, #e3e3e3 0%, #d6d6d6 100%)';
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
    if (color === 'silver') return 'radial-gradient(circle at 50% 68%, #ffffff 0%, #f1f1f1 56%, #d0d0d0 100%)';
    if (color === 'red') return 'linear-gradient(180deg, #b91c1c 0%, #ef4444 100%)';
    if (color === 'blue') return 'linear-gradient(180deg, #1d4ed8 0%, #3b82f6 100%)';
    if (color === 'green') return 'linear-gradient(180deg, #15803d 0%, #22c55e 100%)';
    if (color === 'purple') return 'linear-gradient(180deg, #7e22ce 0%, #a855f7 100%)';
    if (color === 'yellow') return 'linear-gradient(180deg, #ca8a04 0%, #facc15 100%)';
    return 'linear-gradient(180deg, #161618 0%, #2b2b2f 100%)';
}

const ALUMINUM_NOISE_BG =
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")";

export function InteractiveIpodDevice({
    model = 'classic',
    miniColor = 'pink',
    faceplateColor = 'black',
    clickwheelColor = 'black',
    storageOption = 'none',
    batteryOption = 'none',
    backplateName = null,
    lcdReplaced = false,
    flat = false,
    size = 'default',
    theme = 'dark',
    initialBacklight = true,
    backlight: backlightProp,
    onToggleBacklight,
    initialScreen = 'menu',
    readOnly = false,
    clickerEnabled: clickerProp,
    onToggleClicker,
    onChassisClick,
    lockTouchScroll = false,
}) {
    const [internalClicker, setInternalClicker] = useState(true);
    const clickerEnabled = clickerProp ?? internalClicker;
    const toggleClicker = onToggleClicker ?? (() => setInternalClicker((v) => !v));

    const [internalBacklight, setInternalBacklight] = useState(initialBacklight);
    const backlightOn = backlightProp ?? internalBacklight;
    const toggleBacklight = onToggleBacklight ?? (() => setInternalBacklight((b) => !b));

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
    const [shuffleOn, setShuffleOn] = useState(false);
    const [showcaseIdx, setShowcaseIdx] = useState(0);
    const [navTransition, setNavTransition] = useState({ dir: 'none', tick: 0 });
    const [classicThemeOverride, setClassicThemeOverride] = useState(null);
    const [themeSheetIdx, setThemeSheetIdx] = useState(null);
    const [coverFlowFlipped, setCoverFlowFlipped] = useState(false);

    useEffect(() => {
        setClassicThemeOverride(null);
    }, [faceplateColor, clickwheelColor]);

    const activeFaceplateColor =
        classicThemeOverride === 'silver'
            ? 'silver'
            : classicThemeOverride === 'black' || classicThemeOverride === 'u2'
                ? 'black'
                : faceplateColor;
    const activeClickwheelColor =
        classicThemeOverride === 'u2'
            ? 'red'
            : classicThemeOverride === 'silver'
                ? 'silver'
                : classicThemeOverride === 'black'
                    ? 'black'
                    : clickwheelColor;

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

    // Auto-cycle Classic 6G/7G split-screen album artwork smoothly like real iPod OS
    useEffect(() => {
        if (!isClassicColor) return;
        const cycleTimer = window.setInterval(() => {
            setShowcaseIdx((prev) => (prev + 1) % SIM_SHOWCASE_COVERS.length);
        }, 3500);
        return () => window.clearInterval(cycleTimer);
    }, [isClassicColor]);

    // Advance playback clock smoothly every second while playing
    useEffect(() => {
        if (!playing || readOnly) return;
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
    }, [playing, readOnly, trackIdx, activeTrack.durationSec, shuffleOn]);

    const customCap = getStorageLabel(storageOption);
    const customBat = getBatteryLabel(batteryOption);

    const getScreenConfig = (screenId) => {
        const homeTitle = isMini ? 'iPod mini' : 'iPod';
        switch (screenId) {
            case 'menu':
                return {
                    title: homeTitle,
                    splitPreview: true,
                    items: isMini
                        ? [
                            { label: 'Music', arrow: true, action: () => pushScreen('music') },
                            { label: 'Playlists', arrow: true, action: () => pushScreen('playlists') },
                            { label: 'Settings', arrow: true, action: () => pushScreen('settings') },
                            { label: 'About', arrow: true, action: () => pushScreen('about') },
                            { label: 'Now Playing', arrow: true, action: () => pushScreen('nowPlaying') },
                        ]
                        : isClassicColor
                            ? [
                                { label: 'Music', arrow: true, action: () => pushScreen('music') },
                                { label: 'Videos', arrow: true, action: () => pushScreen('videos') },
                                { label: 'Photos', arrow: true, action: () => pushScreen('photos') },
                                { label: 'Podcasts', arrow: true, action: () => pushScreen('podcasts') },
                                { label: 'Extras', arrow: true, action: () => pushScreen('extras') },
                                { label: 'Settings', arrow: true, action: () => pushScreen('settings') },
                                {
                                    label: 'Shuffle Songs',
                                    arrow: false,
                                    action: () => {
                                        setShuffleOn(true);
                                        setPlaying(true);
                                        setTrackIdx((i) => (i + 1) % SIM_TRACKS.length);
                                        pushScreen('nowPlaying');
                                    },
                                },
                                { label: 'Now Playing', arrow: true, action: () => pushScreen('nowPlaying') },
                            ]
                            : is3G
                                ? [
                                    { label: 'Playlists', arrow: true, action: () => pushScreen('playlists') },
                                    { label: 'Browse', arrow: true, action: () => pushScreen('browse') },
                                    { label: 'Extras', arrow: true, action: () => pushScreen('extras') },
                                    { label: 'Settings', arrow: true, action: () => pushScreen('settings') },
                                    {
                                        label: 'Backlight',
                                        arrow: false,
                                        action: () => toggleBacklight(),
                                    },
                                ]
                                : [
                                    { label: 'Music', arrow: true, action: () => pushScreen('music') },
                                    { label: 'Extras', arrow: true, action: () => pushScreen('extras') },
                                    { label: 'Settings', arrow: true, action: () => pushScreen('settings') },
                                    {
                                        label: 'Shuffle Songs',
                                        arrow: false,
                                        action: () => {
                                            setShuffleOn(true);
                                            setPlaying(true);
                                            setTrackIdx((i) => (i + 1) % SIM_TRACKS.length);
                                            pushScreen('nowPlaying');
                                        },
                                    },
                                    {
                                        label: 'Backlight',
                                        arrow: false,
                                        action: () => toggleBacklight(),
                                    },
                                    { label: 'Now Playing', arrow: true, action: () => pushScreen('nowPlaying') },
                                ],
                };
            case 'browse':
                return {
                    title: 'Browse',
                    splitPreview: false,
                    items: [
                        { label: 'Artists', arrow: true, action: () => pushScreen('artists') },
                        { label: 'Songs', arrow: true, action: () => pushScreen('songs') },
                        { label: 'Playlists', arrow: true, action: () => pushScreen('playlists') },
                    ],
                };
            case 'videos':
                return {
                    title: 'Videos',
                    splitPreview: isClassicColor,
                    items: [
                        { label: 'Music Videos', arrow: true, action: () => pushScreen('songs') },
                        { label: 'Video Playlists', arrow: true, action: () => pushScreen('playlists') },
                    ],
                };
            case 'photos':
                return {
                    title: 'Photos',
                    splitPreview: isClassicColor,
                    items: SIM_SHOWCASE_COVERS.map((c) => ({
                        label: c.album,
                        arrow: false,
                        action: () => playTrackAt(c.trackIdx),
                    })),
                };
            case 'podcasts':
                return {
                    title: 'Podcasts',
                    splitPreview: isClassicColor,
                    items: [
                        { label: 'iPod Mongolia', arrow: true, action: () => playTrackAt(0) },
                        { label: 'Modding Guide', arrow: true, action: () => playTrackAt(4) },
                    ],
                };
            case 'extras':
                return {
                    title: 'Extras',
                    splitPreview: isClassicColor,
                    items: [
                        ...(isClassicColor
                            ? [{ label: 'Games', arrow: true, action: () => pushScreen('games') }]
                            : []),
                        { label: 'About', arrow: true, action: () => pushScreen('about') },
                    ],
                };
            case 'music':
                return {
                    title: 'Music',
                    splitPreview: true,
                    items: [
                        ...(isClassicColor
                            ? [{ label: 'Cover Flow', arrow: true, action: () => pushScreen('coverFlow') }]
                            : []),
                        { label: 'Playlists', arrow: true, action: () => pushScreen('playlists') },
                        { label: 'Artists', arrow: true, action: () => pushScreen('artists') },
                        { label: 'Albums', arrow: true, action: () => pushScreen('albums') },
                        { label: 'Songs', arrow: true, action: () => pushScreen('songs') },
                        { label: 'Now Playing', arrow: true, action: () => pushScreen('nowPlaying') },
                    ],
                };
            case 'albums':
                return {
                    title: 'Albums',
                    splitPreview: isClassicColor,
                    items: SIM_SHOWCASE_COVERS.map((c) => ({
                        label: c.album,
                        arrow: true,
                        action: () => playTrackAt(c.trackIdx),
                    })),
                };
            case 'coverFlow':
                return {
                    title: 'Cover Flow',
                    splitPreview: false,
                    items: SIM_SHOWCASE_COVERS.map((c) => ({
                        label: c.album,
                        action: () => playTrackAt(c.trackIdx),
                    })),
                };
            case 'playlists':
                return {
                    title: 'Playlists',
                    splitPreview: true,
                    items: [
                        { label: 'Классик Поп & Рок', arrow: true, action: () => playTrackAt(0) },
                        { label: 'Монгол Хип Хоп', arrow: true, action: () => playTrackAt(3) },
                        { label: 'Инди & Тайван', arrow: true, action: () => playTrackAt(2) },
                    ],
                };
            case 'artists':
                return {
                    title: 'Artists',
                    splitPreview: true,
                    items: [
                        { label: 'Camerton', arrow: true, action: () => playTrackAt(0) },
                        { label: 'Харанга', arrow: true, action: () => playTrackAt(1) },
                        { label: 'The Lemons', arrow: true, action: () => playTrackAt(2) },
                        { label: 'Opozit', arrow: true, action: () => playTrackAt(3) },
                        { label: 'Vandebo', arrow: true, action: () => playTrackAt(4) },
                        { label: 'Ginjin', arrow: true, action: () => playTrackAt(5) },
                        { label: 'Bold', arrow: true, action: () => playTrackAt(6) },
                        { label: 'Tenuun', arrow: true, action: () => playTrackAt(7) },
                    ],
                };
            case 'songs':
                return {
                    title: 'Songs',
                    splitPreview: isClassicColor,
                    items: SIM_TRACKS.map((t, idx) => ({
                        label: t.title,
                        arrow: false,
                        action: () => playTrackAt(idx),
                    })),
                };
            case 'games':
                return {
                    title: 'Games',
                    splitPreview: isClassicColor,
                    items: [
                        { label: 'Brick', arrow: true, action: () => pushScreen('brick') },
                    ],
                };
            case 'brick':
                return {
                    title: 'Brick',
                    splitPreview: false,
                    items: [],
                };
            case 'settings':
                return {
                    title: 'Settings',
                    splitPreview: isClassicColor,
                    items: [
                        ...(isClassicColor
                            ? [
                                {
                                    label: 'Device Theme',
                                    value:
                                        classicThemeOverride === 'u2'
                                            ? 'U2'
                                            : activeFaceplateColor === 'silver'
                                                ? 'Silver'
                                                : 'Black',
                                    arrow: true,
                                    action: () => setThemeSheetIdx(0),
                                },
                            ]
                            : []),
                        {
                            label: 'Backlight',
                            value: backlightOn ? 'On' : 'Off',
                            action: () => toggleBacklight(),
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
                    splitPreview: false,
                    items: [
                        { label: 'Model', value: activeModelMeta.shortName },
                        {
                            label: 'Capacity',
                            value: isClassicColor && customCap ? customCap : activeModelMeta.stockCapacity,
                        },
                        {
                            label: 'Battery',
                            value: isClassicColor && customBat ? customBat : activeModelMeta.stockBattery,
                        },
                        { label: 'DAC', value: activeModelMeta.dac.split(' ')[0] },
                        {
                            label: 'Songs',
                            value:
                                isClassicColor && (storageOption === 'sd_256' || storageOption === 'sd_512')
                                    ? '25,000+'
                                    : '1,420',
                        },
                        ...(isClassicColor && backplateName
                            ? [{ label: 'Back', value: backplateName.split('(')[0].trim() }]
                            : []),
                    ],
                };
            default:
                return { title: homeTitle, splitPreview: false, items: [] };
        }
    };

    const pushScreen = (screen) => {
        setNavTransition((t) => ({ dir: 'forward', tick: t.tick + 1 }));
        setNavStack((prev) => [...prev, { screen, selectedIdx: 0 }]);
    };

    const goBack = () => {
        triggerClick('press');
        if (themeSheetIdx !== null) {
            setThemeSheetIdx(null);
            return;
        }
        if (currentView.screen === 'coverFlow' && coverFlowFlipped) {
            setCoverFlowFlipped(false);
            return;
        }
        setCoverFlowFlipped(false);
        setNavStack((prev) => {
            if (prev.length <= 1) return prev;
            setNavTransition((t) => ({ dir: 'back', tick: t.tick + 1 }));
            return prev.slice(0, -1);
        });
    };

    const THEME_SHEET_OPTIONS = [
        { id: 'silver', label: 'Silver' },
        { id: 'black', label: 'Black' },
        { id: 'u2', label: 'U2 Edition' },
        { id: 'cancel', label: 'Cancel' },
    ];

    const applyThemeSheetOption = (idx) => {
        const opt = THEME_SHEET_OPTIONS[idx];
        if (!opt) return;
        if (opt.id !== 'cancel') {
            setClassicThemeOverride(opt.id);
        }
        setThemeSheetIdx(null);
    };

    const playTrackAt = (idx) => {
        setTrackIdx(idx);
        setElapsedSec(SIM_TRACKS[idx].initialSec);
        setPlaying(true);
        setNavStack((prev) => {
            if (prev[prev.length - 1].screen === 'nowPlaying') return prev;
            setNavTransition((t) => ({ dir: 'forward', tick: t.tick + 1 }));
            return [...prev, { screen: 'nowPlaying', selectedIdx: 0 }];
        });
    };

    const stepList = useCallback((delta) => {
        if (themeSheetIdx !== null) {
            setThemeSheetIdx((prev) =>
                prev === null ? 0 : Math.max(0, Math.min(3, prev + delta))
            );
            return;
        }
        if (currentView.screen === 'brick') {
            window.dispatchEvent(
                new CustomEvent(delta > 0 ? 'ipod-wheel-forward' : 'ipod-wheel-backward')
            );
            return;
        }
        const listLengths = {
            menu: isMini ? 5 : isClassicColor ? 8 : is3G ? 5 : 6,
            music: isClassicColor ? 6 : 5,
            browse: 3,
            videos: 2,
            photos: SIM_SHOWCASE_COVERS.length,
            podcasts: 2,
            extras: isClassicColor ? 2 : 1,
            coverFlow: SIM_SHOWCASE_COVERS.length,
            playlists: 3,
            artists: 8,
            albums: SIM_SHOWCASE_COVERS.length,
            games: 1,
            brick: 0,
            songs: SIM_TRACKS.length,
            settings: isClassicColor ? 5 : 4,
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
    }, [isMini, isClassicColor, is3G, currentView.screen, themeSheetIdx]);

    const handleSelectPress = () => {
        triggerClick('press');
        if (themeSheetIdx !== null) {
            applyThemeSheetOption(themeSheetIdx);
            return;
        }
        if (currentView.screen === 'brick') {
            window.dispatchEvent(new CustomEvent('ipod-wheel-select'));
            return;
        }
        if (currentView.screen === 'nowPlaying') {
            const next = (trackIdx + 1) % SIM_TRACKS.length;
            setTrackIdx(next);
            setElapsedSec(SIM_TRACKS[next].initialSec);
            return;
        }
        const cfg = getScreenConfig(currentView.screen);
        const clampedIdx = Math.min(currentView.selectedIdx, Math.max(0, cfg.items.length - 1));
        const item = cfg.items[clampedIdx];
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
        if (!onChassisClick || readOnly) return;
        if (e.target.closest('button') || e.target.closest('[data-ipod-interactive="true"]')) {
            return;
        }
        triggerClick('press');
        onChassisClick();
    };

    const screenConfig = getScreenConfig(currentView.screen);
    const activeListIdx = Math.min(
        currentView.selectedIdx,
        Math.max(0, screenConfig.items.length - 1)
    );
    const maxVisibleRows = isMini ? 5 : isClassicColor ? 8 : 6;
    const windowStart = Math.max(
        0,
        Math.min(
            Math.max(0, screenConfig.items.length - maxVisibleRows),
            activeListIdx - Math.floor(maxVisibleRows / 2)
        )
    );
    const visibleItems = screenConfig.items.slice(windowStart, windowStart + maxVisibleRows);
    const progressPct = Math.min(100, Math.max(2, (elapsedSec / activeTrack.durationSec) * 100));

    // Authentic Monochrome UI palette matching Apple iPod 3G / 4G / Mini (Backlight ON vs OFF)
    const monoInk = backlightOn ? '#262d57' : '#2d3027';
    const monoLcdBg = !backlightOn
        ? 'linear-gradient(180deg, #e1e3d6 0%, #d4d6c8 100%)'
        : 'linear-gradient(180deg, #e1e8f5 0%, #cdd9ee 100%)';
    const monoActiveBg = backlightOn
        ? 'linear-gradient(180deg, #394285 0%, #2d356e 100%)'
        : 'linear-gradient(180deg, #43463b 0%, #373a30 100%)';
    const monoActiveInk = backlightOn ? '#f4f7ff' : '#e1e3d6';
    const monoLcdGridBg =
        'radial-gradient(rgba(255,255,255,0.16) 0.65px, transparent 0.65px), radial-gradient(rgba(0,0,0,0.16) 0.65px, transparent 0.65px)';
    const showMonoScrollbar = screenConfig.items.length > maxVisibleRows;
    const monoScrollRatio = screenConfig.items.length > 1
        ? activeListIdx / Math.max(1, screenConfig.items.length - 1)
        : 0;

    // Canonical base sizes scaled smoothly so typography & sprites stay sharp at every size
    const baseW = isMini ? 216 : isClassicColor ? 268 : 262;
    const baseH = isMini ? 383 : 441;
    const scaleFactor = size === 'shelf' ? 0.56 : size === 'compact' ? 0.8 : 1;
    const outerW = Math.round(baseW * scaleFactor);
    const outerH = Math.round(baseH * scaleFactor);

    const chassisRadius = isMini
        ? '1.5px'
        : isClassicColor
            ? '8.62% / 5.24%'
            : '9.21% / 5.48%';

    const use3DTilt = !flat && isClassicColor;
    const isLightBg = theme === 'light';
    const outerShadow = isLightBg
        ? '0 22px 44px -14px rgba(0,0,0,0.18), 0 6px 14px -4px rgba(0,0,0,0.08)'
        : '0 24px 48px -12px rgba(0,0,0,0.48)';

    let frontBackground = getFaceplateGradient(activeFaceplateColor);
    let frontBoxShadow =
        activeFaceplateColor === 'silver'
            ? `inset 0 0 22px rgba(85,85,85,0.68), 0 0 0 1px rgba(0,0,0,0.08), ${outerShadow}`
            : activeFaceplateColor === 'gold' || activeFaceplateColor === 'yellow'
                ? `inset 0 1.5px 2px rgba(255,255,255,0.65), inset 0 -18px 26px rgba(0,0,0,0.22), inset 12px 0 20px rgba(0,0,0,0.12), inset -12px 0 20px rgba(0,0,0,0.12), 0 0 0 1px ${isLightBg ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.22)'}, ${outerShadow}`
                : `inset 0 1.5px 2px rgba(255,255,255,0.2), inset 0 -18px 26px rgba(0,0,0,0.45), inset 12px 0 20px rgba(0,0,0,0.32), inset -12px 0 20px rgba(0,0,0,0.32), 0 0 0 1px rgba(255,255,255,0.1), ${outerShadow}`;

    if (is4G || is3G) {
        frontBackground = 'linear-gradient(199deg, #fbfbfa 0%, #f3f2ef 100%)';
        frontBoxShadow =
            `inset 0 0 0 2px rgba(255,255,255,0.95), inset 10px 0 16px rgba(0,0,0,0.045), inset -10px 0 16px rgba(0,0,0,0.045), inset 0 -12px 18px rgba(0,0,0,0.06), inset 0 6px 12px rgba(255,255,255,0.9), 0 0 0 1px rgba(0,0,0,0.07), ${outerShadow}`;
    } else if (isMini) {
        frontBackground = miniColorObj.hex;
        frontBoxShadow =
            `inset 0 1.5px 1px rgba(255,255,255,0.75), inset 0 -1.5px 2px rgba(0,0,0,0.18), 0 0 0 1px rgba(0,0,0,0.08), ${outerShadow}`;
    }

    const screenWindowStyle = isMini
        ? { top: '7.03%', left: '15.91%', width: '68.18%', height: '31.12%', borderRadius: '4px' }
        : is3G || is4G
            ? { top: '6.33%', left: '16.26%', width: '67.75%', height: '32.59%', borderRadius: '6px' }
            : { top: '5.55%', left: '9.39%', width: '81.13%', height: '37.0%', borderRadius: '5px' };

    const wheelStyle = isMini
        ? {
            width: '75.58%',
            top: '67.3%',
            background: 'radial-gradient(circle at 35% 30%, #f5f6f7 0%, #ebeded 58%, #dfe2e3 100%)',
            boxShadow:
                'inset 0 1.5px 2px rgba(255,255,255,0.95), inset 0 -2px 4px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.16), 0 1px 0 rgba(255,255,255,0.35)',
        }
        : is3G
            ? {
                width: '64.77%',
                top: '75.1%',
                background: 'radial-gradient(circle at 32% 28%, #fafaf8 0%, #f3f3f0 62%, #eaeae6 100%)',
                boxShadow:
                    'inset 0 2px 5px rgba(0,0,0,0.095), inset 0 -1.5px 3px rgba(255,255,255,0.95), 0 0 0 1px rgba(0,0,0,0.065), 0 1px 0 rgba(255,255,255,0.9)',
            }
            : is4G
                ? {
                    width: '69.37%',
                    top: '68.76%',
                    background: 'radial-gradient(circle at 35% 30%, #f0f1f2 0%, #e6e8e9 60%, #dcdfe1 100%)',
                    boxShadow:
                        'inset 0 1.5px 2px rgba(255,255,255,0.9), inset 0 -2px 4px rgba(0,0,0,0.09), 0 0 0 1px rgba(0,0,0,0.085), 0 1px 0 rgba(255,255,255,0.85)',
                }
                : {
                    width: '60.3%',
                    top: '72.86%',
                    backgroundColor:
                        activeClickwheelColor === 'silver'
                            ? '#ffffff'
                            : activeClickwheelColor === 'red'
                                ? '#de2029'
                                : '#222225',
                    boxShadow:
                        activeClickwheelColor === 'silver'
                            ? '0 0 0 1px #b9b9b9'
                            : 'inset 0 1px 2px rgba(255,255,255,0.12), inset 0 -2px 5px rgba(0,0,0,0.45), 0 0 0 1px rgba(0,0,0,0.45)',
                };

    // Classic 6G split-screen right showcase data
    const selectedMenuLabel =
        screenConfig.items[activeListIdx]?.label || 'Music';

    return (
        <div
            className={`relative ${size === 'shelf' ? 'my-0' : 'my-1'} flex items-center justify-center select-none ${
                readOnly ? 'pointer-events-none' : ''
            }`}
            style={{
                width: outerW,
                height: outerH,
                perspective: '1200px',
                touchAction: lockTouchScroll ? 'none' : undefined,
            }}
        >
            <div
                onClick={handleShellClick}
                className={`relative transition-transform duration-500 ease-out ${
                    onChassisClick && !readOnly ? 'cursor-pointer' : ''
                }`}
                style={{
                    width: baseW,
                    height: baseH,
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    transformOrigin: 'top left',
                    transformStyle: use3DTilt ? 'preserve-3d' : undefined,
                    transform: use3DTilt
                        ? `scale(${scaleFactor}) rotateY(-15deg) rotateX(6deg) rotate(0.6deg)`
                        : flat
                            ? `scale(${scaleFactor})`
                            : `scale(${scaleFactor}) rotate(-1deg)`,
                }}
                title={onChassisClick && !readOnly ? 'Их бие дээр дарж дараагийн загварыг үзнэ үү' : undefined}
            >
                {/* Extruded Machined Aluminum Sidewall ONLY when Classic 3D tilt is active */}
                {use3DTilt && (
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 pointer-events-none transition-all duration-300"
                        style={{
                            borderRadius: chassisRadius,
                            background: getEdgeGradient(activeFaceplateColor),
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
                    {/* Mini Cylindrical Curved Side Highlights + Bead-Blasted Grain */}
                    {isMini && (
                        <>
                            <div
                                aria-hidden="true"
                                className="absolute inset-0 pointer-events-none"
                                style={{
                                    borderRadius: chassisRadius,
                                    background:
                                        'linear-gradient(90deg, rgba(0,0,0,0.17) 0%, rgba(255,255,255,0.28) 5.5%, rgba(0,0,0,0.06) 12.5%, transparent 20%, transparent 80%, rgba(0,0,0,0.05) 87.5%, rgba(255,255,255,0.22) 94.5%, rgba(0,0,0,0.19) 100%)',
                                }}
                            />
                            <div
                                aria-hidden="true"
                                className="absolute inset-0 pointer-events-none opacity-[0.06] mix-blend-overlay"
                                style={{
                                    borderRadius: chassisRadius,
                                    backgroundImage: ALUMINUM_NOISE_BG,
                                }}
                            />
                        </>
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
                            padding: 0,
                            background: isClassicColor
                                ? backlightOn
                                    ? '#ffffff'
                                    : '#43464c'
                                : monoLcdBg,
                            color: isClassicColor ? '#111113' : monoInk,
                            boxShadow: isClassicColor
                                ? 'inset 0 1px 3px rgba(0,0,0,0.35)'
                                : isMini
                                    ? `0 0 0 1.25px ${miniColorObj.ring}, inset 0 2px 5px rgba(0,0,0,0.22)`
                                    : '0 0 0 1.25px rgba(34,38,48,0.62), inset 0 2px 5px rgba(0,0,0,0.22)',
                            fontFamily: isClassicColor
                                ? '"Helvetica Neue", -apple-system, BlinkMacSystemFont, sans-serif'
                                : '"ChicagoFLF", "Manrope", "Helvetica Neue", sans-serif',
                            WebkitFontSmoothing: isClassicColor ? undefined : 'none',
                            fontSmooth: isClassicColor ? undefined : 'never',
                        }}
                    >
                        {isClassicColor ? (
                            /* =================================================
                               AUTHENTIC iPOD CLASSIC 6G/7G COLOR SPLIT SCREEN
                               ================================================= */
                            currentView.screen !== 'nowPlaying' && currentView.screen !== 'coverFlow' && screenConfig.splitPreview ? (
                                /* Full-Height 50/50 Split Screen: Chrome bar stays strictly in Left 50% */
                                <div
                                    key={`${currentView.screen}-${navTransition.tick}`}
                                    className={`flex-1 flex overflow-hidden bg-white ${
                                        navTransition.dir === 'forward'
                                            ? 'ipod-slide-forward'
                                            : navTransition.dir === 'back'
                                                ? 'ipod-slide-back'
                                                : ''
                                    }`}
                                >
                                    <div className="w-1/2 flex flex-col border-r border-[#c8cdd4] overflow-hidden">
                                        <div
                                            className="h-[19px] px-1.5 flex items-center justify-between border-b border-[#7995a3] text-[8.5px] font-bold text-[#1d1d1f] shrink-0"
                                            style={{ background: 'linear-gradient(180deg, #feffff 0%, #b1b6b9 100%)' }}
                                        >
                                            <div className="flex items-center gap-1 min-w-0">
                                                <span className="truncate">{screenConfig.title}</span>
                                                {lcdReplaced && (
                                                    <span className="px-0.5 py-[0.5px] rounded-[2px] bg-[#0071e3] text-white text-[5.5px] font-mono uppercase leading-none">
                                                        LCD
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                {playing ? (
                                                    <svg width="8" height="9" viewBox="0 0 8 9" aria-hidden="true">
                                                        <defs>
                                                            <linearGradient id="ipodAquaPlay" x1="0" y1="0" x2="0" y2="1">
                                                                <stop offset="0%" stopColor="#65b8ff" />
                                                                <stop offset="100%" stopColor="#165ab5" />
                                                            </linearGradient>
                                                        </defs>
                                                        <polygon
                                                            points="1,0.8 7.2,4.5 1,8.2"
                                                            fill="url(#ipodAquaPlay)"
                                                            stroke="#1e3a5f"
                                                            strokeWidth="0.7"
                                                        />
                                                    </svg>
                                                ) : (
                                                    <span className="text-[6.5px] text-[#3a3d42]">❚❚</span>
                                                )}
                                                <div className="flex items-center">
                                                    <div
                                                        className="w-[15px] h-[8.5px] border border-[#626262] rounded-[0.5px] p-[0.5px] flex"
                                                        style={{
                                                            background:
                                                                '#54585b linear-gradient(180deg, transparent 25%, rgba(255,255,255,0.5) 65%)',
                                                        }}
                                                    >
                                                        <div
                                                            className="h-full w-[88%]"
                                                            style={{
                                                                background:
                                                                    '#A5E07F linear-gradient(180deg, transparent 10%, rgba(255,255,255,0.5) 20%, rgba(255,255,255,0.5) 35%, transparent 40%, rgba(0,0,0,0.2) 55%, rgba(0,0,0,0.3) 65%, rgba(0,0,0,0.4) 80%)',
                                                            }}
                                                        />
                                                    </div>
                                                    <div className="w-[1.5px] h-[3.5px] bg-[#c4c4c4] border border-[#626262] border-l-0 rounded-r-[1px]" />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex-1 flex flex-col py-0 overflow-hidden">
                                            {visibleItems.map((item, idx) => {
                                                const actualIdx = windowStart + idx;
                                                const isSelected = actualIdx === activeListIdx;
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
                                                        className={`w-full h-[18px] px-2 flex items-center justify-between text-left text-[9.5px] font-bold tracking-[-0.01em] cursor-pointer focus:outline-none ${
                                                            isSelected
                                                                ? 'bg-gradient-to-b from-[#5ca9fa] via-[#2479e2] to-[#135ec4] text-white border-y border-[#1050a8]/60'
                                                                : 'text-[#0a0a0c] hover:bg-black/[0.03]'
                                                        }`}
                                                    >
                                                        <span className="truncate pr-1">{item.label}</span>
                                                        <span className="shrink-0 flex items-center gap-1">
                                                            {item.value && (
                                                                <span
                                                                    className={`text-[8px] font-semibold ${
                                                                        isSelected ? 'text-white/95' : 'text-[#6e6e73]'
                                                                    }`}
                                                                >
                                                                    {item.value}
                                                                </span>
                                                            )}
                                                            {isSelected && item.arrow && (
                                                                <svg
                                                                    width="6.5"
                                                                    height="9.5"
                                                                    viewBox="0 0 7 10"
                                                                    fill="none"
                                                                    stroke="#ffffff"
                                                                    strokeWidth="2.1"
                                                                    strokeLinecap="square"
                                                                    strokeLinejoin="miter"
                                                                    className="shrink-0"
                                                                >
                                                                    <polyline points="1.5,1.5 5.2,5 1.5,8.5" />
                                                                </svg>
                                                            )}
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Right 50%: Full-Height Moving Ken Burns Album Artwork & Context Showcase */}
                                    {(() => {
                                        if (
                                            currentView.screen === 'games' ||
                                            selectedMenuLabel === 'Extras' ||
                                            selectedMenuLabel === 'Games' ||
                                            selectedMenuLabel === 'Brick'
                                        ) {
                                            return (
                                                <div className="w-1/2 h-full bg-gradient-to-b from-[#40a2f7] to-[#8dccfe] flex flex-col items-center justify-between p-2.5 relative overflow-hidden shadow-[inset_4px_0_10px_rgba(0,0,0,0.22)]">
                                                    <div className="w-full space-y-1 pt-2">
                                                        {[
                                                            'from-[#ffc4c4] to-[#ef1a1a]',
                                                            'from-[#ffcaa1] to-[#ff781e]',
                                                            'from-[#fef2bd] to-[#f0c31f]',
                                                            'from-[#a7ffd1] to-[#17c870]',
                                                        ].map((g) => (
                                                            <div key={g} className="grid grid-cols-4 gap-1">
                                                                {[0, 1, 2, 3].map((k) => (
                                                                    <div
                                                                        key={k}
                                                                        className={`h-[6px] rounded-[1px] bg-gradient-to-b ${g} border border-black/20`}
                                                                    />
                                                                ))}
                                                            </div>
                                                        ))}
                                                    </div>
                                                    <div className="w-[10px] h-[10px] rounded-full bg-radial from-white via-[#cbd5e1] to-[#475569] shadow-md" />
                                                    <div className="w-[38px] h-[5px] rounded-full bg-gradient-to-b from-[#f8fafc] via-[#cbd5e1] to-[#64748b] border border-black/40 mb-1" />
                                                </div>
                                            );
                                        }

                                        if (currentView.screen === 'settings' || selectedMenuLabel === 'Settings') {
                                            const freeGbMap = {
                                                sd_32: '28 GB Free',
                                                sd_64: '56 GB Free',
                                                sd_128: '114 GB Free',
                                                sd_256: '232 GB Free',
                                                sd_512: '480 GB Free',
                                            };
                                            const freeLabel = freeGbMap[storageOption] || '144 GB Free';
                                            return (
                                                <div className="w-1/2 h-full bg-[radial-gradient(circle_at_50%_28%,#57657a_0%,#343f4f_56%,#1c222c_100%)] flex flex-col items-center justify-center p-2.5 text-white relative overflow-hidden shadow-[inset_4px_0_10px_rgba(0,0,0,0.28)]">
                                                    <svg
                                                        width="36"
                                                        height="44"
                                                        viewBox="0 0 170 170"
                                                        aria-hidden="true"
                                                        className="drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
                                                    >
                                                        <defs>
                                                            <linearGradient id="ipodAppleLogo" x1="0" y1="0" x2="0" y2="1">
                                                                <stop offset="0%" stopColor="#ffffff" />
                                                                <stop offset="52%" stopColor="#e8eef7" />
                                                                <stop offset="100%" stopColor="#c4cedd" />
                                                            </linearGradient>
                                                        </defs>
                                                        <path
                                                            fill="url(#ipodAppleLogo)"
                                                            d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.13-1.9-14.34-6.08-3.69-3.03-7.61-7.8-11.77-14.31-5.04-7.9-9.18-17.07-12.42-27.51-3.24-10.44-4.86-20.14-4.86-29.11 0-10.74 2.79-19.55 8.37-26.44 5.58-6.88 12.63-10.41 21.14-10.58 4.12 0 9.07 1.28 14.84 3.84 5.77 2.57 9.48 3.88 11.13 3.94 1.35 0 5.47-1.56 12.36-4.68 6.89-3.12 12.71-4.43 17.46-3.94 12.91 1.04 22.62 6.13 29.13 15.27-11.56 7.01-17.22 16.84-16.99 29.5.23 9.85 3.83 18.02 10.79 24.51 4.48 4.21 9.69 7.01 15.63 8.4-.79 2.38-1.69 4.74-2.71 7.09zm-34.94-119.5c0 7.67-2.81 14.84-8.43 21.48-6.77 7.89-14.95 12.45-23.82 11.72-.11-.91-.17-1.87-.17-2.89 0-7.37 3.21-15.27 8.87-21.74 2.83-3.24 6.43-5.93 10.79-8.08 4.35-2.14 8.47-3.32 12.35-3.54.27 1.02.41 2.04.41 3.05z"
                                                        />
                                                    </svg>

                                                    {/* Authentic Classic Free Storage Bar */}
                                                    <div className="mt-3 w-[74px] h-[5px] rounded-full bg-black/35 border border-white/15 shadow-[inset_0_1px_2px_rgba(0,0,0,0.65)] overflow-hidden p-[0.5px]">
                                                        <div className="h-full w-[12%] rounded-full bg-gradient-to-b from-[#89c4ff] to-[#3478c6]" />
                                                    </div>
                                                    <span className="mt-1.5 text-[8.5px] font-bold tracking-[-0.01em] text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]">
                                                        {freeLabel}
                                                    </span>
                                                </div>
                                            );
                                        }

                                        if (selectedMenuLabel === 'About') {
                                            return (
                                                <div className="w-1/2 h-full bg-gradient-to-b from-[#f6f7fa] via-[#e4e8ef] to-[#cfd6e2] flex flex-col items-center justify-center p-2.5 text-[#1d1d1f] relative overflow-hidden shadow-[inset_3px_0_8px_rgba(0,0,0,0.14)]">
                                                    <div className="w-[38px] h-[60px] rounded-[4px] bg-gradient-to-b from-[#f2f3f6] to-[#c4c8d1] border border-black/25 shadow-[0_8px_16px_rgba(0,0,0,0.22)] flex flex-col items-center justify-between p-[4px]">
                                                        <div className="w-full h-[24px] rounded-[1.5px] bg-[#1c2331]" />
                                                        <div className="w-[20px] h-[20px] rounded-full bg-[#242529] flex items-center justify-center">
                                                            <div className="w-[6px] h-[6px] rounded-full bg-[#45474f]" />
                                                        </div>
                                                    </div>
                                                    <span className="mt-2 text-[8.5px] font-bold tracking-tight text-[#2c3340]">
                                                        {customCap || activeModelMeta.stockCapacity}
                                                    </span>
                                                </div>
                                            );
                                        }

                                        if (selectedMenuLabel === 'Shuffle Songs') {
                                            return (
                                                <div className="w-1/2 h-full bg-gradient-to-b from-[#2c3446] via-[#1b202d] to-[#0f121a] flex flex-col items-center justify-center p-2.5 text-white relative overflow-hidden shadow-[inset_3px_0_8px_rgba(0,0,0,0.3)]">
                                                    <svg width="40" height="30" viewBox="0 0 24 18" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                                        <polyline points="17 1 22 4.5 17 8" />
                                                        <polyline points="17 10 22 13.5 17 17" />
                                                        <path d="M2 4.5h6l8 9h6" />
                                                        <path d="M2 13.5h6l8-9h6" />
                                                    </svg>
                                                </div>
                                            );
                                        }

                                        const trackCoverIdx =
                                            currentView.screen === 'songs'
                                                ? SIM_SHOWCASE_COVERS.findIndex(
                                                    (c) => c.src === SIM_TRACKS[activeListIdx]?.coverImg
                                                )
                                                : currentView.screen === 'photos' || currentView.screen === 'albums'
                                                    ? activeListIdx % SIM_SHOWCASE_COVERS.length
                                                    : selectedMenuLabel === 'Now Playing'
                                                        ? SIM_SHOWCASE_COVERS.findIndex((c) => c.src === activeTrack.coverImg)
                                                        : (showcaseIdx + activeListIdx) % SIM_SHOWCASE_COVERS.length;
                                        const resolvedSlot = trackCoverIdx >= 0 ? trackCoverIdx : 0;

                                        return (
                                            <div className="w-1/2 h-full relative overflow-hidden bg-[#101216]">
                                                {SIM_SHOWCASE_COVERS.map((cover, cIdx) => {
                                                    const isCurrent = cIdx === resolvedSlot;
                                                    return (
                                                        <img
                                                            key={cover.src}
                                                            src={cover.src}
                                                            alt={cover.alt}
                                                            draggable={false}
                                                            className={`ipod-album-kenburns absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
                                                                isCurrent ? 'opacity-100' : 'opacity-0'
                                                            }`}
                                                        />
                                                    );
                                                })}
                                                <div
                                                    aria-hidden="true"
                                                    className="absolute inset-0 pointer-events-none shadow-[inset_4px_0_8px_rgba(0,0,0,0.28)]"
                                                />
                                            </div>
                                        );
                                    })()}
                                </div>
                            ) : (
                                /* Full-Width Chrome Header (Cover Flow, Now Playing, Songs, Settings, About) */
                                <div
                                    key={`${currentView.screen}-${navTransition.tick}`}
                                    className={`flex-1 flex flex-col overflow-hidden bg-white ${
                                        navTransition.dir === 'forward'
                                            ? 'ipod-slide-forward'
                                            : navTransition.dir === 'back'
                                                ? 'ipod-slide-back'
                                                : ''
                                    }`}
                                >
                                    <div className="relative h-[19px] px-2 flex items-center justify-between bg-gradient-to-b from-[#fafbfc] via-[#e4e7ec] to-[#cdd2d9] border-b border-[#9da3ad] text-[9px] font-bold text-[#1d1d1f] shrink-0">
                                        <div className="flex items-center gap-1 min-w-0 z-10">
                                            <span className="text-[7px] text-[#0066cc]">
                                                {playing ? '▶' : '❚❚'}
                                            </span>
                                            {lcdReplaced && (
                                                <span className="px-1 py-[0.5px] rounded-[2px] bg-[#0071e3] text-white text-[6px] font-mono uppercase leading-none">
                                                    LCD
                                                </span>
                                            )}
                                        </div>

                                        <span className="absolute inset-x-7 text-center truncate pointer-events-none">
                                            {currentView.screen === 'nowPlaying' ? 'Now Playing' : screenConfig.title}
                                        </span>

                                        <div className="flex items-center shrink-0 z-10">
                                            <div className="w-[15px] h-[8px] border border-[#52565c] rounded-[1.5px] bg-white p-[1px] flex">
                                                <div className="h-full w-[85%] rounded-[0.5px] bg-gradient-to-b from-[#82e663] via-[#3bc427] to-[#268f15]" />
                                            </div>
                                            <div className="w-[1.5px] h-[3.5px] bg-[#52565c] rounded-r-[1px]" />
                                        </div>
                                    </div>

                                    {currentView.screen === 'brick' ? (
                                        <IpodBrickGame onQuit={goBack} />
                                    ) : currentView.screen === 'coverFlow' ? (
                                        /* Authentic Apple Classic 6G/7G White-Stage 3D Cover Flow + Flip Tracklist */
                                        <div className="flex-1 flex flex-col justify-between bg-white text-[#111113] overflow-hidden select-none relative">
                                            <div
                                                className="flex-1 relative flex items-center justify-center overflow-hidden pb-2"
                                                style={{ perspective: '420px' }}
                                            >
                                                {SIM_SHOWCASE_COVERS.map((cover, cIdx) => {
                                                    const offset = cIdx - activeListIdx;
                                                    const absOffset = Math.abs(offset);
                                                    const isCenter = offset === 0;
                                                    const tx = offset * 82;
                                                    const tz = isCenter ? 0 : -28 - absOffset * 10;
                                                    const ry = offset === 0 ? 0 : offset < 0 ? 44 : -44;
                                                    const scale = isCenter ? 1 : 0.82;

                                                    return (
                                                        <button
                                                            key={cover.src}
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                triggerClick('press');
                                                                if (isCenter) {
                                                                    setCoverFlowFlipped(true);
                                                                } else {
                                                                    setCoverFlowFlipped(false);
                                                                    setNavStack((prev) => [
                                                                        ...prev.slice(0, -1),
                                                                        { ...prev[prev.length - 1], selectedIdx: cIdx },
                                                                    ]);
                                                                }
                                                            }}
                                                            className="absolute transition-all duration-300 ease-out cursor-pointer focus:outline-none"
                                                            style={{
                                                                width: '74px',
                                                                height: '74px',
                                                                zIndex: 20 - absOffset,
                                                                opacity: absOffset > 2 ? 0 : 1,
                                                                transform: `translateX(${tx}px) translateZ(${tz}px) rotateY(${ry}deg) scale(${scale})`,
                                                            }}
                                                            title={isCenter ? 'Цомгийн дуунууд харах' : cover.album}
                                                        >
                                                            <img
                                                                src={cover.src}
                                                                alt={cover.alt}
                                                                draggable={false}
                                                                className="w-full h-full object-cover border border-black/20 shadow-[0_4px_12px_rgba(0,0,0,0.18)]"
                                                            />
                                                            {/* Authentic White-Stage Reflection */}
                                                            <div
                                                                aria-hidden="true"
                                                                className="absolute left-0 right-0 top-full h-[22px] overflow-hidden opacity-35 pointer-events-none"
                                                                style={{
                                                                    transform: 'scaleY(-1)',
                                                                    maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.7), transparent)',
                                                                    WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.7), transparent)',
                                                                }}
                                                            >
                                                                <img
                                                                    src={cover.src}
                                                                    alt=""
                                                                    draggable={false}
                                                                    className="w-full h-[74px] object-cover"
                                                                />
                                                            </div>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                            <div className="px-2 pb-1.5 pt-0.5 text-center shrink-0 relative z-20 bg-white/85">
                                                <div className="text-[9.5px] font-bold text-[#111113] leading-tight truncate">
                                                    {SIM_SHOWCASE_COVERS[activeListIdx]?.album}
                                                </div>
                                                <div className="text-[8px] font-bold text-[#3f3f46] leading-tight truncate mt-0.5">
                                                    {SIM_SHOWCASE_COVERS[activeListIdx]?.artist}
                                                </div>
                                            </div>

                                            {/* In-place Flipped Album Tracklist Card (Classipod style) */}
                                            {coverFlowFlipped && (
                                                <div
                                                    className="absolute inset-0 z-30 bg-black/20 flex items-center justify-center p-3"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setCoverFlowFlipped(false);
                                                    }}
                                                >
                                                    <div
                                                        className="w-[146px] rounded-[3px] bg-white border border-black/25 shadow-[0_10px_24px_rgba(0,0,0,0.35)] overflow-hidden"
                                                        onClick={(e) => e.stopPropagation()}
                                                    >
                                                        <div className="px-2 py-1.5 bg-gradient-to-b from-[#5ca9fa] via-[#2479e2] to-[#135ec4] text-white">
                                                            <div className="text-[9px] font-bold leading-tight truncate">
                                                                {SIM_SHOWCASE_COVERS[activeListIdx]?.album}
                                                            </div>
                                                            <div className="text-[7px] font-semibold text-white/85 leading-tight truncate">
                                                                {SIM_SHOWCASE_COVERS[activeListIdx]?.artist}
                                                            </div>
                                                        </div>
                                                        <div className="divide-y divide-[#e5e7eb]">
                                                            {SIM_TRACKS.map((tr, tIdx) => ({ tr, tIdx }))
                                                                .filter(
                                                                    ({ tr, tIdx }) =>
                                                                        tr.album === SIM_SHOWCASE_COVERS[activeListIdx]?.album ||
                                                                        tIdx === SIM_SHOWCASE_COVERS[activeListIdx]?.trackIdx
                                                                )
                                                                .map(({ tr, tIdx }, rowIdx) => (
                                                                    <button
                                                                        key={tr.id}
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setCoverFlowFlipped(false);
                                                                            playTrackAt(tIdx);
                                                                        }}
                                                                        className={`w-full px-2 py-1 flex items-center justify-between text-left text-[8.5px] font-bold cursor-pointer ${
                                                                            rowIdx === 0
                                                                                ? 'bg-[#e8f2ff] text-[#0c4a9e] hover:bg-[#dcebff]'
                                                                                : 'text-[#111113] hover:bg-[#f3f4f6]'
                                                                        }`}
                                                                    >
                                                                        <span className="truncate pr-1">{tr.title}</span>
                                                                        <span className="text-[7.5px] font-mono opacity-75 shrink-0">
                                                                            {formatTime(tr.durationSec)}
                                                                        </span>
                                                                    </button>
                                                                ))}
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    ) : currentView.screen === 'nowPlaying' ? (
                                        <div className="flex-1 flex flex-col justify-between bg-gradient-to-b from-[#ffffff] to-[#eef2f8]">
                                            {/* Track Counter & Crossed-Arrows Shuffle Glyph */}
                                            <div className="px-2.5 pt-1.5 flex items-center justify-between text-[7.5px] font-semibold text-[#3f3f46]">
                                                <span>
                                                    {trackIdx + 1} of {SIM_TRACKS.length}
                                                </span>
                                                <svg
                                                    width="11"
                                                    height="9"
                                                    viewBox="0 0 16 12"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth="1.5"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    className={shuffleOn ? 'text-[#0066cc]' : 'text-[#52525b] opacity-75'}
                                                >
                                                    <polyline points="11 1 14 3.5 11 6" />
                                                    <polyline points="11 6 14 8.5 11 11" />
                                                    <path d="M2 3.5h3.5l5 5H14" />
                                                    <path d="M2 8.5h3.5l5-5H14" />
                                                </svg>
                                            </div>

                                            <div className="flex-1 px-2.5 py-1 flex items-center gap-2.5">
                                                <div
                                                    className={`w-[56px] h-[56px] rounded-[2px] bg-gradient-to-br ${activeTrack.accent} border border-black/20 shadow-[0_3px_10px_rgba(0,0,0,0.25)] shrink-0 relative overflow-hidden`}
                                                >
                                                    <img
                                                        src={activeTrack.coverImg}
                                                        alt={activeTrack.album}
                                                        draggable={false}
                                                        className="w-full h-full object-cover"
                                                    />
                                                    <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-white/25 pointer-events-none" />
                                                </div>

                                                <div className="min-w-0 flex-1 flex flex-col justify-center">
                                                    <div className="text-[10.5px] font-bold text-[#111113] leading-tight truncate">
                                                        {activeTrack.title}
                                                    </div>
                                                    <div className="text-[9px] font-medium text-[#3f3f46] leading-tight truncate mt-0.5">
                                                        {activeTrack.artist}
                                                    </div>
                                                    <div className="text-[8px] text-[#71717a] leading-tight truncate mt-0.5">
                                                        {activeTrack.album}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Classic Flat/Recessed Scrubber Track */}
                                            <div className="px-2.5 pb-2 pt-0.5">
                                                <div className="relative w-full h-[5px] bg-gradient-to-b from-[#d1d5db] to-[#eceff3] border border-[#b4bac4] overflow-hidden">
                                                    <div
                                                        className="h-full bg-gradient-to-b from-[#72baff] via-[#2686eb] to-[#1164c4] transition-all duration-300"
                                                        style={{ width: `${progressPct}%` }}
                                                    />
                                                </div>
                                                <div className="flex justify-between text-[7.5px] font-semibold text-[#3f3f46] mt-1 font-mono">
                                                    <span>{formatTime(elapsedSec)}</span>
                                                    <span>-{formatTime(activeTrack.durationSec - elapsedSec)}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex-1 flex flex-col py-0 overflow-hidden bg-white">
                                            {visibleItems.map((item, idx) => {
                                                const actualIdx = windowStart + idx;
                                                const isSelected = actualIdx === activeListIdx && currentView.screen !== 'about';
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
                                                        className={`w-full h-[18px] px-2.5 flex items-center justify-between text-left text-[9.5px] font-bold tracking-[-0.01em] cursor-pointer focus:outline-none ${
                                                            isSelected
                                                                ? 'bg-gradient-to-b from-[#5ca9fa] via-[#2479e2] to-[#135ec4] text-white border-y border-[#1050a8]/60'
                                                                : 'text-[#0a0a0c] hover:bg-black/[0.03]'
                                                        }`}
                                                    >
                                                        <span className="truncate pr-1">{item.label}</span>
                                                        <span className="shrink-0 flex items-center gap-1 text-[8.5px]">
                                                            {item.value && (
                                                                <span className={isSelected ? 'text-white/95 font-bold' : 'text-[#6e6e73] font-mono font-semibold text-[8px]'}>
                                                                    {item.value}
                                                                </span>
                                                            )}
                                                            {isSelected && item.arrow && (
                                                                <svg
                                                                    width="6.5"
                                                                    height="9.5"
                                                                    viewBox="0 0 7 10"
                                                                    fill="none"
                                                                    stroke="#ffffff"
                                                                    strokeWidth="2.1"
                                                                    strokeLinecap="square"
                                                                    strokeLinejoin="miter"
                                                                    className="shrink-0"
                                                                >
                                                                    <polyline points="1.5,1.5 5.2,5 1.5,8.5" />
                                                                </svg>
                                                            )}
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )
                        ) : (
                            /* =================================================
                               AUTHENTIC APPLE CHICAGO iPOD 4G / 3G / MINI OS
                               ================================================= */
                            <div className="flex-1 flex flex-col overflow-hidden relative">
                                {/* Top Header Bar */}
                                <div
                                    className="relative px-2 flex items-center justify-between border-b shrink-0"
                                    style={{
                                        height: isMini ? '19px' : '21px',
                                        borderColor: monoInk,
                                        boxShadow: `0 1px 0 0 ${backlightOn ? 'rgba(225,232,245,0.65)' : 'rgba(225,227,214,0.65)'}`,
                                    }}
                                >
                                    <span className="text-[7px] w-[14px] flex items-center leading-none">
                                        {playing ? '▶' : '❚❚'}
                                    </span>

                                    <span
                                        className="absolute inset-x-6 text-center truncate leading-tight tracking-[-0.01em] pointer-events-none"
                                        style={{ fontSize: isMini ? '10px' : '11px' }}
                                    >
                                        {currentView.screen === 'nowPlaying' ? 'Now Playing' : screenConfig.title}
                                    </span>

                                    {/* Crisp Apple Monochrome Battery Outline */}
                                    <div className="flex items-center shrink-0">
                                        <div
                                            className="w-[15px] h-[8px] border rounded-[1px] p-[1px] flex"
                                            style={{ borderColor: monoInk }}
                                        >
                                            <div className="h-full w-[85%]" style={{ backgroundColor: monoInk }} />
                                        </div>
                                        <div className="w-[1.5px] h-[4px]" style={{ backgroundColor: monoInk }} />
                                    </div>
                                </div>

                                {currentView.screen === 'nowPlaying' ? (
                                    <div className="flex-1 flex flex-col justify-between px-2.5 py-2">
                                        <div
                                            className="flex justify-between items-center leading-none"
                                            style={{ fontSize: isMini ? '8px' : '8.5px' }}
                                        >
                                            <span>
                                                {trackIdx + 1} of {SIM_TRACKS.length}
                                            </span>
                                            {shuffleOn && <span>SHF</span>}
                                        </div>

                                        <div className="text-center my-auto space-y-0.5 leading-snug">
                                            <div className="truncate" style={{ fontSize: isMini ? '10px' : '11.5px' }}>
                                                {activeTrack.title}
                                            </div>
                                            <div className="truncate opacity-85" style={{ fontSize: isMini ? '8.5px' : '9.5px' }}>
                                                {activeTrack.artist}
                                            </div>
                                            {!isMini && (
                                                <div className="truncate opacity-75" style={{ fontSize: '8.5px' }}>
                                                    {activeTrack.album}
                                                </div>
                                            )}
                                        </div>

                                        <div className="space-y-1">
                                            <div className="w-full h-[6px] border p-[1px]" style={{ borderColor: monoInk }}>
                                                <div
                                                    className="h-full transition-all duration-300"
                                                    style={{ width: `${progressPct}%`, backgroundColor: monoInk }}
                                                />
                                            </div>
                                            <div
                                                className="flex justify-between leading-none"
                                                style={{ fontSize: isMini ? '8px' : '8.5px' }}
                                            >
                                                <span>{formatTime(elapsedSec)}</span>
                                                <span>-{formatTime(activeTrack.durationSec - elapsedSec)}</span>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    /* Crisp List Menu matching Apple Mini / 4G / 3G LCD Hardware */
                                    <div className="flex-1 flex overflow-hidden py-[3px] px-[2px]">
                                        <div className="flex-1 flex flex-col justify-start overflow-hidden">
                                            {visibleItems.map((item, idx) => {
                                                const actualIdx = windowStart + idx;
                                                const isSelected =
                                                    actualIdx === activeListIdx && currentView.screen !== 'about';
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
                                                        className="relative w-full px-1.5 flex items-center justify-between text-left cursor-pointer leading-[1.15] focus:outline-none transition-colors"
                                                        style={{
                                                            height: `${100 / maxVisibleRows}%`,
                                                            fontSize: isMini ? '10px' : '11px',
                                                            letterSpacing: '-0.01em',
                                                            background: isSelected ? monoActiveBg : 'transparent',
                                                            color: isSelected ? monoActiveInk : monoInk,
                                                        }}
                                                    >
                                                        {isSelected && (
                                                            <span
                                                                aria-hidden="true"
                                                                className="absolute inset-0 pointer-events-none opacity-65"
                                                                style={{
                                                                    backgroundImage: monoLcdGridBg,
                                                                    backgroundSize: '2px 2px',
                                                                    backgroundPosition: '0 0, 1px 1px',
                                                                }}
                                                            />
                                                        )}
                                                        <span className="relative z-10 truncate pr-1">{item.label}</span>
                                                        <span className="relative z-10 shrink-0 flex items-center gap-1">
                                                            {item.value && (
                                                                <span style={{ fontSize: isMini ? '8.5px' : '9px', opacity: isSelected ? 0.95 : 0.8 }}>
                                                                    {item.value}
                                                                </span>
                                                            )}
                                                            {item.arrow && (
                                                                <svg
                                                                    width="6"
                                                                    height="9"
                                                                    viewBox="0 0 6 9"
                                                                    fill="none"
                                                                    stroke={isSelected ? monoActiveInk : monoInk}
                                                                    strokeWidth="1.6"
                                                                    strokeLinecap="square"
                                                                    strokeLinejoin="miter"
                                                                >
                                                                    <polyline points="1.2,1.2 4.5,4.5 1.2,7.8" />
                                                                </svg>
                                                            )}
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        {/* Scrollbar rendered ONLY when items overflow screen */}
                                        {showMonoScrollbar && (
                                            <div
                                                className="relative w-[6px] border shrink-0 mr-[1px] ml-[2px] my-[1px]"
                                                style={{ borderColor: monoInk }}
                                            >
                                                <div
                                                    className="absolute inset-x-[1px] transition-all duration-150"
                                                    style={{
                                                        height: '42%',
                                                        top: `${Math.round(3 + monoScrollRatio * 52)}%`,
                                                        backgroundColor: monoInk,
                                                        backgroundImage: monoLcdGridBg,
                                                        backgroundSize: '2px 2px',
                                                    }}
                                                />
                                            </div>
                                        )}
                                    </div>
                                )}
                                {/* Subtle Monochrome LCD Matrix Sheen */}
                                <div
                                    aria-hidden="true"
                                    className="absolute inset-0 pointer-events-none opacity-[0.04]"
                                    style={{
                                        backgroundImage:
                                            'linear-gradient(rgba(0,0,0,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.5) 1px, transparent 1px)',
                                        backgroundSize: '2px 2px',
                                    }}
                                />
                            </div>
                        )}

                        {/* Skeuomorphic Device Theme Action Sheet (ipod-classic-js) */}
                        {isClassicColor && themeSheetIdx !== null && (
                            <div
                                className="absolute inset-x-0 bottom-0 z-30 py-1.5 px-2.5 flex flex-col gap-1 border-t border-white/40 shadow-[0_-2px_10px_rgba(0,0,0,0.65)]"
                                style={{
                                    background: 'linear-gradient(180deg, #bbbcbf 0%, #626770 16%, #626770 100%)',
                                }}
                            >
                                {THEME_SHEET_OPTIONS.map((opt, idx) => {
                                    const active = idx === themeSheetIdx;
                                    const isCancel = opt.id === 'cancel';
                                    return (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                triggerClick('press');
                                                applyThemeSheetOption(idx);
                                            }}
                                            className="w-full py-[3px] rounded-[7px] text-[9px] font-bold text-center cursor-pointer focus:outline-none transition-all"
                                            style={
                                                active
                                                    ? {
                                                        background: 'linear-gradient(180deg, rgb(60, 184, 255) 0%, rgb(52, 122, 181) 100%)',
                                                        color: '#ffffff',
                                                        border: '1.5px solid #ececec',
                                                    }
                                                    : isCancel
                                                        ? {
                                                            background: 'linear-gradient(180deg, #707379 0%, #3b3f46 50%, #363c44 100%)',
                                                            color: '#ffffff',
                                                            border: '1.5px solid #3e4249',
                                                        }
                                                        : {
                                                            background: 'linear-gradient(180deg, #ffffff 0%, #cbccce 48%, #dfdfdf 100%)',
                                                            color: '#1d1d1f',
                                                            border: '1.5px solid #3e4249',
                                                        }
                                            }
                                        >
                                            {opt.label}
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {/* Diagonal Glass Specular Reflection */}
                        <div
                            aria-hidden="true"
                            className="absolute inset-0 pointer-events-none"
                            style={{
                                background:
                                    'linear-gradient(118deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.03) 34%, rgba(255,255,255,0) 35%)',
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
                                    className="w-[22.4%] aspect-square rounded-full flex items-center justify-center transition-transform active:scale-95 hover:scale-105 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]"
                                    style={{
                                        background: 'radial-gradient(circle at 30% 25%, #ffffff 0%, #f6f6f3 64%, #ebebe7 100%)',
                                        color: backlightOn ? '#ee2c08' : '#b2b2ac',
                                        textShadow: backlightOn ? '0 0 1.5px rgba(238, 44, 8, 0.45)' : 'none',
                                        filter: backlightOn ? 'drop-shadow(0 0 1.25px rgba(238, 44, 8, 0.35))' : 'none',
                                        boxShadow:
                                            '0 0 0 1px rgba(0,0,0,0.045), inset 0 1.5px 3px rgba(0,0,0,0.065), inset 0 -1.5px 2px rgba(255,255,255,0.95), 0 1px 0 rgba(255,255,255,0.9)',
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
                            touchAction: lockTouchScroll ? 'none' : 'pan-y',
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
                                            : is4G || activeClickwheelColor === 'silver'
                                                ? 'text-[#afafaf]'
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
                                            : is4G || activeClickwheelColor === 'silver'
                                                ? 'text-[#afafaf]'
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
                                            : is4G || activeClickwheelColor === 'silver'
                                                ? 'text-[#afafaf]'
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
                                            : is4G || activeClickwheelColor === 'silver'
                                                ? 'text-[#afafaf]'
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
                            className="rounded-full transition-all duration-300 active:scale-95 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]"
                            style={{
                                width: isMini ? '31.7%' : is4G ? '32.0%' : is3G ? '35.5%' : '36.74%',
                                aspectRatio: '1 / 1',
                                background: is3G
                                    ? 'linear-gradient(145deg, #fbfbfa 0%, #f2f2ef 100%)'
                                    : isMini
                                        ? 'linear-gradient(145deg, #fbfbfc 0%, #eeeff1 100%)'
                                        : is4G
                                            ? 'linear-gradient(145deg, #f1f2f2 0%, #e4e6e5 100%)'
                                            : getCenterGradient(activeFaceplateColor),
                                boxShadow: is3G
                                    ? '0 0 0 1px rgba(0,0,0,0.065), inset 0 1.5px 3px rgba(0,0,0,0.055), inset 0 -1.5px 2px rgba(255,255,255,0.95)'
                                    : isMini
                                        ? '0 0 0 1px rgba(0,0,0,0.2), inset 0 1.5px 2.5px rgba(255,255,255,0.95), inset 0 -1.5px 2.5px rgba(0,0,0,0.07)'
                                        : is4G || activeFaceplateColor === 'silver' || activeFaceplateColor === 'gold' || activeFaceplateColor === 'yellow'
                                            ? '0 0 0 1px rgba(0,0,0,0.14), inset 0 1.5px 3px rgba(0,0,0,0.08), inset 0 -1px 2px rgba(255,255,255,0.75)'
                                            : '0 0 0 1px rgba(0,0,0,0.45), inset 0 2px 6px rgba(0,0,0,0.55), inset 0 -1px 2px rgba(255,255,255,0.12)',
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
