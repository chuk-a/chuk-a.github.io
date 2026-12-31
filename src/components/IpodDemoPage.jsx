import { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { isIpodDedicatedSite } from '../utils/siteDomain';
import { InteractiveIpodDevice } from './InteractiveIpodDevice';
import { IPOD_MODELS, MINI_COLORS } from '../utils/ipodSimulatorData';
import { Shell } from './ipodjs/Shell.jsx';
import { readTrack } from './ipodAudioMeta';
import './ipod-emulator.css';

const CLASSIPOD_PLAYER = '/ipods/classipod/index.html';
const CLASSIPOD_EMU_ROOT = '/ipods/emulator/';

function probeAudioDuration(src) {
    return new Promise((resolve) => {
        const audio = new Audio();
        const finish = (val) => {
            clearTimeout(timer);
            audio.onloadedmetadata = audio.onerror = null;
            audio.removeAttribute('src');
            resolve(val);
        };
        const timer = setTimeout(() => finish(0), 8000);
        audio.preload = 'metadata';
        audio.onloadedmetadata = () => finish(Number.isFinite(audio.duration) ? audio.duration : 0);
        audio.onerror = () => finish(0);
        audio.src = src;
    });
}

const MODEL_STORY = {
    classic: {
        badge: 'Өнгөт 4:3 Дэлгэц · Аноджуулсан Хөнгөн Цагаан',
        pills: [
            { label: 'Color 4:3', tone: 'bg-[#0071e3]/10 text-[#0066cc] border-[#0071e3]/20' },
            { label: 'Custom Mod боломжтой', tone: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20' },
        ],
        highlights: [
            '2.5 инчийн өнгөт дэлгэцтэй, цомгийн зураг болон өнгөт цэсний харагдацтай.',
            'Бүхэл хөнгөн цагаан их бие — 512GB хүртэл SD карт, 2000mAh батарейгаар өргөтгөхөд хамгийн тохиромжтой.',
            'Click Wheel-ийг тойруулан гүйлгэх эсвэл MENU / дэлгэцийн мөр дээр дарж цэсийг удирдана уу.',
        ],
    },
    '4g': {
        badge: 'Анхны Click Wheel · Монохром LCD · 2004',
        pills: [
            { label: 'Wolfson WM8975', tone: 'bg-amber-500/10 text-amber-700 border-amber-500/20' },
            { label: 'Click Wheel', tone: 'bg-[#1d1d1f]/5 text-[#424245] border-[#d2d2d7]' },
        ],
        highlights: [
            'Apple анх удаа MENU, Play/Pause, Next, Prev товчлуурыг дугуй дотор нь нэгтгэсэн домогт Click Wheel загвар.',
            'Нарны гэрэлд ч тод харагддаг мөсөн тусгалтай монохром LCD дэлгэц ба Wolfson дулаан аудио чиптэй.',
            'Дээрх "Гэрэл" товч эсвэл Settings -> Backlight орж дэлгэцийн гэрэл унтрах үеийн ретро LCD өнгийг хараарай.',
        ],
    },
    '3g': {
        badge: 'Гэрэлтдэг 4 Мэдрэгч Товч · Touch Wheel · 2003',
        pills: [
            { label: 'Wolfson WM8731', tone: 'bg-amber-500/10 text-amber-700 border-amber-500/20' },
            { label: 'Red LED Touch', tone: 'bg-red-500/10 text-red-600 border-red-500/20' },
        ],
        highlights: [
            'Зөвхөн 2003 оны 3rd Gen-д л байдаг дэлгэцийн доорх 4 тусдаа мэдрэгч товчлуур — гэрэл асах үед тод улбар шар гэрэлтэнэ.',
            'Доод Touch Wheel нь ямар ч механик товчгүй цэвэр мэдрэгчтэй цагираг бөгөөд голын товчоор сонгоно.',
            'Wolfson WM8731 DAC-тай тул цуглуулагчид болон ретро хөгжим сонирхогчдын хамгийн дуртай загвар.',
        ],
    },
    mini: {
        badge: 'Компакт 51.6 × 91.4мм · Аноджуулсан Хөнгөн Цагаан',
        pills: [
            { label: 'Wolfson Audio', tone: 'bg-amber-500/10 text-amber-700 border-amber-500/20' },
            { label: 'Compact 2G', tone: 'bg-sky-500/10 text-sky-700 border-sky-500/20' },
        ],
        highlights: [
            'Тэгш өнцөгт булан болон цилиндр нум хэлбэртэй, халаасанд маш эвтэйхэн нарийхан хөнгөн цагаан их бие.',
            '2nd Gen загварын Click Wheel тэмдэглэгээ нь их биеийнхээ өнгөтэй яг ижил өнгөөр хэвлэгдсэн байдаг.',
            'Silver, Blue, Pink, Green, Gold өнгөнүүдээс сонгон дарж хэрхэн өөрчлөгдөхийг үзээрэй.',
        ],
    },
};

const CLASSIC_FINISHES = [
    { id: 'black', label: 'Black', hex: '#1d1d20' },
    { id: 'silver', label: 'Silver', hex: '#d4d4d8' },
    { id: 'red', label: 'Red', hex: '#dc2626' },
    { id: 'blue', label: 'Blue', hex: '#2563eb' },
    { id: 'gold', label: 'Gold', hex: '#d4af37' },
    { id: 'green', label: 'Green', hex: '#16a34a' },
    { id: 'purple', label: 'Purple', hex: '#9333ea' },
];

const SHELF_LINEUP = [
    {
        id: '3g',
        title: 'iPod 3G',
        subtitle: '2003 · 4 Red Touch',
        pills: [
            { text: 'Wolfson DAC', cls: 'bg-[#0071e3]/10 text-[#0066cc] border-[#0071e3]/20' },
            { text: '12V FireWire', cls: 'bg-amber-500/10 text-amber-700 border-amber-500/20' },
        ],
    },
    {
        id: '4g',
        title: 'iPod 4G',
        subtitle: '2004 · Click Wheel',
        pills: [
            { text: 'Wolfson DAC', cls: 'bg-[#0071e3]/10 text-[#0066cc] border-[#0071e3]/20' },
            { text: 'Mono LCD', cls: 'bg-[#1d1d1f]/5 text-[#424245] border-[#d2d2d7]' },
        ],
    },
    {
        id: 'mini',
        title: 'iPod Mini',
        subtitle: '2004–2005 · Aluminum',
        pills: [
            { text: 'Компакт хэмжээ', cls: 'bg-sky-500/10 text-sky-700 border-sky-500/20' },
        ],
    },
    {
        id: 'classic',
        title: 'iPod Classic',
        subtitle: '2007–2014 · Color 4:3',
        pills: [
            { text: '512GB SD Mod', cls: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20' },
            { text: '2000mAh', cls: 'bg-[#1d1d1f]/5 text-[#424245] border-[#d2d2d7]' },
        ],
    },
];

export function IpodDemoPage() {
    const [model, setModel] = useState('classic');
    const [miniColor, setMiniColor] = useState('pink');
    const [faceplateColor, setFaceplateColor] = useState('silver');
    const clickwheelColor = 'silver';
    const flat = true;
    const [backlight, setBacklight] = useState(true);
    const [clickerEnabled, setClickerEnabled] = useState(true);
    const [classicTracks, setClassicTracks] = useState([]);
    const [classicNotice, setClassicNotice] = useState('');
    const classipodShellRef = useRef(null);
    const classicFileInputRef = useRef(null);
    const classicUrlsRef = useRef(new Set());
    const classicBusyRef = useRef(false);
    const classicActiveRef = useRef(true);

    const activeMeta = IPOD_MODELS.find((m) => m.id === model) || IPOD_MODELS[0];
    const story = MODEL_STORY[model] || MODEL_STORY.classic;
    const storePath = isIpodDedicatedSite() ? '/' : '/ipod-mongolia';

    useEffect(() => {
        classicActiveRef.current = true;
        const urls = classicUrlsRef.current;
        return () => {
            classicActiveRef.current = false;
            urls.forEach((u) => URL.revokeObjectURL(u));
            urls.clear();
        };
    }, []);

    useEffect(() => {
        if (model !== 'classic') return undefined;
        const shell = classipodShellRef.current;
        if (!shell) return undefined;
        function updateSize() {
            const width = window.devicePixelRatio >= 1.5 ? 455 : 450;
            const renderedWidth = shell.getBoundingClientRect().width;
            if (!renderedWidth) return;
            shell.style.setProperty('--screen-width', `${width}px`);
            shell.style.setProperty('--scale', String(renderedWidth / width));
        }
        updateSize();
        const observer = new ResizeObserver(updateSize);
        observer.observe(shell);
        window.addEventListener('resize', updateSize);
        return () => {
            observer.disconnect();
            window.removeEventListener('resize', updateSize);
        };
    }, [model]);

    const addClassicFiles = async (files) => {
        if (classicBusyRef.current || !files?.length) return;
        classicBusyRef.current = true;
        setClassicNotice('Дууны мэдээллийг уншиж байна…');
        try {
            const additions = [];
            const ids = new Set(classicTracks.map((tr) => tr.id));
            for (const file of Array.from(files)) {
                if (!classicActiveRef.current) return;
                const id = JSON.stringify([file.name, file.size, file.lastModified]);
                if (ids.has(id) || !(/\.(mp3|wav|ogg|m4a|aac|flac|opus)$/i.test(file.name) || file.type.startsWith('audio/'))) continue;
                const src = URL.createObjectURL(file);
                classicUrlsRef.current.add(src);
                const [meta, duration] = await Promise.all([readTrack(file), probeAudioDuration(src)]);
                if (!classicActiveRef.current) return;
                if (!duration) {
                    URL.revokeObjectURL(src);
                    classicUrlsRef.current.delete(src);
                    continue;
                }
                ids.add(id);
                const cover = meta.cover
                    ? (() => {
                          const cUrl = URL.createObjectURL(meta.cover);
                          classicUrlsRef.current.add(cUrl);
                          return cUrl;
                      })()
                    : `${window.location.origin}${CLASSIPOD_EMU_ROOT}blue-sky.png`;
                additions.push({ ...meta, id, src, duration, cover, mime: meta.cover?.type || 'image/png' });
            }
            if (additions.length) {
                setClassicTracks((prev) => [...prev, ...additions]);
            }
            setClassicNotice(
                additions.length
                    ? `${additions.length} дуу нэмлээ · Music → Songs`
                    : 'Өөр аудио файл сонгоно уу.'
            );
        } finally {
            classicBusyRef.current = false;
        }
    };

    const cycleModel = () => {
        const order = IPOD_MODELS.map((m) => m.id);
        setModel((curr) => order[(order.indexOf(curr) + 1) % order.length]);
    };

    const selectShelfModel = (targetId) => {
        setModel(targetId);
        if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    useEffect(() => {
        const prevHtmlBg = document.documentElement.style.backgroundColor;
        const prevBodyBg = document.body.style.backgroundColor;
        document.documentElement.style.backgroundColor = '#ffffff';
        document.body.style.backgroundColor = '#f5f5f7';
        return () => {
            document.documentElement.style.backgroundColor = prevHtmlBg;
            document.body.style.backgroundColor = prevBodyBg;
        };
    }, []);

    return (
        <div
            className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f] pb-20 selection:bg-[#0071e3] selection:text-white"
            style={{
                fontFamily: '"Manrope", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
            }}
        >
            {/* Top Header Navigation */}
            <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-xl border-b border-[#e5e5ea]">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
                    <Link
                        to={storePath}
                        className="inline-flex items-center gap-2 text-[#424245] hover:text-[#1d1d1f] transition-colors text-xs sm:text-sm font-semibold"
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                            <path
                                d="M19 12H5M5 12L12 19M5 12L12 5"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                        <span>iPod Дэлгүүр рүү буцах</span>
                    </Link>

                    <div className="flex items-center gap-2">
                        <Link
                            to="/emulator"
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#f5f5f7] hover:bg-[#ebebf0] border border-[#d2d2d7] text-[#1d1d1f] text-xs font-semibold transition-all"
                        >
                            <span>Бүтэн дэлгэц эмулятор</span>
                        </Link>
                        <Link
                            to="/ipod"
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#1d1d1f] hover:bg-neutral-800 text-white text-xs font-semibold transition-all shadow-xs"
                        >
                            <span>Custom Modding</span>
                            <span aria-hidden="true">→</span>
                        </Link>
                    </div>
                </div>
            </header>

            {/* Clean White Hero & Studio Stage */}
            <section className="bg-white border-b border-[#e5e5ea]">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-8">
                    {/* Compact Page Title */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.38 }}
                        className="text-center max-w-2xl mx-auto mb-4 space-y-1.5"
                    >
                        <span className="inline-block px-3 py-0.5 rounded-full bg-[#f5f5f7] border border-[#e5e5ea] text-[10px] font-mono tracking-[0.2em] text-[#6e6e73] uppercase">
                            Interactive iPod Simulator
                        </span>
                        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-[-0.03em] text-[#1d1d1f] leading-[1.15]">
                            iPod Загваруудыг Туршиж Үзэх
                        </h1>
                        <p className="text-xs sm:text-sm text-[#6e6e73] leading-relaxed">
                            <strong className="text-[#1d1d1f]">Classic</strong>,{' '}
                            <strong className="text-[#1d1d1f]">4th Gen</strong>,{' '}
                            <strong className="text-[#1d1d1f]">3rd Gen</strong> болон{' '}
                            <strong className="text-[#1d1d1f]">iPod Mini</strong> — их бие эсвэл доороос сонгоод бодитоор удирдаарай.
                        </p>
                    </motion.div>

                    {/* Generation Selector Bar */}
                    <div className="flex flex-wrap justify-center gap-2 mb-5">
                        {IPOD_MODELS.map((m) => {
                            const isActive = model === m.id;
                            return (
                                <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => setModel(m.id)}
                                    className={`px-4 py-2 rounded-2xl border text-left transition-all cursor-pointer ${
                                        isActive
                                            ? 'bg-[#1d1d1f] border-[#1d1d1f] text-white shadow-[0_6px_18px_-4px_rgba(0,0,0,0.28)]'
                                            : 'bg-[#f5f5f7] border-[#e5e5ea] text-[#424245] hover:bg-[#ebebf0] hover:text-[#1d1d1f]'
                                    }`}
                                >
                                    <div className="text-xs font-bold">{m.name}</div>
                                    <div className={`text-[10px] font-mono ${isActive ? 'text-white/70' : 'text-[#6e6e73]'}`}>
                                        {m.year}
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {/* Centered Seamless Studio Simulator */}
                    <div className="space-y-8">
                        <div className="flex flex-col items-center">
                            <div className="w-full max-w-lg mx-auto py-2 flex flex-col items-center">
                                <div className="mb-5 flex flex-wrap items-center justify-center gap-2">
                                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                                        {model === 'classic' ? (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => classicFileInputRef.current?.click()}
                                                    className="bg-[#1d1d1f] hover:bg-[#0071e3] text-[10px] font-mono px-3 py-1 rounded-full text-white font-semibold transition-colors cursor-pointer"
                                                >
                                                    + Дуу нэмэх
                                                </button>
                                                <Link
                                                    to="/emulator"
                                                    className="bg-white hover:bg-[#f5f5f7] text-[10px] font-mono px-2.5 py-1 rounded-full border border-[#d2d2d7] text-[#1d1d1f] transition-colors"
                                                >
                                                    Бүтэн дэлгэц →
                                                </Link>
                                                <input
                                                    type="file"
                                                    accept="audio/*,.mp3,.m4a,.ogg,.flac,.wav,.aac"
                                                    ref={classicFileInputRef}
                                                    multiple
                                                    hidden
                                                    onChange={(e) => {
                                                        addClassicFiles(e.target.files);
                                                        e.target.value = '';
                                                    }}
                                                />
                                            </>
                                        ) : (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => setBacklight((b) => !b)}
                                                    className={`text-[10px] font-mono px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                                                        backlight
                                                            ? 'bg-[#0071e3]/10 border-[#0071e3]/30 text-[#0066cc] font-semibold'
                                                            : 'bg-white border-[#d2d2d7] text-[#6e6e73]'
                                                    }`}
                                                >
                                                    {backlight ? 'Гэрэл: On' : 'Гэрэл: Off'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setClickerEnabled((c) => !c)}
                                                    className={`text-[10px] font-mono px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                                                        clickerEnabled
                                                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 font-semibold'
                                                            : 'bg-white border-[#d2d2d7] text-[#6e6e73]'
                                                    }`}
                                                >
                                                    {clickerEnabled ? 'Дуу: On' : 'Дуу: Off'}
                                                </button>
                                            </>
                                        )}
                                    </div>
                                    <span className="bg-white text-[10px] font-mono px-2.5 py-1 rounded-full border border-[#d2d2d7] text-[#424245] font-semibold">
                                        {activeMeta.shortName}
                                    </span>
                                </div>

                                {model === 'classic' ? (
                                    <div className="w-full flex flex-col items-center">
                                        <div className="emu-device emu-device-demo" ref={classipodShellRef}>
                                            <Shell $deviceTheme={faceplateColor === 'black' ? 'black' : 'silver'}>
                                                <iframe
                                                    key={classicTracks.length}
                                                    title="ClassiPod"
                                                    src={CLASSIPOD_PLAYER}
                                                    ref={(el) => {
                                                        if (el) el.localTracks = classicTracks;
                                                    }}
                                                    allow="autoplay"
                                                />
                                            </Shell>
                                        </div>
                                        {classicNotice && (
                                            <p className="mt-4 text-[11px] font-mono text-[#0066cc]" role="status">
                                                {classicNotice}
                                            </p>
                                        )}
                                    </div>
                                ) : (
                                    <InteractiveIpodDevice
                                        model={model}
                                        miniColor={miniColor}
                                        faceplateColor={faceplateColor}
                                        clickwheelColor={clickwheelColor}
                                        flat={flat}
                                        theme="light"
                                        backlight={backlight}
                                        onToggleBacklight={() => setBacklight((b) => !b)}
                                        initialScreen="menu"
                                        clickerEnabled={clickerEnabled}
                                        onToggleClicker={() => setClickerEnabled((c) => !c)}
                                        onChassisClick={cycleModel}
                                    />
                                )}

                                {/* Swatches for Mini / Classic */}
                                {model === 'mini' && (
                                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                                        <span className="text-[10px] font-mono text-[#6e6e73] uppercase mr-1">
                                            Өнгө:
                                        </span>
                                        {MINI_COLORS.map((c) => (
                                            <button
                                                key={c.id}
                                                type="button"
                                                onClick={() => setMiniColor(c.id)}
                                                aria-label={`Mini ${c.label}`}
                                                className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                                                    miniColor === c.id
                                                        ? 'ring-2 ring-[#1d1d1f] scale-110 border-transparent'
                                                        : 'border-black/15 hover:scale-105'
                                                }`}
                                                style={{ backgroundColor: c.hex }}
                                                title={c.label}
                                            />
                                        ))}
                                    </div>
                                )}

                                {model === 'classic' && (
                                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                                        <span className="text-[10px] font-mono text-[#6e6e73] uppercase mr-1">
                                            Их бие:
                                        </span>
                                        {CLASSIC_FINISHES.filter((c) => c.id === 'silver' || c.id === 'black').map((c) => (
                                            <button
                                                key={c.id}
                                                type="button"
                                                onClick={() => setFaceplateColor(c.id)}
                                                aria-label={`Classic ${c.label}`}
                                                className={`px-3 py-1 rounded-full text-[10px] font-mono border cursor-pointer transition-colors ${
                                                    faceplateColor === c.id
                                                        ? 'bg-[#1d1d1f] text-white border-[#1d1d1f] font-semibold'
                                                        : 'bg-white text-[#424245] border-[#d2d2d7] hover:border-[#86868b]'
                                                }`}
                                            >
                                                {c.label}
                                            </button>
                                        ))}
                                    </div>
                                )}

                                <p className="mt-4 text-[11px] text-[#6e6e73] text-center leading-relaxed">
                                    {model === '3g'
                                        ? '4 ширхэг дугуй товчоор удирдаж, их бие дээр дарж загвараа солиорой.'
                                        : model === 'classic'
                                        ? 'Цагаан дугуйг тойруулан эргүүлж, голын товчоор сонгоно уу · Music → Cover Flow'
                                        : 'Их бие дээр дарж загвар солих · Цагиргийг тойруулах эсвэл MENU / Select дарж удирдана уу.'}
                                </p>
                            </div>
                        </div>

                        {/* Centered Generation Details & Controls Guide */}
                        <div className="max-w-4xl mx-auto">
                            <div className="bg-white border border-[#e5e5ea] rounded-3xl p-6 sm:p-8 space-y-5 shadow-[0_2px_16px_rgba(0,0,0,0.03)]">
                                <div>
                                    <div className="flex flex-wrap gap-2">
                                        <span className="inline-flex px-3 py-1 rounded-full bg-[#f5f5f7] border border-[#e5e5ea] text-[10px] font-mono text-[#424245] uppercase tracking-wider">
                                            {story.badge}
                                        </span>
                                    </div>
                                    <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1d1d1f] mt-3">
                                        {activeMeta.name}
                                    </h2>
                                    <p className="text-sm text-[#6e6e73] mt-1">{activeMeta.tagline}</p>
                                </div>

                                <div className="grid grid-cols-3 gap-3 text-center">
                                    <div className="p-3 rounded-2xl bg-[#f5f5f7] border border-[#e5e5ea]">
                                        <div className="text-[10px] font-mono text-[#6e6e73] uppercase">Он</div>
                                        <div className="text-xs font-bold text-[#1d1d1f] mt-1">{activeMeta.year}</div>
                                    </div>
                                    <div className="p-3 rounded-2xl bg-[#f5f5f7] border border-[#e5e5ea]">
                                        <div className="text-[10px] font-mono text-[#6e6e73] uppercase">Багтаамж</div>
                                        <div className="text-xs font-bold text-[#1d1d1f] mt-1">{activeMeta.stockCapacity}</div>
                                    </div>
                                    <div className="p-3 rounded-2xl bg-[#f5f5f7] border border-[#e5e5ea]">
                                        <div className="text-[10px] font-mono text-[#6e6e73] uppercase">DAC Чип</div>
                                        <div className="text-xs font-bold text-[#0066cc] mt-1 truncate" title={activeMeta.dac}>
                                            {activeMeta.dac.split(' ')[0]}
                                        </div>
                                    </div>
                                </div>

                                <ul className="space-y-2.5 text-sm text-[#424245] leading-relaxed list-disc pl-5 marker:text-[#0066cc]">
                                    {story.highlights.map((text) => (
                                        <li key={text}>{text}</li>
                                    ))}
                                </ul>

                                <div className="pt-3 border-t border-[#e5e5ea]">
                                    <h3 className="text-[11px] font-mono uppercase tracking-wider text-[#6e6e73] mb-3">
                                        Удирдлагын товчлуурууд
                                    </h3>
                                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                                        <div className="p-3 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea]">
                                            <strong className="text-[#1d1d1f] block">MENU</strong>
                                            <span className="text-[#6e6e73] text-[11px]">Өмнөх цэс рүү буцах</span>
                                        </div>
                                        <div className="p-3 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea]">
                                            <strong className="text-[#1d1d1f] block">Голын товч (Select)</strong>
                                            <span className="text-[#6e6e73] text-[11px]">Сонгох / Дуу солих</span>
                                        </div>
                                        <div className="p-3 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea]">
                                            <strong className="text-[#1d1d1f] block">Цагираг эргүүлэх / ⏮ ⏭</strong>
                                            <span className="text-[#6e6e73] text-[11px]">Мөр гүйлгэх / Дуу гүйлгэх</span>
                                        </div>
                                        <div className="p-3 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea]">
                                            <strong className="text-[#1d1d1f] block">▶❚❚</strong>
                                            <span className="text-[#6e6e73] text-[11px]">Тоглуулах / Зогсоох</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-2 flex flex-wrap gap-3">
                                    <Link
                                        to={storePath}
                                        className="px-5 py-3 rounded-full bg-[#1d1d1f] hover:bg-neutral-800 text-white font-bold text-xs sm:text-sm transition-all shadow-sm"
                                    >
                                        Бэлэн iPod-ууд үзэх →
                                    </Link>
                                    <Link
                                        to="/ipod"
                                        className="px-5 py-3 rounded-full bg-[#0071e3] hover:bg-[#0066cc] text-white font-bold text-xs sm:text-sm transition-all shadow-sm"
                                    >
                                        Custom Modding захиалах
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Side-by-Side Real-Scale 4-Generation Comparison Shelf */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12">
                <div className="bg-white rounded-3xl border border-[#e5e5ea] p-4 sm:p-10 shadow-[0_2px_16px_rgba(0,0,0,0.03)]">
                    <div className="text-center max-w-xl mx-auto mb-8 sm:mb-10 space-y-2">
                        <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#6e6e73] block">
                            Real Scale Lineup
                        </span>
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1d1d1f] tracking-tight">
                            4 үеийн iPod загварын харьцуулалт
                        </h2>
                        <p className="text-xs sm:text-sm text-[#6e6e73]">
                            Аль нэг загвар дээр дарахад дээд талын симулятор шууд тухайн загвар руу шилжинэ.
                        </p>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-8 items-end">
                        {SHELF_LINEUP.map((item) => {
                            const isSelected = model === item.id;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => selectShelfModel(item.id)}
                                    className={`group flex flex-col items-center p-2.5 sm:p-4 rounded-2xl border transition-all cursor-pointer ${
                                        isSelected
                                            ? 'bg-[#f5f5f7] border-[#0071e3]/40 shadow-[0_6px_20px_-6px_rgba(0,113,227,0.18)]'
                                            : 'bg-transparent border-transparent hover:bg-[#fafafa] hover:border-[#e5e5ea] hover:-translate-y-1'
                                    }`}
                                >
                                    <div className="h-[268px] sm:h-[280px] flex items-center justify-center">
                                        <InteractiveIpodDevice
                                            model={item.id}
                                            miniColor={item.id === 'mini' ? miniColor : 'silver'}
                                            faceplateColor={item.id === 'classic' ? faceplateColor : 'black'}
                                            clickwheelColor={item.id === 'classic' ? clickwheelColor : 'black'}
                                            size="shelf"
                                            theme="light"
                                            flat
                                            initialBacklight={false}
                                            initialScreen="menu"
                                            readOnly
                                        />
                                    </div>

                                    <div className="text-center space-y-1.5">
                                        <div className="text-sm sm:text-base font-extrabold text-[#1d1d1f]">
                                            {item.title}
                                        </div>
                                        <div className="text-[11px] font-mono text-[#6e6e73]">
                                            {item.subtitle}
                                        </div>
                                        <div className="flex flex-wrap justify-center gap-1 pt-1">
                                            {item.pills.map((p) => (
                                                <span
                                                    key={p.text}
                                                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${p.cls}`}
                                                >
                                                    {p.text}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </section>
        </div>
    );
}
