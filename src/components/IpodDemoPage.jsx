import { useState } from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { isIpodDedicatedSite } from '../utils/siteDomain';
import { InteractiveIpodDevice } from './InteractiveIpodDevice';
import { IPOD_MODELS, MINI_COLORS } from '../utils/ipodSimulatorData';

const MODEL_STORY = {
    classic: {
        badge: 'Өнгөт 4:3 Дэлгэц · Аноджуулсан Хөнгөн Цагаан',
        highlights: [
            '2.5 инчийн өнгөт дэлгэцтэй, цомгийн зурагтай цэс ба Split-Screen харагдацтай.',
            'Бүхэл хөнгөн цагаан урд гадаргуу — хамгийн бат бөх бөгөөд 512GB SD карт + 2000mAh батарейгаар өргөтгөхөд хамгийн тохиромжтой.',
            'Хуруугаараа Click Wheel-ийг тойруулан эргүүлэх эсвэл MENU / дэлгэцийн мөр дээр дарж цэсийг удирдана уу.',
        ],
    },
    '4g': {
        badge: 'Анхны Click Wheel · Монохром LCD · 2004',
        highlights: [
            'Apple анх удаа MENU, Play/Pause, Next, Prev товчлуурыг дугуй дотор нь нэгтгэсэн домогт Click Wheel загвар.',
            'Нарны гэрэлд ч маш тод харагддаг мөсөн цагаан тусгалтай монохром LCD дэлгэц ба Wolfson WM8975 дулаан аудио чиптэй.',
            'Settings -> Backlight орж дэлгэцийн гэрлийг асааж унтраах мэдрэмжийг шалгаад үзээрэй.',
        ],
    },
    '3g': {
        badge: 'Гэрэлтдэг 4 Мэдрэгч Товч · Touch Wheel · 2003',
        highlights: [
            'Зөвхөн 2003 оны 3rd Gen-д л байдаг дэлгэцийн доорх улбар шар LED гэрэлтдэг 4 мэдрэгч товчлуур.',
            'Доод Touch Wheel нь ямар ч механик товчгүй цэвэр мэдрэгчтэй цагираг бөгөөд голын товчоор сонгоно.',
            'Wolfson WM8731 DAC-тай тул цуглуулагчид болон ретро хөгжим сонирхогчдын дунд хамгийн өндөр үнэлэгддэг.',
        ],
    },
    mini: {
        badge: 'Компакт 50.8 × 91.4мм Хэмжээ · Пастель Хөнгөн Цагаан',
        highlights: [
            'Халаасанд багтах нарийхан загвар — хөнгөн цагааны өнгөтэйгөө ижил өнгийн Click Wheel тэмдэглэгээтэй.',
            'Wolfson аудио чиптэй цэвэр дуугаралттай бөгөөд Compact Flash / SD карт суулгахад маш найдвартай.',
            'Дээрх өнгөний сонголтуудаас Silver, Blue, Pink, Green, Gold өнгийг дарж өөрчлөөд үзээрэй.',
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

export function IpodDemoPage() {
    const [model, setModel] = useState('classic');
    const [miniColor, setMiniColor] = useState('blue');
    const [faceplateColor, setFaceplateColor] = useState('black');
    const [clickwheelColor, setClickwheelColor] = useState('black');
    const [flat, setFlat] = useState(true);
    const [clickerEnabled, setClickerEnabled] = useState(true);

    const activeMeta = IPOD_MODELS.find((m) => m.id === model) || IPOD_MODELS[0];
    const story = MODEL_STORY[model] || MODEL_STORY.classic;
    const storePath = isIpodDedicatedSite() ? '/' : '/ipod-mongolia';

    const cycleModel = () => {
        const order = IPOD_MODELS.map((m) => m.id);
        setModel((curr) => order[(order.indexOf(curr) + 1) % order.length]);
    };

    return (
        <div
            className="min-h-screen text-neutral-100 font-sans relative pb-20 selection:bg-indigo-500 selection:text-white"
            style={{
                backgroundColor: '#070708',
                backgroundImage:
                    'radial-gradient(circle at 15% 10%, rgba(99, 102, 241, 0.11) 0%, transparent 45%), radial-gradient(circle at 85% 90%, rgba(16, 185, 129, 0.09) 0%, transparent 45%)',
                backgroundAttachment: 'fixed',
            }}
        >
            <div className="max-w-6xl mx-auto px-4 pt-5">
                {/* Top Navigation */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
                    <Link
                        to={storePath}
                        className="inline-flex items-center gap-2 text-neutral-400 hover:text-white transition-colors text-sm font-mono tracking-wide"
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
                        iPod Дэлгүүр рүү буцах
                    </Link>

                    <Link
                        to="/ipod"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-all"
                    >
                        <span>Custom Modding хийлгэх</span>
                        <span aria-hidden="true">→</span>
                    </Link>
                </div>

                {/* Page Header */}
                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                    className="text-center max-w-2xl mx-auto mb-5 space-y-1.5"
                >
                    <span className="text-[11px] font-mono tracking-[0.24em] text-indigo-400 uppercase block">
                        Interactive iPod Simulator
                    </span>
                    <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-white via-neutral-100 to-neutral-400 bg-clip-text text-transparent">
                        iPod Загваруудыг Туршиж Үзэх
                    </h1>
                    <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                        <strong className="text-white">Classic</strong>,{' '}
                        <strong className="text-white">4th Gen</strong>,{' '}
                        <strong className="text-white">3rd Gen (гэрэлтдэг товчтой)</strong> болон{' '}
                        <strong className="text-white">iPod Mini</strong> — их бие эсвэл доорх товч дээр дарж загвараа солиод туршаарай.
                    </p>
                </motion.div>

                {/* Generation Selector Bar */}
                <div className="flex flex-wrap justify-center gap-2 mb-6">
                    {IPOD_MODELS.map((m) => {
                        const isActive = model === m.id;
                        return (
                            <button
                                key={m.id}
                                type="button"
                                onClick={() => setModel(m.id)}
                                className={`px-4 py-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                                    isActive
                                        ? 'bg-indigo-600/25 border-indigo-400/60 text-white shadow-[0_0_24px_rgba(99,102,241,0.22)]'
                                        : 'bg-neutral-900/50 border-white/10 text-neutral-400 hover:text-white hover:border-white/20'
                                }`}
                            >
                                <div className="text-xs font-bold">{m.name}</div>
                                <div className="text-[10px] font-mono opacity-75">{m.year}</div>
                            </button>
                        );
                    })}
                </div>

                {/* Simulator Workspace */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    {/* Interactive Hardware Column */}
                    <div className="lg:col-span-6 flex flex-col items-center">
                        <div className="w-full max-w-md bg-neutral-900/75 border border-white/10 rounded-3xl px-6 pt-12 pb-6 flex flex-col items-center shadow-2xl relative">
                            <div className="absolute top-4 inset-x-4 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                    {model === 'classic' && (
                                        <button
                                            type="button"
                                            onClick={() => setFlat((prev) => !prev)}
                                            className="bg-white/5 hover:bg-white/10 text-[10px] font-mono px-2.5 py-1 rounded-full border border-white/10 text-neutral-300 transition-colors cursor-pointer"
                                        >
                                            {flat ? '3D харах' : 'Эгц харах'}
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => setClickerEnabled((c) => !c)}
                                        className={`text-[10px] font-mono px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                                            clickerEnabled
                                                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                                                : 'bg-white/5 border-white/10 text-neutral-500'
                                        }`}
                                    >
                                        {clickerEnabled ? 'Дуу: Асаалттай' : 'Дуу: Хаалттай'}
                                    </button>
                                </div>
                                <span className="bg-white/5 text-[10px] font-mono px-2.5 py-1 rounded-full border border-white/10 text-indigo-300">
                                    {activeMeta.shortName}
                                </span>
                            </div>

                            <InteractiveIpodDevice
                                model={model}
                                miniColor={miniColor}
                                faceplateColor={faceplateColor}
                                clickwheelColor={clickwheelColor}
                                flat={flat}
                                initialScreen="menu"
                                clickerEnabled={clickerEnabled}
                                onToggleClicker={() => setClickerEnabled((c) => !c)}
                                onChassisClick={cycleModel}
                            />

                            {/* Finish Swatches for Classic / Mini */}
                            {model === 'mini' && (
                                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                                    <span className="text-[10px] font-mono text-neutral-400 uppercase mr-1">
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
                                                    ? 'ring-2 ring-white scale-110 border-transparent'
                                                    : 'border-white/25 hover:scale-105'
                                            }`}
                                            style={{ backgroundColor: c.hex }}
                                            title={c.label}
                                        />
                                    ))}
                                </div>
                            )}

                            {model === 'classic' && (
                                <div className="mt-4 flex flex-col items-center gap-2">
                                    <div className="flex flex-wrap items-center justify-center gap-2">
                                        <span className="text-[10px] font-mono text-neutral-400 uppercase mr-1">
                                            Их бие:
                                        </span>
                                        {CLASSIC_FINISHES.map((c) => (
                                            <button
                                                key={c.id}
                                                type="button"
                                                onClick={() => setFaceplateColor(c.id)}
                                                aria-label={`Classic ${c.label}`}
                                                className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                                                    faceplateColor === c.id
                                                        ? 'ring-2 ring-indigo-400 scale-110 border-transparent'
                                                        : 'border-white/25 hover:scale-105'
                                                }`}
                                                style={{ backgroundColor: c.hex }}
                                                title={c.label}
                                            />
                                        ))}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-mono text-neutral-400 uppercase">
                                            Wheel:
                                        </span>
                                        {['black', 'silver', 'red'].map((wc) => (
                                            <button
                                                key={wc}
                                                type="button"
                                                onClick={() => setClickwheelColor(wc)}
                                                className={`px-2 py-0.5 rounded-full text-[10px] font-mono border cursor-pointer ${
                                                    clickwheelColor === wc
                                                        ? 'bg-white text-black border-white font-bold'
                                                        : 'bg-white/5 text-neutral-400 border-white/15 hover:text-white'
                                                }`}
                                            >
                                                {wc}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <p className="mt-4 text-[11px] text-neutral-400 text-center leading-relaxed">
                                {model === '3g'
                                    ? 'Дээрх 4 улаан товч дээр дарж цэсийг удирдаад, доод цагиргийг тойруулан гүйлгээрэй.'
                                    : 'Цагираг дээр тойруулан эргүүлэх эсвэл MENU / ⏮ / ⏭ / голын товчоор удирдана уу.'}
                            </p>
                        </div>
                    </div>

                    {/* Generation Details & Controls Guide Column */}
                    <div className="lg:col-span-6 space-y-6">
                        <div className="bg-neutral-900/55 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-5">
                            <div>
                                <span className="inline-flex px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-[10px] font-mono text-indigo-300 uppercase tracking-wider">
                                    {story.badge}
                                </span>
                                <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-3">
                                    {activeMeta.name}
                                </h2>
                                <p className="text-sm text-neutral-400 mt-1">{activeMeta.tagline}</p>
                            </div>

                            <div className="grid grid-cols-3 gap-3 text-center">
                                <div className="p-3 rounded-2xl bg-neutral-950/60 border border-white/5">
                                    <div className="text-[10px] font-mono text-neutral-500 uppercase">Он</div>
                                    <div className="text-xs font-bold text-white mt-1">{activeMeta.year}</div>
                                </div>
                                <div className="p-3 rounded-2xl bg-neutral-950/60 border border-white/5">
                                    <div className="text-[10px] font-mono text-neutral-500 uppercase">Багтаамж</div>
                                    <div className="text-xs font-bold text-white mt-1">{activeMeta.stockCapacity}</div>
                                </div>
                                <div className="p-3 rounded-2xl bg-neutral-950/60 border border-white/5">
                                    <div className="text-[10px] font-mono text-neutral-500 uppercase">DAC Чип</div>
                                    <div className="text-xs font-bold text-emerald-300 mt-1 truncate" title={activeMeta.dac}>
                                        {activeMeta.dac.split(' ')[0]}
                                    </div>
                                </div>
                            </div>

                            <ul className="space-y-2.5 text-sm text-neutral-300 leading-relaxed list-disc pl-5 marker:text-indigo-400">
                                {story.highlights.map((text) => (
                                    <li key={text}>{text}</li>
                                ))}
                            </ul>

                            <div className="pt-3 border-t border-white/10">
                                <h3 className="text-xs font-mono uppercase tracking-wider text-neutral-400 mb-3">
                                    Удирдлагын товчлуурууд
                                </h3>
                                <div className="grid grid-cols-2 gap-2.5 text-xs">
                                    <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                                        <strong className="text-white block">MENU</strong>
                                        <span className="text-neutral-400 text-[11px]">Өмнөх цэс рүү буцах</span>
                                    </div>
                                    <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                                        <strong className="text-white block">Голын товч (Select)</strong>
                                        <span className="text-neutral-400 text-[11px]">Сонгох / Дуу солих</span>
                                    </div>
                                    <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                                        <strong className="text-white block">Цагираг эргүүлэх / ⏮ ⏭</strong>
                                        <span className="text-neutral-400 text-[11px]">Мөр гүйлгэх / Дуу гүйлгэх</span>
                                    </div>
                                    <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                                        <strong className="text-white block">▶❚❚</strong>
                                        <span className="text-neutral-400 text-[11px]">Тоглуулах / Зогсоох</span>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-2 flex flex-wrap gap-3">
                                <Link
                                    to={storePath}
                                    className="px-5 py-3 rounded-2xl bg-white hover:bg-neutral-200 text-black font-bold text-xs sm:text-sm transition-all"
                                >
                                    Бэлэн iPod-ууд үзэх →
                                </Link>
                                <Link
                                    to="/ipod"
                                    className="px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs sm:text-sm transition-all"
                                >
                                    Custom Modding захиалах
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
