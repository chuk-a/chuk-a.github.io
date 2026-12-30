import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Link } from 'react-router-dom';
import { isIpodDedicatedSite } from '../utils/siteDomain';

const RECEIVER_EMAIL = "chuluunbaatar@gmail.com";

const BATTERY_OPTIONS = [
    { id: 'none', name: 'Үндсэн батарейг солихгүй (Stock Battery)', price: 0, description: 'iPod Classic-ийн үндсэн батарейг хэвээр үлдээнэ.' },
    { id: 'battery_650', name: 'Нимгэн Li-Po Батарей (650mAh)', price: 40000, description: 'Нэмэлт нимгэн лити-полимер батарей. Багтаамж сайтай, цэнэгээ сайн барина.', image: '/battery.jpg' },
    { id: 'battery_2000', name: 'Нимгэн Li-Po Батарей (2000mAh)', price: 50000, description: 'Өндөр багтаамжтай нимгэн лити-полимер батарей. Маш удаан цэнэгээ барина.', image: '/battery-2000mah.webp' }
];

const BACKPLATE_OPTIONS = [
    { id: 'none', name: 'Үндсэн арын гэрийг солихгүй (Stock Backplate)', price: 0, description: 'iPod Classic-ийн үндсэн арын гэрийг хэвээр үлдээнэ.' },
    { id: 'backplate_silver', name: 'Нимгэн мөнгөлөг арын гэр (Universal Silver)', price: 30000, description: 'Нимгэн мөнгөлөг арын гэр. Гялалзсан төмөр гадаргуутай.', image: '/backplate.png' },
    { id: 'u2_gold', name: 'U2 арын гэр (Алтлаг / Gold)', price: 45000, description: 'U2 хэвлэлттэй алтлаг арын гэр. Ардаа U2 хамтлагийн гарын үсэгтэй.', image: '/u2-gold.webp' },
    { id: 'u2_silver', name: 'U2 арын гэр (Мөнгөлөг / Silver)', price: 45000, description: 'U2 хэвлэлттэй мөнгөлөг арын гэр. Ардаа U2 хамтлагийн гарын үсэгтэй.', image: '/u2-silver.webp' },
    { id: 'u2_black', name: 'U2 арын гэр (Хар / Black)', price: 45000, description: 'U2 хэвлэлттэй хар арын гэр. Ардаа U2 хамтлагийн гарын үсэгтэй.', image: '/u2-black.webp' },
    { id: 'u2_rainbow', name: 'U2 арын гэр (Солонгон / Rainbow)', price: 45000, description: 'U2 хэвлэлттэй солонгон өнгийн арын гэр. Ардаа U2 хамтлагийн гарын үсэгтэй.', image: '/u2-rainbow.jpg' }
];

const STORAGE_OPTIONS = [
    { id: 'none', name: 'Үндсэн хатуу дискээ солихгүй (Stock HDD)', price: 0, description: 'iPod Classic-ийн үндсэн хатуу дискийг хэвээр үлдээнэ.' },
    { id: 'sd_32', name: '32GB SD карт', price: 45000, description: 'Өндөр хурдны 32GB SD карт.' },
    { id: 'sd_64', name: '64GB SD карт', price: 60000, description: 'Өндөр хурдны 64GB SD карт.' },
    { id: 'sd_128', name: 'Kingston 128GB SD карт', price: 120000, description: 'Kingston брэндийн өндөр хурдны 128GB SD карт.', image: '/sd-128gb.png' },
    { id: 'sd_256', name: 'Kingston 256GB SD карт', price: 200000, description: 'Kingston брэндийн өндөр хурдны 256GB SD карт.', image: '/sd-256gb.png' },
    { id: 'sd_512', name: 'Kingston 512GB SD карт', price: 380000, description: 'Kingston брэндийн өндөр хурдны 512GB SD карт.', image: '/sd-512gb.png' }
];

const OTHER_PARTS = [
    { id: 'lcd', name: 'LCD дэлгэц (Оригиналь задаргаа)', description: 'Оригиналь задаргааны LCD дэлгэц. Пиксель бүрэн бүтэн (үхсэн пиксельгүй). Өнгө, гэрэлтүүлэг маш сайн биш байж магадгүй.', price: 110000, category: 'parts', image: '/lcd.jpg' },
    { id: 'faceplate', name: 'Металл урд гэр (Faceplate)', description: 'Металл урд гэр (Faceplate). Алтлаг, мөнгөлөг, хар өнгөний сонголттой.', price: 40000, category: 'parts', hasColor: true, image: '/faceplate-colors.jpg' },
    { id: 'center', name: 'Голын товчлуур (Center Button)', description: 'Зөвхөн голын жижиг дугуй товчлуур. (MENU бичигтэй том Clickwheel ороогүй болохыг анхаарна уу!)', price: 10000, category: 'parts', image: '/center-button-colors.jpg' },
    { id: 'clickwheel', name: 'Голын Click Wheel', description: 'iPod Classic-ийн Click wheel дугуй удирдлага солих.', price: 40000, category: 'parts', hasColor: true, image: '/clickwheel-colors.jpg' },
    { id: 'headphone_jack', name: 'Чихэвч болон lock button солих', description: 'Чихэвчний оролт (headphone jack) болон Hold (lock) товчлуурын угсралт солих.', price: 30000, category: 'parts' },
    { id: 'case', name: 'Тунгалаг кэйс (Clear Case)', description: 'Тунгалаг хамгаалалтын гэр (кэйс). iPod-ыг зурагдахаас хамгаална.', price: 20000, category: 'parts', image: '/clear-case.jpg' },
    { id: 'adapter', name: 'SD card adapter', description: 'SD картны адаптер (олон картны үүр бүхий адаптер).', price: 60000, category: 'parts' },
    { id: 'bypass', name: '128GB хязгаарлалт давах (Bypass Limit)', description: 'iPod Classic 6 дахь үеийн (6th gen) хувьд 128GB-аас дээш багтаамжтай карт (256GB эсвэл 512GB) ашиглах үед 128GB-ийн хязгаарлалтыг тойрч гарах систем суулгах.', price: 20000, category: 'parts' }
];

const CUSTOM_BUILDS = [
    {
        id: 'mod-red-black',
        tag: 'Манай бүтээл #01',
        title: 'iPod Classic — Улаан & Хар загвар',
        subtitle: 'Crimson Red Faceplate · Black Click Wheel',
        description: 'Улаан металл урд гэр, хар Click Wheel болон голын улаан товчлуураар өнгө хослуулан угсарсан бодит бүтээл.',
        image: '/ipods/mod-red-black.webp',
        specs: ['Улаан металл урд гэр', 'Хар Click Wheel', 'Улаан голын товч'],
        preset: {
            faceplateColor: 'red',
            clickwheelColor: 'black'
        }
    },
    {
        id: 'mod-blue-silver',
        tag: 'Манай бүтээл #02',
        title: 'iPod Classic — Цэнхэр & Цагаан загвар',
        subtitle: 'Ocean Blue Faceplate · White Click Wheel',
        description: 'Гүн цэнхэр металл урд гэр, цайвар цагаан Click Wheel болон цэнхэр голын товчлуураар өнгө хослуулан угсарсан бодит бүтээл.',
        image: '/ipods/mod-blue-silver.webp',
        specs: ['Цэнхэр металл урд гэр', 'Цагаан / Мөнгөлөг Click Wheel', 'Цэнхэр голын товч'],
        preset: {
            faceplateColor: 'blue',
            clickwheelColor: 'silver'
        }
    }
];

const PREVIEW_TRACKS = [
    { title: 'Wolf Totem', artist: 'The HU', album: 'The Gereg', index: '1 of 9', time: '1:42', left: '-3:56', progress: '42%', badge: 'HU', accent: 'from-amber-700 via-stone-800 to-neutral-950' },
    { title: 'Dayga', artist: 'ThunderZ', album: 'Tengri', index: '3 of 12', time: '2:04', left: '-1:35', progress: '58%', badge: 'TZ', accent: 'from-rose-700 via-red-900 to-neutral-950' },
    { title: 'Долоон тэрбум', artist: 'Хурд', album: 'Цэргийн бодол', index: '5 of 14', time: '1:15', left: '-2:40', progress: '34%', badge: 'ХР', accent: 'from-sky-700 via-slate-800 to-neutral-950' },
];

export function IpodDannyPage() {
    // Selection state
    const [selectedParts, setSelectedParts] = useState({
        lcd: false,
        faceplate: false,
        center: false,
        clickwheel: false,
        headphone_jack: false,
        case: false,
        adapter: false,
        bypass: false
    });

    const [batteryOption, setBatteryOption] = useState('none');
    const [backplateOption, setBackplateOption] = useState('none');
    const [storageOption, setStorageOption] = useState('none');

    const [faceplateColor, setFaceplateColor] = useState('black'); // gold, silver, black, blue, green, red, purple
    const [clickwheelColor, setClickwheelColor] = useState('black');
    const centerColor = faceplateColor;
    
    // Form fields
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [notes, setNotes] = useState('');

    // State for submit
    const [status, setStatus] = useState('idle'); // idle, loading, success, error
    const [totalPrice, setTotalPrice] = useState(0);
    const [agreeWarranty, setAgreeWarranty] = useState(false);
    const [showWarrantyModal, setShowWarrantyModal] = useState(false);

    const [previewTrackIdx, setPreviewTrackIdx] = useState(0);
    const [previewPlaying, setPreviewPlaying] = useState(true);
    const [previewFlat, setPreviewFlat] = useState(false);

    // Lightbox Modal States
    const [activePhoto, setActivePhoto] = useState(null);
    const [imageError, setImageError] = useState(false);

    // Auto-configure adapter and bypass based on storage choice
    useEffect(() => {
        if (storageOption === 'none') {
            setSelectedParts(prev => ({
                ...prev,
                adapter: false,
                bypass: false
            }));
            if (batteryOption === 'battery_2000') {
                setBatteryOption('battery_650');
            }
        } else if (storageOption === 'sd_32' || storageOption === 'sd_64' || storageOption === 'sd_128') {
            setSelectedParts(prev => ({
                ...prev,
                adapter: true,
                bypass: false
            }));
        } else if (storageOption === 'sd_256' || storageOption === 'sd_512') {
            setSelectedParts(prev => ({
                ...prev,
                adapter: true,
                bypass: true
            }));
        }
    }, [storageOption, batteryOption]);

    // Reset error when active photo changes
    useEffect(() => {
        setImageError(false);
    }, [activePhoto]);

    // Calculate total price automatically
    useEffect(() => {
        let total = 0;
        
        // Base checkboxes
        if (selectedParts.lcd) total += 110000;
        if (selectedParts.faceplate) total += 40000;
        if (selectedParts.center) total += 10000;
        if (selectedParts.clickwheel) total += 40000;
        if (selectedParts.headphone_jack) total += 30000;
        if (selectedParts.case) total += 20000;
        if (selectedParts.adapter) total += 60000;
        if (selectedParts.bypass) total += 20000;
        
        // Battery option
        const selectedBattery = BATTERY_OPTIONS.find(b => b.id === batteryOption);
        if (selectedBattery) total += selectedBattery.price;
        
        // Backplate option
        const selectedBackplate = BACKPLATE_OPTIONS.find(b => b.id === backplateOption);
        if (selectedBackplate) total += selectedBackplate.price;
        
        // Storage option
        const selectedStorage = STORAGE_OPTIONS.find(s => s.id === storageOption);
        if (selectedStorage) total += selectedStorage.price;

        setTotalPrice(total);
    }, [selectedParts, batteryOption, backplateOption, storageOption]);

    const handlePartToggle = (id) => {
        if (id === 'adapter' && storageOption !== 'none') return;
        if (id === 'bypass' && (storageOption === 'sd_256' || storageOption === 'sd_512')) return;
        setSelectedParts(prev => ({
            ...prev,
            [id]: !prev[id]
        }));
    };

    const applyBuildPreset = (preset) => {
        setSelectedParts(prev => ({
            ...prev,
            faceplate: true,
            center: true,
            clickwheel: true
        }));
        setFaceplateColor(preset.faceplateColor);
        setClickwheelColor(preset.clickwheelColor);
        document.getElementById('customizer-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };

    // Compile selected parts string
    const getSelectedPartsSummary = () => {
        let selectedList = [];
        
        if (selectedParts.lcd) selectedList.push(`- LCD дэлгэц (110,000 ₮)`);
        if (selectedParts.faceplate) selectedList.push(`- Металл урд гэр [Өнгө: ${faceplateColor.toUpperCase()}] (40,000 ₮)`);
        if (selectedParts.center) selectedList.push(`- Голын товчлуур [Өнгө: ${centerColor.toUpperCase()}] (10,000 ₮)`);
        if (selectedParts.clickwheel) selectedList.push(`- Click wheel [Өнгө: ${clickwheelColor.toUpperCase()}] (40,000 ₮)`);
        if (selectedParts.headphone_jack) selectedList.push(`- Чихэвч болон lock button солих (30,000 ₮)`);
        
        const storage = STORAGE_OPTIONS.find(s => s.id === storageOption);
        if (storage && storage.price > 0) selectedList.push(`- ${storage.name} (${storage.price.toLocaleString()} ₮)`);
        if (selectedParts.adapter) selectedList.push(`- SD card adapter (60,000 ₮)`);
        if (selectedParts.bypass) selectedList.push(`- Bypassing 128GB limit (20,000 ₮)`);
        
        const battery = BATTERY_OPTIONS.find(b => b.id === batteryOption);
        if (battery && battery.price > 0) selectedList.push(`- ${battery.name} (${battery.price.toLocaleString()} ₮)`);
        
        const backplate = BACKPLATE_OPTIONS.find(b => b.id === backplateOption);
        if (backplate && backplate.price > 0) selectedList.push(`- ${backplate.name} (${backplate.price.toLocaleString()} ₮)`);
        
        if (selectedParts.case) selectedList.push(`- Тунгалаг кэйс (20,000 ₮)`);
        
        return selectedList.join('\n') || 'Сонгосон эд анги байхгүй';
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!name.trim() || !phone.trim()) {
            alert('Нэр болон Утасны дугаараа оруулна уу.');
            return;
        }
        if (totalPrice <= 0 && !notes.trim()) {
            alert('Ямар нэгэн эд анги эсвэл тайлбар оруулна уу.');
            return;
        }

        setStatus('loading');

        const selectedListStr = getSelectedPartsSummary();

        const payload = {
            _subject: `Шинэ iPod Захиалга - ${name}`,
            _cc: 'info@ipodmongolia.store',
            Нэр: name,
            Утас: phone,
            Хүргэлт: 'Шууд авна (Хүргэлтгүй)',
            Нэмэлт_тайлбар: notes || 'Байхгүй',
            Сонгосон_ангиуд: selectedListStr,
            Нийт_дүн: `${totalPrice.toLocaleString()} ₮`,
            Faceplate_Өнгө: faceplateColor,
            Center_Button_Өнгө: centerColor,
            Clickwheel_Өнгө: clickwheelColor,
        };

        try {
            const response = await fetch(`https://formsubmit.co/ajax/${RECEIVER_EMAIL}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            const result = await response.json();
            const isSuccess = response.ok && (result.success === true || result.success === 'true');
            if (isSuccess) {
                setStatus('success');
            } else {
                console.error('FormSubmit rejected submission:', result);
                setStatus('error');
            }
        } catch (error) {
            console.error('Error submitting form:', error);
            setStatus('error');
        }
    };

    const getFaceplateGradient = () => {
        if (faceplateColor === 'gold') return 'linear-gradient(175deg, #f3dc93 0%, #d8b24c 52%, #b58a24 100%)';
        if (faceplateColor === 'silver') return 'linear-gradient(175deg, #ebebed 0%, #d4d4d8 52%, #b8b8be 100%)';
        if (faceplateColor === 'blue') return 'linear-gradient(175deg, #5b9cf7 0%, #2563eb 55%, #1a3f9e 100%)';
        if (faceplateColor === 'green') return 'linear-gradient(175deg, #52df85 0%, #16a34a 55%, #12582c 100%)';
        if (faceplateColor === 'red') return 'linear-gradient(175deg, #f16767 0%, #dc2626 55%, #891a1a 100%)';
        if (faceplateColor === 'purple') return 'linear-gradient(175deg, #c388fc 0%, #9333ea 55%, #5b1d91 100%)';
        if (faceplateColor === 'yellow') return 'linear-gradient(175deg, #fef08a 0%, #eab308 55%, #a16207 100%)';
        return 'linear-gradient(175deg, #323236 0%, #1d1d20 55%, #121214 100%)';
    };

    const getEdgeGradient = () => {
        if (faceplateColor === 'silver') return 'linear-gradient(90deg, #8d8e91 0%, #e9eaec 30%, #b8b9bc 70%, #7c7d80 100%)';
        if (faceplateColor === 'gold') return 'linear-gradient(90deg, #8a6c1c 0%, #ebd284 30%, #b68f2c 70%, #755913 100%)';
        return 'linear-gradient(90deg, #4a4b50 0%, #8b8d94 28%, #5e6066 68%, #2e2f33 100%)';
    };

    const getCenterGradient = () => {
        if (centerColor === 'gold') return 'linear-gradient(180deg, #ebd284 0%, #c89f36 100%)';
        if (centerColor === 'silver') return 'linear-gradient(180deg, #c4c4c8 0%, #e6e6ea 100%)';
        if (centerColor === 'red') return 'linear-gradient(180deg, #b91c1c 0%, #ef4444 100%)';
        if (centerColor === 'blue') return 'linear-gradient(180deg, #1d4ed8 0%, #3b82f6 100%)';
        if (centerColor === 'green') return 'linear-gradient(180deg, #15803d 0%, #22c55e 100%)';
        if (centerColor === 'purple') return 'linear-gradient(180deg, #7e22ce 0%, #a855f7 100%)';
        if (centerColor === 'yellow') return 'linear-gradient(180deg, #ca8a04 0%, #facc15 100%)';
        return 'linear-gradient(180deg, #161618 0%, #2b2b2f 100%)';
    };

    const activeTrack = PREVIEW_TRACKS[previewTrackIdx];

    const getBackplateName = () => {
        const selected = BACKPLATE_OPTIONS.find(b => b.id === backplateOption);
        return selected ? selected.name : 'Үндсэн арын гэр';
    };

    return (
        <div 
            className="min-h-screen text-neutral-100 font-sans relative pb-20 selection:bg-indigo-500 selection:text-white"
            style={{
                backgroundColor: '#070708',
                backgroundImage: 'radial-gradient(circle at 0% 0%, rgba(99, 102, 241, 0.08) 0%, transparent 50%), radial-gradient(circle at 100% 100%, rgba(16, 185, 129, 0.08) 0%, transparent 50%)',
                backgroundAttachment: 'fixed'
            }}
        >

            <div className="max-w-6xl mx-auto px-4 pt-8">
                {/* Back Link & Store Link */}
                <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                    <Link to="/" className="inline-flex items-center gap-2 text-neutral-400 hover:text-white transition-colors text-sm font-mono tracking-wide">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        {isIpodDedicatedSite() ? 'iPod Mongolia' : 'Буцах'}
                    </Link>

                    <Link
                        to={isIpodDedicatedSite() ? '/' : '/ipod-mongolia'}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-all"
                    >
                        <span>iPod-ууд үзэх</span>
                        <span aria-hidden="true">→</span>
                    </Link>
                </div>

                {/* Header */}
                <div className="text-center mb-12 flex flex-col items-center">
                    <img 
                        src="/ipod-mongolia-logo.jpg" 
                        alt="iPod Mongolia Logo" 
                        className="h-40 w-auto mb-2 invert mix-blend-screen opacity-90 hover:opacity-100 transition-opacity"
                    />
                    <span className="text-[11px] font-mono tracking-[0.25em] text-indigo-400 uppercase">Custom Workshop</span>
                    <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mt-2 bg-gradient-to-r from-white via-neutral-100 to-neutral-400 bg-clip-text text-transparent">
                        iPod Classic Modding
                    </h1>
                    <p className="text-neutral-400 mt-3 max-w-xl mx-auto text-sm md:text-base">
                        Та өөрийн хүссэн эд ангиудыг сонгон захиалж, өнгө болон багтаамжийг тохируулан угсруулаарай.
                    </p>
                </div>

                {/* Custom Builds Showcase */}
                <div className="mb-14">
                    <div className="flex items-center gap-3 mb-6">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        <h2 className="text-lg font-bold text-white tracking-tight">Манай бүтээлүүд</h2>
                        <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-widest">Our Custom Builds</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        {CUSTOM_BUILDS.map((build) => (
                            <div
                                key={build.id}
                                className="group bg-neutral-900/60 border border-white/5 hover:border-indigo-500/30 rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-[0_0_30px_rgba(99,102,241,0.08)]"
                            >
                                <div className="relative aspect-square overflow-hidden bg-neutral-950">
                                    <img
                                        src={build.image}
                                        alt={build.title}
                                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                                    />
                                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[10px] font-mono text-emerald-400 font-semibold uppercase tracking-wider">
                                        {build.tag}
                                    </div>
                                </div>

                                <div className="p-5">
                                    <h3 className="text-sm font-bold text-white leading-snug">{build.title}</h3>
                                    <p className="text-[11px] text-indigo-400 font-mono mt-1">{build.subtitle}</p>
                                    <p className="text-xs text-neutral-400 mt-2 leading-relaxed">{build.description}</p>

                                    <div className="flex flex-wrap gap-1.5 mt-3">
                                        {build.specs.map((spec) => (
                                            <span
                                                key={spec}
                                                className="px-2 py-0.5 rounded-md bg-white/5 border border-white/5 text-[10px] text-neutral-400 font-mono"
                                            >
                                                {spec}
                                            </span>
                                        ))}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => applyBuildPreset(build.preset)}
                                        className="mt-4 w-full px-4 py-2.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/40 border border-indigo-500/30 hover:border-indigo-500/50 text-xs font-semibold text-indigo-300 hover:text-white transition-all cursor-pointer flex items-center justify-center gap-2"
                                    >
                                        <span>Энэ загвараар тохируулах</span>
                                        <span aria-hidden="true">↓</span>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div id="customizer-workspace" className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start mt-6">
                    {/* Live Preview Column */}
                    <div className="lg:col-span-5 flex flex-col items-center justify-center lg:sticky lg:top-12">
                        <div className="w-full max-w-sm bg-neutral-900/80 md:bg-neutral-900/40 md:backdrop-blur-xl border border-white/5 rounded-3xl px-6 pt-12 pb-7 flex flex-col items-center shadow-2xl relative">
                            <div className="absolute top-4 inset-x-4 flex items-center justify-between gap-2 select-none">
                                <button
                                    type="button"
                                    onClick={() => setPreviewFlat((prev) => !prev)}
                                    className="bg-white/5 hover:bg-white/10 text-[9px] font-mono px-2.5 py-1 rounded-full border border-white/10 text-neutral-300 transition-colors cursor-pointer"
                                    title="Харах өнцөг солих"
                                >
                                    {previewFlat ? '3D харах' : 'Эгц харах'}
                                </button>
                                <span className="bg-white/5 text-[9px] font-mono px-2.5 py-1 rounded-full border border-white/5 text-neutral-400">
                                    LIVE PREVIEW
                                </span>
                            </div>

                            {/* Authentic RepriseOS-Proportioned 3D iPod Classic 6G/7G Stage */}
                            <div
                                className="relative my-3 flex items-center justify-center select-none"
                                style={{ perspective: '1200px' }}
                            >
                                <div
                                    className="relative w-[252px] sm:w-[272px] transition-transform duration-500 ease-out"
                                    style={{
                                        aspectRatio: '443.198 / 728.931',
                                        transformStyle: 'preserve-3d',
                                        transform: previewFlat
                                            ? 'rotateY(0deg) rotateX(0deg) rotate(0deg)'
                                            : 'rotateY(-15deg) rotateX(6deg) rotate(0.6deg)',
                                    }}
                                >
                                    {/* Extruded Machined Aluminum Sidewall */}
                                    <div
                                        aria-hidden="true"
                                        className="absolute inset-0 pointer-events-none"
                                        style={{
                                            borderRadius: '8.62% / 5.24%',
                                            background: getEdgeGradient(),
                                            transform: 'translateZ(-12px) translateX(3px) translateY(1px)',
                                            boxShadow:
                                                '0 36px 46px -14px rgba(0, 0, 0, 0.72), 0 14px 20px -8px rgba(0, 0, 0, 0.5)',
                                        }}
                                    />

                                    {/* Anodized Aluminum Front Face */}
                                    <div
                                        className="relative w-full h-full transition-colors duration-300"
                                        style={{
                                            borderRadius: '8.62% / 5.24%',
                                            background: getFaceplateGradient(),
                                            transformStyle: 'preserve-3d',
                                            transform: 'translateZ(2px)',
                                            boxShadow:
                                                faceplateColor === 'silver' || faceplateColor === 'gold' || faceplateColor === 'yellow'
                                                    ? 'inset 0 1.5px 2px rgba(255,255,255,0.65), inset 0 -18px 26px rgba(0,0,0,0.22), inset 12px 0 20px rgba(0,0,0,0.12), inset -12px 0 20px rgba(0,0,0,0.12), 0 0 0 1px rgba(255,255,255,0.22)'
                                                    : 'inset 0 1.5px 2px rgba(255,255,255,0.2), inset 0 -18px 26px rgba(0,0,0,0.45), inset 12px 0 20px rgba(0,0,0,0.32), inset -12px 0 20px rgba(0,0,0,0.32), 0 0 0 1px rgba(255,255,255,0.1)',
                                        }}
                                    >
                                        {/* Perimeter Chamfer Soft Rim Glow */}
                                        <div
                                            aria-hidden="true"
                                            className="absolute inset-0 pointer-events-none"
                                            style={{
                                                borderRadius: '8.62% / 5.24%',
                                                background:
                                                    'linear-gradient(135deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.03) 38%, rgba(0,0,0,0.18) 100%)',
                                            }}
                                        />

                                        {/* Recessed Dark Display Bezel Framing (~84.6% x 39%) */}
                                        <div
                                            className="absolute rounded-[8px] bg-[#2a2a2d] border border-white/10 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)]"
                                            style={{
                                                top: '4.55%',
                                                left: '7.65%',
                                                width: '84.7%',
                                                height: '39.0%',
                                            }}
                                        />

                                        {/* Crisp 4:3 Screen Layer (~81.13% x 37% at top 5.545%) */}
                                        <div
                                            className="absolute overflow-hidden rounded-[5px] bg-[#f8f9fb] text-[#111113] flex flex-col justify-between shadow-[inset_0_1px_3px_rgba(0,0,0,0.35)]"
                                            style={{
                                                top: '5.55%',
                                                left: '9.39%',
                                                width: '81.13%',
                                                height: '37.0%',
                                                fontFamily: '"Helvetica Neue", -apple-system, BlinkMacSystemFont, sans-serif',
                                            }}
                                        >
                                            {/* iPod Classic 6G Top Chrome Status Bar */}
                                            <div className="h-[18px] px-2 flex items-center justify-between bg-gradient-to-b from-[#fcfcfd] via-[#eceeef] to-[#d9dcdf] border-b border-[#b9bdc2] text-[8.5px] font-semibold text-[#1d1d1f] shrink-0">
                                                <div className="flex items-center gap-1">
                                                    <span className="text-[7px] text-[#0066cc]">
                                                        {previewPlaying ? '▶' : '❚❚'}
                                                    </span>
                                                    <span>Now Playing</span>
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    {selectedParts.lcd && (
                                                        <span className="px-1 py-[0.5px] rounded-[2px] bg-indigo-600 text-white text-[6.5px] font-mono uppercase leading-none">
                                                            New LCD
                                                        </span>
                                                    )}
                                                    {/* Iconic Green Battery Indicator */}
                                                    <div className="flex items-center">
                                                        <div className="w-[15px] h-[8px] border border-[#52565c] rounded-[1.5px] bg-white p-[1px] flex">
                                                            <div className="h-full w-[85%] rounded-[0.5px] bg-gradient-to-b from-[#7fe362] via-[#3bc427] to-[#289618]" />
                                                        </div>
                                                        <div className="w-[1.5px] h-[4px] bg-[#52565c] rounded-r-[1px]" />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Split Screen Cover Art + Track Info */}
                                            <div className="flex-1 px-2.5 py-2 flex items-center gap-2.5 bg-gradient-to-b from-white to-[#f2f4f7]">
                                                {/* Angled / Reflective Mini Album Art */}
                                                <div
                                                    className={`w-[62px] h-[62px] rounded-[3px] bg-gradient-to-br ${activeTrack.accent} border border-black/15 shadow-[0_3px_8px_rgba(0,0,0,0.22)] flex flex-col items-center justify-center text-white shrink-0 relative overflow-hidden`}
                                                >
                                                    <span className="text-[13px] font-extrabold tracking-tight leading-none">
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
                                                        {activeTrack.index}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Glossy Blue Scrubber Footer */}
                                            <div className="px-2.5 pb-2 pt-1 bg-[#f2f4f7]">
                                                <div className="w-full h-[6px] rounded-full bg-gradient-to-b from-[#cfd4da] to-[#e7eaee] border border-[#b9bfc7] overflow-hidden p-[0.5px]">
                                                    <div
                                                        className="h-full rounded-full bg-gradient-to-b from-[#6ab8ff] via-[#2084eb] to-[#1164c4] transition-all duration-300"
                                                        style={{ width: activeTrack.progress }}
                                                    />
                                                </div>
                                                <div className="flex justify-between text-[7px] font-semibold text-[#52525b] mt-1 font-mono">
                                                    <span>{activeTrack.time}</span>
                                                    <span>{activeTrack.left}</span>
                                                </div>
                                            </div>

                                            {/* Diagonal 118deg Glass Specular Reflection */}
                                            <div
                                                aria-hidden="true"
                                                className="absolute inset-0 pointer-events-none"
                                                style={{
                                                    background:
                                                        'linear-gradient(118deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 34%, rgba(255,255,255,0) 35%)',
                                                }}
                                            />
                                        </div>

                                        {/* Authentic Click Wheel (60.3% width, centered at top 72.86%) */}
                                        <div
                                            className="absolute rounded-full flex items-center justify-center transition-colors duration-300"
                                            style={{
                                                width: '60.3%',
                                                aspectRatio: '1 / 1',
                                                top: '72.86%',
                                                left: '50%',
                                                transformStyle: 'preserve-3d',
                                                transform: 'translate(-50%, -50%) translateZ(3px)',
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
                                            }}
                                        >
                                            {/* MENU Top Control */}
                                            <button
                                                type="button"
                                                onClick={() => setPreviewTrackIdx((i) => (i + 1) % PREVIEW_TRACKS.length)}
                                                className={`absolute top-[6.5%] left-1/2 -translate-x-1/2 px-2 py-1 text-[8px] font-bold tracking-[0.08em] transition-opacity hover:opacity-100 cursor-pointer ${
                                                    clickwheelColor === 'silver'
                                                        ? 'text-black/45'
                                                        : 'text-white/70'
                                                }`}
                                                title="Дараагийн дуу үзэх"
                                            >
                                                MENU
                                            </button>

                                            {/* Previous Bottom-Left Control */}
                                            <button
                                                type="button"
                                                onClick={() => setPreviewTrackIdx((i) => (i - 1 + PREVIEW_TRACKS.length) % PREVIEW_TRACKS.length)}
                                                className={`absolute left-[6%] top-1/2 -translate-y-1/2 p-1.5 transition-opacity hover:opacity-100 cursor-pointer ${
                                                    clickwheelColor === 'silver'
                                                        ? 'text-black/45'
                                                        : 'text-white/70'
                                                }`}
                                                aria-label="Өмнөх дуу"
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
                                                onClick={() => setPreviewTrackIdx((i) => (i + 1) % PREVIEW_TRACKS.length)}
                                                className={`absolute right-[6%] top-1/2 -translate-y-1/2 p-1.5 transition-opacity hover:opacity-100 cursor-pointer ${
                                                    clickwheelColor === 'silver'
                                                        ? 'text-black/45'
                                                        : 'text-white/70'
                                                }`}
                                                aria-label="Дараагийн дуу"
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
                                                onClick={() => setPreviewPlaying((p) => !p)}
                                                className={`absolute bottom-[6.5%] left-1/2 -translate-x-1/2 p-1 transition-opacity hover:opacity-100 cursor-pointer ${
                                                    clickwheelColor === 'silver'
                                                        ? 'text-black/45'
                                                        : 'text-white/70'
                                                }`}
                                                aria-label="Тоглуулах эсвэл зогсоох"
                                            >
                                                <svg width="12" height="8" viewBox="0 0 15 10" fill="currentColor">
                                                    <polygon points="0,1 0,9 6.5,5" />
                                                    <rect x="8.5" y="1.2" width="2" height="7.6" rx="0.4" />
                                                    <rect x="12" y="1.2" width="2" height="7.6" rx="0.4" />
                                                </svg>
                                            </button>

                                            {/* Concave Shaded Center Button (36.74% of wheel) */}
                                            <button
                                                type="button"
                                                onClick={() => setPreviewTrackIdx((i) => (i + 1) % PREVIEW_TRACKS.length)}
                                                aria-label="Дуу солих"
                                                className="rounded-full transition-all duration-300 active:scale-95 cursor-pointer"
                                                style={{
                                                    width: '36.74%',
                                                    aspectRatio: '1 / 1',
                                                    background: getCenterGradient(),
                                                    boxShadow:
                                                        centerColor === 'silver' || centerColor === 'gold' || centerColor === 'yellow'
                                                            ? '0 0 0 1px rgba(0,0,0,0.12), inset 0 2px 5px rgba(0,0,0,0.16), inset 0 -1px 2px rgba(255,255,255,0.45)'
                                                            : '0 0 0 1px rgba(0,0,0,0.45), inset 0 2px 6px rgba(0,0,0,0.55), inset 0 -1px 2px rgba(255,255,255,0.12)',
                                                }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Backplate Indicator */}
                            <div className="mt-4 text-center">
                                <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-widest leading-relaxed block">
                                    {getBackplateName()}
                                </span>
                                <span className="text-[9px] text-neutral-500 mt-0.5 block">
                                    Дугуй товч дээр дарж дуу солих боломжтой
                                </span>
                            </div>

                            {/* Selected Backplate Image Preview */}
                            {backplateOption !== 'none' && (
                                <div className="mt-4 w-full flex flex-col items-center border-t border-white/5 pt-4">
                                    <span className="text-[9px] font-mono text-neutral-500 uppercase tracking-wider mb-2">Арын гэр (Backplate View)</span>
                                    <div className="w-44 h-64 bg-neutral-950/40 rounded-2xl overflow-hidden flex items-center justify-center border border-white/5 p-2">
                                        <img 
                                            src={BACKPLATE_OPTIONS.find(b => b.id === backplateOption)?.image} 
                                            alt="Backplate Preview" 
                                            className="h-full w-auto object-contain rounded-xl hover:scale-105 transition-transform cursor-zoom-in"
                                            onClick={() => {
                                                const selected = BACKPLATE_OPTIONS.find(b => b.id === backplateOption);
                                                if (selected) {
                                                    setActivePhoto({ url: selected.image, title: selected.name, filename: selected.image.substring(1) });
                                                }
                                            }}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Customizer Panel Column */}
                    <div className="lg:col-span-7">
                        <AnimatePresence mode="wait">
                            {status === 'success' ? (
                                <motion.div 
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    className="bg-neutral-900/40 border border-emerald-500/20 rounded-3xl p-8 text-center"
                                >
                                    <div className="w-16 h-16 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-full flex items-center justify-center text-3xl mx-auto mb-6">
                                        ✓
                                    </div>
                                    <h2 className="text-2xl font-bold text-white">Амжилттай илгээгдлээ!</h2>
                                    <p className="text-neutral-400 mt-2 text-sm max-w-sm mx-auto">
                                        Таны захиалгын мэдээлэл хүлээж авагчийн имэйл хаяг руу амжилттай илгээгдлээ. Бид тун удахгүй холбогдох болно.
                                    </p>
                                    
                                    <div className="mt-8 p-4 bg-neutral-950/60 rounded-xl text-left border border-white/5 max-w-md mx-auto">
                                        <h4 className="text-xs font-mono uppercase text-indigo-400 mb-2">Захиалгын мэдээлэл</h4>
                                        <div className="text-xs space-y-1.5 text-neutral-300">
                                            <p><strong className="text-white">Нэр:</strong> {name}</p>
                                            <p><strong className="text-white">Утас:</strong> {phone}</p>
                                            <p><strong className="text-white">Хүргэлт:</strong> Шууд авна (Хүргэлтгүй)</p>
                                            <p><strong className="text-white">Нийт төлбөр:</strong> {totalPrice.toLocaleString()} ₮</p>
                                            <div className="mt-4 pt-3 border-t border-white/5 text-[11px] text-neutral-400 whitespace-pre-line leading-relaxed">
                                                {getSelectedPartsSummary()}
                                            </div>
                                        </div>
                                    </div>

                                    <button 
                                        type="button"
                                        onClick={() => {
                                            setStatus('idle');
                                            setName('');
                                            setPhone('');
                                            setNotes('');
                                            setStorageOption('none');
                                            setBatteryOption('battery_650');
                                            setBackplateOption('backplate_silver');
                                        }}
                                        className="mt-8 px-6 py-2.5 bg-white text-black font-semibold text-sm rounded-xl hover:bg-neutral-200 transition-colors cursor-pointer"
                                    >
                                        Дахин аялуулах
                                    </button>
                                </motion.div>
                            ) : (
                                <form onSubmit={handleSubmit} className="space-y-8">
                                    {/* Upgrade Options Card */}
                                    <div className="bg-neutral-900/80 md:bg-neutral-900/20 md:backdrop-blur-xl border border-white/5 rounded-3xl p-6 md:p-8 space-y-6">
                                        <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                                            <span className="w-2 h-2 rounded-full bg-indigo-500" />
                                            1. Эд анги болон Сайжруулалтууд (Upgrades)
                                        </h3>

                                        <div className="space-y-6">
                                            {/* Category 1: Front design & LCD */}
                                            <div className="space-y-4">
                                                <h4 className="text-xs font-mono uppercase text-indigo-400 tracking-wider">1.1 Урд хэсэг болон Дэлгэц (Front & Screen)</h4>
                                                <div className="space-y-3">
                                                    {OTHER_PARTS.filter(p => p.category === 'parts' && ['lcd', 'faceplate', 'center', 'clickwheel', 'headphone_jack'].includes(p.id)).map((part) => (
                                                        <div 
                                                            key={part.id}
                                                            onClick={() => handlePartToggle(part.id)}
                                                            className={`p-4 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 select-none cursor-pointer ${
                                                                selectedParts[part.id] 
                                                                    ? 'bg-indigo-950/20 border-indigo-500/40 shadow-[0_0_15px_rgba(99,102,241,0.05)]' 
                                                                    : 'bg-neutral-900/10 border-white/5 hover:border-white/10'
                                                            }`}
                                                        >
                                                            <div className="flex items-start gap-4">
                                                                <div className={`w-5 h-5 rounded-md border flex items-center justify-center mt-1 shrink-0 transition-all ${
                                                                    selectedParts[part.id]
                                                                        ? 'bg-indigo-600 border-indigo-500 text-white'
                                                                        : 'border-neutral-700'
                                                                }`}>
                                                                    {selectedParts[part.id] && <span className="text-[10px]">✓</span>}
                                                                </div>
                                                                <div>
                                                                    <h4 className="font-bold text-sm text-neutral-100">{part.name}</h4>
                                                                    <p className="text-xs text-neutral-400 mt-1 max-w-md leading-relaxed">{part.description}</p>
                                                                    
                                                                    {part.image && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                setActivePhoto({ url: part.image, title: part.name, filename: part.image.substring(1) });
                                                                            }}
                                                                            className="mt-2 text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1.5 transition-colors cursor-pointer w-fit"
                                                                        >
                                                                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                                                                                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                                                                                <circle cx="12" cy="13" r="4"></circle>
                                                                            </svg>
                                                                            Зураг харах (View Photo)
                                                                        </button>
                                                                    )}

                                                                    {/* Color selections if enabled */}
                                                                    {selectedParts[part.id] && part.hasColor && (
                                                                        <div 
                                                                            className="flex gap-2.5 mt-3 items-center"
                                                                            onClick={(e) => e.stopPropagation()} // Stop click bubbling
                                                                        >
                                                                            <span className="text-[11px] text-neutral-400 font-mono">Өнгө:</span>
                                                                            {(part.id === 'faceplate' 
                                                                                ? ['black', 'silver', 'gold', 'blue', 'green', 'red', 'purple']
                                                                                : ['black', 'silver', 'red']
                                                                            ).map((color) => {
                                                                                let bg = '#1a1a1a';
                                                                                if (color === 'gold') bg = '#d4af37';
                                                                                else if (color === 'silver') bg = '#c0c0c0';
                                                                                else if (color === 'blue') bg = '#2563eb';
                                                                                else if (color === 'green') bg = '#16a34a';
                                                                                else if (color === 'red') bg = '#dc2626';
                                                                                else if (color === 'purple') bg = '#9333ea';
                                                                                else if (color === 'yellow') bg = '#eab308';
                                                                                return (
                                                                                    <button
                                                                                        key={color}
                                                                                        type="button"
                                                                                        onClick={() => {
                                                                                            if (part.id === 'faceplate') setFaceplateColor(color);
                                                                                            if (part.id === 'clickwheel') setClickwheelColor(color);
                                                                                        }}
                                                                                        className={`w-5 h-5 rounded-full border transition-all relative ${
                                                                                            (part.id === 'faceplate' ? faceplateColor === color : clickwheelColor === color)
                                                                                                ? 'ring-2 ring-indigo-500 border-transparent scale-110'
                                                                                                : 'border-white/20'
                                                                                        }`}
                                                                                        style={{ background: bg }}
                                                                                        title={color.toUpperCase()}
                                                                                    />
                                                                                );
                                                                            })}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            <div className="text-right shrink-0">
                                                                <span className="text-sm font-semibold text-indigo-300 font-mono">
                                                                    +{part.price.toLocaleString()} ₮
                                                                </span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Category 2: Storage Upgrades */}
                                            <div className="space-y-4 border-t border-white/5 pt-6">
                                                <h4 className="text-xs font-mono uppercase text-indigo-400 tracking-wider">1.2 Багтаамж (Storage & SD Card)</h4>
                                                
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                    {STORAGE_OPTIONS.map((opt) => (
                                                        <div
                                                            key={opt.id}
                                                            onClick={() => setStorageOption(opt.id)}
                                                            className={`p-4 rounded-xl border transition-all cursor-pointer select-none flex flex-col justify-between ${
                                                                storageOption === opt.id
                                                                    ? 'bg-indigo-950/20 border-indigo-500/40 shadow-[0_0_15px_rgba(99,102,241,0.05)]'
                                                                    : 'bg-neutral-900/10 border-white/5 hover:border-white/10'
                                                            }`}
                                                        >
                                                            <div>
                                                                <div className="flex justify-between items-start gap-2">
                                                                    <span className="font-bold text-sm text-neutral-100">{opt.name}</span>
                                                                    <span className="text-xs font-semibold text-indigo-300 font-mono whitespace-nowrap">
                                                                        {opt.price > 0 ? `+${opt.price.toLocaleString()} ₮` : 'Үндсэн'}
                                                                    </span>
                                                                </div>
                                                                <p className="text-xs text-neutral-400 mt-1 leading-relaxed">{opt.description}</p>
                                                            </div>
                                                            {opt.image && opt.id !== 'none' && (
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setActivePhoto({ url: opt.image, title: opt.name, filename: opt.image.substring(1) });
                                                                    }}
                                                                    className="mt-3 text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1.5 transition-colors cursor-pointer w-fit"
                                                                >
                                                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                                                                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                                                                        <circle cx="12" cy="13" r="4"></circle>
                                                                    </svg>
                                                                    Зураг харах
                                                                </button>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>

                                                {/* SD card helpers: Adapter & Bypass limit */}
                                                {storageOption !== 'none' && (
                                                    <div className="space-y-3 mt-4 p-4 bg-neutral-950/40 rounded-2xl border border-white/5">
                                                        <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest block mb-2">Шаардлагатай Дагалдах Сонголтууд:</span>
                                                        
                                                        {OTHER_PARTS.filter(p => ['adapter', 'bypass'].includes(p.id)).map((part) => {
                                                            const isLocked = (part.id === 'adapter' && storageOption !== 'none') ||
                                                                            (part.id === 'bypass' && (storageOption === 'sd_256' || storageOption === 'sd_512'));
                                                            return (
                                                                <div 
                                                                    key={part.id}
                                                                    onClick={() => !isLocked && handlePartToggle(part.id)}
                                                                    className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-4 select-none ${
                                                                        isLocked ? 'cursor-default' : 'cursor-pointer'
                                                                    } ${
                                                                        selectedParts[part.id] 
                                                                            ? 'bg-indigo-950/10 border-indigo-500/20 text-neutral-100' 
                                                                            : 'bg-neutral-900/5 border-white/5 text-neutral-400' + (isLocked ? '' : ' hover:border-white/10')
                                                                    }`}
                                                                >
                                                                    <div className="flex items-center gap-3">
                                                                        <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-all ${
                                                                            selectedParts[part.id]
                                                                                ? 'bg-indigo-600 border-indigo-500 text-white'
                                                                                : 'border-neutral-700'
                                                                        }`}>
                                                                            {selectedParts[part.id] && <span className="text-[8px]">✓</span>}
                                                                        </div>
                                                                        <div>
                                                                            <span className="font-bold text-xs">{part.name}</span>
                                                                            <span className="text-[10px] text-neutral-500 ml-2">({part.description})</span>
                                                                        </div>
                                                                    </div>
                                                                    <div className="text-right shrink-0">
                                                                        <span className="text-xs font-semibold font-mono text-indigo-300">
                                                                            +{part.price.toLocaleString()} ₮
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Category 3: Battery Option */}
                                            <div className="space-y-4 border-t border-white/5 pt-6">
                                                <h4 className="text-xs font-mono uppercase text-indigo-400 tracking-wider">1.3 Батарей (Battery Option)</h4>
                                                
                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                    {BATTERY_OPTIONS.map((opt) => {
                                                        const isBattery2000Disabled = opt.id === 'battery_2000' && storageOption === 'none';
                                                        return (
                                                            <div
                                                                key={opt.id}
                                                                onClick={() => {
                                                                    if (isBattery2000Disabled) {
                                                                        alert('Үндсэн хатуу дискийг (Stock HDD) солихгүйгээр 2000mAh өндөр багтаамжтай батарей суулгах зайгүй тул боломжгүй. Та эхлээд хатуу дискийг SD карт болгож солих сонголтыг хийнэ үү.');
                                                                        return;
                                                                    }
                                                                    setBatteryOption(opt.id);
                                                                }}
                                                                className={`p-4 rounded-xl border transition-all select-none flex flex-col justify-between ${
                                                                    isBattery2000Disabled
                                                                        ? 'opacity-45 cursor-not-allowed bg-neutral-950/20 border-white/5'
                                                                        : batteryOption === opt.id
                                                                            ? 'bg-indigo-950/20 border-indigo-500/40 shadow-[0_0_15px_rgba(99,102,241,0.05)] cursor-pointer'
                                                                            : 'bg-neutral-900/10 border-white/5 hover:border-white/10 cursor-pointer'
                                                                }`}
                                                            >
                                                                <div>
                                                                    <div className="flex justify-between items-start gap-2">
                                                                        <span className="font-bold text-sm text-neutral-100">{opt.name}</span>
                                                                    </div>
                                                                    <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed">{opt.description}</p>
                                                                    {isBattery2000Disabled && (
                                                                        <p className="text-[10px] text-amber-400/90 font-mono mt-2 flex items-center gap-1 font-semibold">
                                                                            ⚠️ Хатуу диск солих шаардлагатай
                                                                        </p>
                                                                    )}
                                                                </div>
                                                                
                                                                <div className="mt-3 flex items-center justify-between">
                                                                    <span className="text-xs font-semibold text-indigo-300 font-mono">
                                                                        {opt.price > 0 ? `+${opt.price.toLocaleString()} ₮` : 'Үндсэн'}
                                                                    </span>
                                                                    {opt.image && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                setActivePhoto({ url: opt.image, title: opt.name, filename: opt.image.substring(1) });
                                                                            }}
                                                                            className="text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1 transition-colors cursor-pointer"
                                                                        >
                                                                            Зураг
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>

                                            {/* Category 4: Backplate Option */}
                                            <div className="space-y-4 border-t border-white/5 pt-6">
                                                <h4 className="text-xs font-mono uppercase text-indigo-400 tracking-wider">1.4 Арын гэр (Backplate Option)</h4>
                                                
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                                    {BACKPLATE_OPTIONS.map((opt) => (
                                                        <div
                                                            key={opt.id}
                                                            onClick={() => setBackplateOption(opt.id)}
                                                            className={`p-4 rounded-xl border transition-all cursor-pointer select-none flex flex-col justify-between ${
                                                                backplateOption === opt.id
                                                                    ? 'bg-indigo-950/20 border-indigo-500/40 shadow-[0_0_15px_rgba(99,102,241,0.05)]'
                                                                    : 'bg-neutral-900/10 border-white/5 hover:border-white/10'
                                                            }`}
                                                        >
                                                            <div>
                                                                <span className="font-bold text-sm text-neutral-100 block">{opt.name}</span>
                                                                <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed">{opt.description}</p>
                                                            </div>
                                                            
                                                            <div className="mt-3 flex items-center justify-between">
                                                                <span className="text-xs font-semibold text-indigo-300 font-mono">
                                                                    {opt.price > 0 ? `+${opt.price.toLocaleString()} ₮` : 'Үндсэн'}
                                                                </span>
                                                                {opt.image && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            setActivePhoto({ url: opt.image, title: opt.name, filename: opt.image.substring(1) });
                                                                        }}
                                                                        className="text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1 transition-colors cursor-pointer"
                                                                    >
                                                                        Зураг
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Category 5: Case / Protection */}
                                            <div className="space-y-4 border-t border-white/5 pt-6">
                                                <h4 className="text-xs font-mono uppercase text-indigo-400 tracking-wider">1.5 Хамгаалалт болон Кэйс (Case & Protection)</h4>
                                                
                                                {OTHER_PARTS.filter(p => p.id === 'case').map((part) => (
                                                    <div 
                                                        key={part.id}
                                                        onClick={() => handlePartToggle(part.id)}
                                                        className={`p-4 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 select-none cursor-pointer ${
                                                            selectedParts[part.id] 
                                                                ? 'bg-indigo-950/20 border-indigo-500/40 shadow-[0_0_15px_rgba(99,102,241,0.05)]' 
                                                                : 'bg-neutral-900/10 border-white/5 hover:border-white/10'
                                                        }`}
                                                    >
                                                        <div className="flex items-start gap-4">
                                                            <div className={`w-5 h-5 rounded-md border flex items-center justify-center mt-1 shrink-0 transition-all ${
                                                                selectedParts[part.id]
                                                                    ? 'bg-indigo-600 border-indigo-500 text-white'
                                                                    : 'border-neutral-700'
                                                            }`}>
                                                                {selectedParts[part.id] && <span className="text-[10px]">✓</span>}
                                                            </div>
                                                            <div>
                                                                <h4 className="font-bold text-sm text-neutral-100">{part.name}</h4>
                                                                <p className="text-xs text-neutral-400 mt-1 max-w-md leading-relaxed">{part.description}</p>
                                                                
                                                                {part.image && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            setActivePhoto({ url: part.image, title: part.name, filename: part.image.substring(1) });
                                                                        }}
                                                                        className="mt-2 text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1.5 transition-colors cursor-pointer w-fit"
                                                                    >
                                                                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                                                                            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                                                                            <circle cx="12" cy="13" r="4"></circle>
                                                                        </svg>
                                                                        Зураг харах
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <div className="text-right shrink-0">
                                                            <span className="text-sm font-semibold text-indigo-300 font-mono">
                                                                +{part.price.toLocaleString()} ₮
                                                            </span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Checkout & Contact Information */}
                                    <div className="bg-neutral-900/80 md:bg-neutral-900/20 md:backdrop-blur-xl border border-white/5 rounded-3xl p-6 md:p-8 space-y-6">
                                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                            <span className="w-2 h-2 rounded-full bg-indigo-500" />
                                            2. Захиалагчийн мэдээлэл (Customer Details)
                                        </h3>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <label className="text-xs font-mono uppercase text-neutral-400">Нэр (Name) *</label>
                                                <input 
                                                    type="text" 
                                                    required
                                                    placeholder="Нэрээ оруулна уу" 
                                                    value={name}
                                                    onChange={(e) => setName(e.target.value)}
                                                    className="w-full px-4 py-3 bg-neutral-950 border border-white/5 hover:border-white/10 focus:border-indigo-500 focus:outline-none rounded-xl text-sm transition-all"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-xs font-mono uppercase text-neutral-400">Утасны дугаар (Phone) *</label>
                                                <input 
                                                    type="tel" 
                                                    required
                                                    placeholder="Утасны дугаараа оруулна уу" 
                                                    value={phone}
                                                    onChange={(e) => setPhone(e.target.value)}
                                                    className="w-full px-4 py-3 bg-neutral-950 border border-white/5 hover:border-white/10 focus:border-indigo-500 focus:outline-none rounded-xl text-sm transition-all"
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-xs font-mono uppercase text-neutral-400">Тэмдэглэл / Нэмэлт тайлбар (Notes)</label>
                                            <textarea 
                                                rows="3"
                                                placeholder="Жишээ: Click Wheel өнгийг Silver болгож, Faceplate-ийг алтан өнгөөр солино уу..." 
                                                value={notes}
                                                onChange={(e) => setNotes(e.target.value)}
                                                className="w-full px-4 py-3 bg-neutral-950 border border-white/5 hover:border-white/10 focus:border-indigo-500 focus:outline-none rounded-xl text-sm transition-all resize-none"
                                            />
                                        </div>
                                    </div>

                                    {/* Payment & Contact Info Card */}
                                    <div className="bg-neutral-900/80 md:bg-neutral-900/20 md:backdrop-blur-xl border border-white/5 rounded-3xl p-6 md:p-8 space-y-4">
                                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                            <span className="w-2 h-2 rounded-full bg-indigo-500" />
                                            3. Төлбөр хийх болон Холбоо барих мэдээлэл (Payment & Contact)
                                        </h3>
                                        
                                        <div>
                                            <h4 className="text-xs font-mono uppercase text-indigo-400 mb-2">Шилжүүлэг хийх дансууд:</h4>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="p-4 bg-neutral-950/40 rounded-2xl border border-white/5 flex flex-col justify-between">
                                                    <span className="text-[10px] font-mono text-neutral-500">Хаан Банк (Чулуунбаатар)</span>
                                                    <span className="text-base font-bold text-white mt-1">MN13000500 5111 573 367</span>
                                                </div>
                                                <div className="p-4 bg-neutral-950/40 rounded-2xl border border-white/5 flex flex-col justify-between">
                                                    <span className="text-[10px] font-mono text-neutral-500">М Банк (Чулуунбаатар)</span>
                                                    <span className="text-base font-bold text-white mt-1">MN53003900 8000 9696 99</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="pt-2">
                                            <h4 className="text-xs font-mono uppercase text-indigo-400 mb-2">Холбоо барих мэдээлэл:</h4>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                <a
                                                    href="tel:60421111"
                                                    className="p-4 bg-neutral-950/40 hover:bg-neutral-900/60 rounded-2xl border border-white/5 hover:border-indigo-500/20 transition-all flex flex-col justify-between group"
                                                >
                                                    <span className="text-[10px] font-mono text-neutral-500 group-hover:text-indigo-400 transition-colors">Утасны дугаар</span>
                                                    <span className="text-base font-bold text-white mt-1">60421111</span>
                                                </a>
                                                <a 
                                                    href="https://facebook.com/iPodMongolia" 
                                                    target="_blank" 
                                                    rel="noopener noreferrer"
                                                    className="p-4 bg-neutral-950/40 hover:bg-neutral-900/60 rounded-2xl border border-white/5 hover:border-indigo-500/20 transition-all flex flex-col justify-between group cursor-pointer"
                                                >
                                                    <span className="text-[10px] font-mono text-neutral-500 group-hover:text-indigo-400 transition-colors">Facebook хуудас</span>
                                                    <span className="text-base font-bold text-white mt-1 flex items-center gap-1 group-hover:text-indigo-300 transition-colors">
                                                        facebook.com/iPodMongolia
                                                        <span className="text-xs text-neutral-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform">↗</span>
                                                    </span>
                                                </a>
                                                <a
                                                    href="mailto:info@ipodmongolia.store"
                                                    className="sm:col-span-2 p-4 bg-neutral-950/40 hover:bg-neutral-900/60 rounded-2xl border border-white/5 hover:border-indigo-500/20 transition-all flex flex-col justify-between group"
                                                >
                                                    <span className="text-[10px] font-mono text-neutral-500 group-hover:text-indigo-400 transition-colors">Имэйл хаяг</span>
                                                    <span className="text-sm lg:text-[15px] font-bold text-white mt-1 break-all group-hover:text-indigo-300 transition-colors">
                                                        info@ipodmongolia.store
                                                    </span>
                                                </a>
                                            </div>
                                        </div>

                                        <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 text-xs text-amber-300/90 leading-relaxed space-y-1.5 mt-2">
                                            <p>⚠️ <strong>Санамж:</strong> Олон улсын тээврээс шалтгаалж, бүтээгдэхүүн бэлэн болох хугацаа янз бүр байж болно.</p>
                                            <p>💳 Төлбөрийг дансанд хийснээр захиалга баталгаажна.</p>
                                        </div>
                                    </div>

                                    {/* Consent Checkbox */}
                                    <div className="bg-neutral-900/80 md:bg-neutral-900/20 md:backdrop-blur-xl border border-white/5 rounded-3xl p-6 md:p-8 flex items-start gap-4 shadow-md">
                                        <div className="flex items-center h-5 mt-0.5">
                                            <input
                                                id="agree-warranty"
                                                name="agree-warranty"
                                                type="checkbox"
                                                checked={agreeWarranty}
                                                onChange={(e) => setAgreeWarranty(e.target.checked)}
                                                className="w-5 h-5 text-indigo-600 bg-neutral-950 border-white/10 rounded focus:ring-indigo-500 cursor-pointer"
                                            />
                                        </div>
                                        <label htmlFor="agree-warranty" className="text-sm text-neutral-300 leading-relaxed select-none cursor-pointer">
                                            Би үйлчилгээний <button type="button" onClick={() => setShowWarrantyModal(true)} className="text-indigo-400 hover:text-indigo-300 underline font-semibold cursor-pointer">баталгааны нөхцөл</button>-ийг уншиж танилцсан бөгөөд зөвшөөрч байна.
                                        </label>
                                    </div>

                                    {/* Total Price Widget & Submit Button */}
                                    <div className="bg-neutral-900/30 border border-white/5 rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl">
                                        <div>
                                            <span className="text-xs font-mono uppercase text-neutral-500">Нийт дүн (Total Amount)</span>
                                            <div className="flex items-baseline gap-2 mt-1">
                                                <span className="text-3xl font-extrabold text-white tracking-tight font-mono">
                                                    {totalPrice.toLocaleString()} ₮
                                                </span>
                                            </div>
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={status === 'loading' || !agreeWarranty}
                                            className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-white font-bold rounded-xl text-sm tracking-wide shadow-[0_4px_20px_rgba(99,102,241,0.3)] hover:shadow-[0_4px_25px_rgba(99,102,241,0.5)] shrink-0 flex items-center justify-center gap-2 cursor-pointer"
                                        >
                                            {status === 'loading' ? (
                                                <>
                                                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                    </svg>
                                                    Илгээж байна...
                                                </>
                                            ) : (
                                                'Захиалах (Submit Order)'
                                            )}
                                        </button>
                                    </div>
                                    
                                    {status === 'error' && (
                                        <div className="text-red-400 text-xs font-mono text-center">
                                            Захиалга илгээхэд алдаа гарлаа. Та дахин оролдоно уу.
                                        </div>
                                    )}
                                </form>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </div>

            {/* Lightbox Modal */}
            <AnimatePresence>
                {activePhoto && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setActivePhoto(null)}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 cursor-zoom-out"
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            transition={{ type: "spring", duration: 0.4 }}
                            onClick={(e) => e.stopPropagation()}
                            className="relative max-w-4xl w-full bg-neutral-900/90 border border-white/10 rounded-3xl overflow-hidden shadow-2xl p-6 cursor-default flex flex-col max-h-[95vh] overflow-y-auto"
                        >
                            {/* Close Button */}
                            <button
                                type="button"
                                onClick={() => setActivePhoto(null)}
                                className="absolute top-4 right-4 bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-400 hover:text-white p-2 rounded-full transition-all cursor-pointer z-10"
                                title="Хаах"
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="18" y1="6" x2="6" y2="18"></line>
                                    <line x1="6" y1="6" x2="18" y2="18"></line>
                                </svg>
                            </button>

                            {/* Title & Info */}
                            <div className="mb-4">
                                <h3 className="text-base font-bold text-white tracking-wide pr-10">{activePhoto.title}</h3>
                                <p className="text-[10px] text-neutral-500 font-mono mt-0.5">Файлын зам: public/{activePhoto.filename}</p>
                            </div>

                            {/* Image Container */}
                            <div className="relative w-full bg-neutral-950/40 rounded-2xl overflow-hidden flex items-center justify-center border border-white/5 p-2 min-h-[300px]">
                                {!imageError ? (
                                    <img
                                        src={activePhoto.url}
                                        alt={activePhoto.title}
                                        onError={() => setImageError(true)}
                                        className="max-h-[75vh] max-w-full object-contain rounded-xl shadow-md"
                                    />
                                ) : (
                                    <div className="p-6 text-center max-w-md flex flex-col items-center gap-4">
                                        <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center text-xl shrink-0">
                                            ⚠️
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-white text-sm">Зураг оруулаагүй байна</h4>
                                            <p className="text-xs text-neutral-400 mt-2 leading-relaxed">
                                                Энэ эд ангийн бодит зургийг харуулахын тулд төслийн <code className="bg-neutral-800 px-1.5 py-0.5 rounded text-neutral-200 text-[11px] font-mono">public/</code> хавтас руу <code className="bg-neutral-800 px-1.5 py-0.5 rounded text-indigo-300 text-[11px] font-mono">{activePhoto.filename}</code> нэртэй зураг байршуулах шаардлагатай.
                                            </p>
                                            <div className="mt-4 p-4 bg-neutral-950 rounded-2xl text-left border border-white/5">
                                                <span className="text-[10px] text-indigo-400 font-mono block mb-1">ЗААВАР (HOW TO ADD):</span>
                                                <ol className="text-[10px] text-neutral-400 list-decimal pl-4 space-y-1.5">
                                                    <li>Зургийн файлыг <code className="text-neutral-200 font-mono">{activePhoto.filename}</code> гэж нэрлэх.</li>
                                                    <li>Үүнийг <code className="text-neutral-200 font-mono">public/</code> хавтсанд хуулах.</li>
                                                    <li>Өөрчлөлтийг GitHub-руу commit, push хийж байршуулах.</li>
                                                </ol>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Warranty Terms Modal */}
            <AnimatePresence>
                {showWarrantyModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setShowWarrantyModal(false)}
                        className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            transition={{ type: "spring", duration: 0.4 }}
                            onClick={(e) => e.stopPropagation()}
                            className="relative max-w-2xl w-full bg-neutral-900 border border-white/10 rounded-3xl overflow-hidden shadow-2xl p-6 md:p-8 cursor-default flex flex-col max-h-[85vh] overflow-y-auto"
                        >
                            {/* Close Button */}
                            <button
                                type="button"
                                onClick={() => setShowWarrantyModal(false)}
                                className="absolute top-4 right-4 bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-400 hover:text-white p-2 rounded-full transition-all cursor-pointer z-10"
                                title="Хаах"
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="18" y1="6" x2="6" y2="18"></line>
                                    <line x1="6" y1="6" x2="18" y2="18"></line>
                                </svg>
                            </button>

                            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                                Үйлчилгээний баталгааны нөхцөл
                            </h3>

                            <div className="space-y-6 text-sm text-neutral-300 leading-relaxed overflow-y-auto pr-2">
                                {/* Danger/Warning Banner */}
                                <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 text-xs text-amber-300/90 leading-relaxed space-y-2">
                                    <h4 className="font-bold flex items-center gap-1.5 text-amber-400 text-sm">
                                        ⚠️ АНХААРУУЛГА & ХАРИУЦЛАГЫН ХЯЗГААРЛАЛТ:
                                    </h4>
                                    <p>• <strong>Мэдээлэл устах санамж:</strong> iPod-ны хатуу дискийг солих үед доторх бүх дуу хөгжим, мэдээлэл устахыг анхааруулж байна. Засварт өгөхөөс өмнө өөрийн дуу хөгжмийг нөөцөлж (backup) авна уу.</p>
                                    <p>• <strong>Засвар хийх явц болон дараах эрсдэл:</strong> iPod Classic нь 15-20 жилийн настай хуучны төхөөрөмж тул <strong>засвар хийх (задлах, угсрах) явцад</strong> болон засварын дараа солихоор тохироогүй бусад дотоод эд ангиуд (эх хавтангийн чип, дотоод холбогч утас, хэврэгшсэн хуванцар бэхэлгээ г.м) элэгдлийн улмаас өөрөө ажиллагаагүй болох, эвдрэх эрсдэлтэй. <strong>iPod Mongolia нь зөвхөн захиалсан шинэ эд анги болон сольсон ажилдаа хариуцлага хүлээх бөгөөд засварын явцад болон засварын дараа хуучин эд ангиудын элэгдлээс үүдэлтэй үүссэн гэмтэл, ажиллагааны доголдлыг хариуцахгүй.</strong> Үүнээс үүсэх эрсдэлийг захиалагч өөрөө бүрэн хариуцна.</p>
                                </div>

                                <div className="space-y-4">
                                    <h4 className="font-bold text-white text-sm">📜 Баталгаат засварт хамаарахгүй нөхцөлүүд:</h4>
                                    <p className="text-xs text-neutral-400">Шинээр сольсон эд анги болон угсралтын ажилд баталгаа гаргах боловч дараах тохиолдлуудад баталгаа хүчингүй болно:</p>
                                    <ol className="list-decimal pl-5 space-y-3 text-xs md:text-sm">
                                        <li>iPod болон түүний эд анги, нэмэлт хэрэгслийг хэрэглэгчид хүлээлгэн өгсөн өдрийн дараа үүссэн механик гэмтэл (нүдэнд ил харагдахуйцаар хагарсан, хайлсан, цуурсан, сэв суусан, тасарсан, шалбарсан, мурийлт тахийлт үүссэн, ус чийг болон шингэн биет орсон, цахилгаан тэжээлийн гэмтэл).</li>
                                        <li>Гэмтэл нь вирус түүнтэй адилтгах программаас үүдсэн, мэргэжлийн бус аргаар программ хангамж уншуулсан, программ хангамжийн үндсэн тохиргоог өөрчлөх эсвэл дахин хуурамч программ хангамж суулгасан.</li>
                                        <li>Баталгаат хугацаандаа &quot;iPod Mongolia&quot;-оос өөр албан ёсны бус засвар үйлчилгээний төв, хувь хүнээр засуулсан, оношлуулах байдлаар задарсан.</li>
                                        <li>Ахуйн болон хувийн хэрэгцээнд зориулсан барааг үйлдвэрийн болон зориулалтын бусаар ашигласан, ашиглах заавар зөрчсөн.</li>
                                        <li>iPod болон түүний эд анги, нэмэлт хэрэгслийн ашиглалтын зөвлөмжийг зөрчсөнөөс үүссэн болон элэгдэж хуучирсантай холбоотой эвдрэл гэмтэл.</li>
                                    </ol>
                                </div>
                            </div>

                            {/* Footer Actions */}
                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/5 mt-6 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setShowWarrantyModal(false)}
                                    className="px-5 py-2.5 rounded-xl border border-white/10 hover:bg-white/5 text-neutral-400 hover:text-white transition-all text-xs font-semibold cursor-pointer"
                                >
                                    Хаах (Close)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setAgreeWarranty(true);
                                        setShowWarrantyModal(false);
                                    }}
                                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-all text-xs cursor-pointer shadow-[0_4px_15px_rgba(99,102,241,0.2)]"
                                >
                                    Уншиж танилцлаа (Accept)
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
