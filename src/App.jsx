import './index.css';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import { isIpodDedicatedSite } from './utils/siteDomain';

const GargantuaPage = lazy(() =>
    import('./components/GargantuaPage').then((m) => ({ default: m.GargantuaPage }))
);
const RadiantPage = lazy(() =>
    import('./components/RadiantPage').then((m) => ({ default: m.RadiantPage }))
);
const IpodDannyPage = lazy(() =>
    import('./components/IpodDannyPage').then((m) => ({ default: m.IpodDannyPage }))
);
const IpodStorePage = lazy(() =>
    import('./components/IpodStorePage').then((m) => ({ default: m.IpodStorePage }))
);
const IpodDemoPage = lazy(() =>
    import('./components/IpodDemoPage').then((m) => ({ default: m.IpodDemoPage }))
);
const IpodEmulatorPage = lazy(() =>
    import('./components/IpodEmulatorPage').then((m) => ({ default: m.IpodEmulatorPage }))
);

const ROUTE_TITLES = {
    '/': 'Endurance — Chuka',
    '/blackhole': 'Gargantua 3D — Chuka',
    '/radiant': 'Radiant Shader — Chuka',
    '/ipod': 'iPod Mongolia — iPod Classic Custom Modding',
    '/demo': 'iPod Mongolia — Интерактив iPod Симулятор',
    '/simulator': 'iPod Mongolia — Интерактив iPod Симулятор',
    '/emulator': 'iPod Mongolia — iPod Classic Эмулятор',
    '/ipod-mongolia': 'iPod Mongolia',
    '/ipodmongolia': 'iPod Mongolia',
};

function RouteEffects() {
    const { pathname, hash } = useLocation();
    const ipodOnly = isIpodDedicatedSite();

    useEffect(() => {
        const normalized = pathname.toLowerCase().replace(/\/+$/, '') || '/';
        if (ipodOnly) {
            if (normalized === '/emulator') {
                document.title = 'iPod Mongolia — iPod Classic Эмулятор';
            } else if (normalized === '/demo' || normalized === '/simulator') {
                document.title = 'iPod Mongolia — Интерактив iPod Симулятор';
            } else {
                document.title =
                    normalized === '/ipod' || normalized === '/mod' || normalized === '/modding'
                        ? 'iPod Mongolia — iPod Classic Custom Modding'
                        : 'iPod Mongolia';
            }
        } else {
            document.title = ROUTE_TITLES[normalized] || 'Chuka — iPod Mongolia & Endurance';
        }

        const origin = window.location.origin;
        let canonicalPath = normalized;
        if (ipodOnly) {
            if (normalized === '/emulator') {
                canonicalPath = '/emulator';
            } else if (normalized === '/demo' || normalized === '/simulator') {
                canonicalPath = '/demo';
            } else {
                canonicalPath =
                    normalized === '/ipod' || normalized === '/mod' || normalized === '/modding'
                        ? '/ipod'
                        : '/';
            }
        } else if (
            normalized === '/ipodmongolia' ||
            normalized === '/ipod-shop' ||
            normalized === '/shop' ||
            normalized === '/store'
        ) {
            canonicalPath = '/ipod-mongolia';
        } else if (normalized === '/mod' || normalized === '/modding') {
            canonicalPath = '/ipod';
        } else if (normalized === '/simulator') {
            canonicalPath = '/demo';
        }
        const canonicalEl = document.querySelector('link[rel="canonical"]');
        if (canonicalEl) {
            canonicalEl.setAttribute('href', `${origin}${canonicalPath}`);
        }

        if (hash) {
            const target = document.getElementById(hash.slice(1));
            if (target) {
                target.scrollIntoView({ behavior: 'smooth' });
            }
        } else {
            window.scrollTo(0, 0);
        }
    }, [pathname, hash, ipodOnly]);

    return null;
}

function RouteLoadingFallback() {
    return (
        <div
            className="min-h-screen w-full bg-[#030305] text-white/70 flex items-center justify-center font-mono text-xs tracking-[0.2em] uppercase"
            role="status"
            aria-live="polite"
        >
            Ачаалж байна...
        </div>
    );
}

function scrollToSection(e, id) {
    const element = document.getElementById(id);
    if (element) {
        e.preventDefault();
        element.scrollIntoView({ behavior: 'smooth' });
    }
}

export function VideoBackground() {
    const videoRef = useRef(null);

    useEffect(() => {
        const video = videoRef.current;
        if (video) {
            video.muted = true;
            video.defaultMuted = true;
            video.playsInline = true;
            video.load();
            const attemptPlay = () => {
                video.play().catch(error => {
                    console.log("Autoplay prevented by browser:", error);
                });
            };
            attemptPlay();

            // Failsafe: attempt to play on first user interaction if blocked
            window.addEventListener('click', attemptPlay, { once: true });
            return () => window.removeEventListener('click', attemptPlay);
        }
    }, []);

    return (
        <>
            <video
                ref={videoRef}
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                poster="/gargantua-poster.jpg"
                className="video-background"
            >
                <source src="/gargantua.webm" type="video/webm" />
                <source src="/gargantua_hq.mp4" type="video/mp4" />
            </video>
            <div className="hero-gradient-overlay" />
        </>
    );
}

function NavBar() {
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    return (
        <nav className="nav-header">
            <Link to="/" className="logo" style={{ color: 'white', textDecoration: 'none' }}>Endurance .</Link>
            
            {/* Desktop Links */}
            <div className="nav-links">
                <a href="/#hero" className="nav-link" onClick={(e) => scrollToSection(e, 'hero')}>Horizon</a>
                <Link to="/radiant" className="nav-link">Radiant</Link>
                <Link to="/ipod-mongolia" className="nav-link">iPod Shop</Link>
                <Link to="/ipod" className="nav-link">iPod Modding</Link>
                <a href="/portfolio/" className="nav-link">Mission Log</a>
                <a href="/#vessel" className="nav-link" onClick={(e) => scrollToSection(e, 'vessel')}>Vessel Specs</a>
                <a href="/weather/" className="nav-link">Atmospheric Data</a>
                <a href="/#contact" className="nav-link" onClick={(e) => scrollToSection(e, 'contact')}>Contact Earth</a>
            </div>

            {/* Mobile Menu Button */}
            <button 
                type="button"
                className="mobile-menu-btn"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                aria-label="Toggle menu"
                aria-expanded={isMenuOpen}
            >
                <div className={`hamburger ${isMenuOpen ? 'open' : ''}`}>
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
            </button>

            {/* Mobile Menu Overlay */}
            <div className={`mobile-menu-overlay ${isMenuOpen ? 'open' : ''}`}>
                <div className="mobile-nav-links">
                    <a href="/#hero" className="mobile-nav-link" onClick={(e) => { setIsMenuOpen(false); scrollToSection(e, 'hero'); }}>Horizon</a>
                    <Link to="/radiant" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>Radiant</Link>
                    <Link to="/ipod-mongolia" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>iPod Shop</Link>
                    <Link to="/ipod" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>iPod Modding</Link>
                    <a href="/portfolio/" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>Mission Log</a>
                    <a href="/#vessel" className="mobile-nav-link" onClick={(e) => { setIsMenuOpen(false); scrollToSection(e, 'vessel'); }}>Vessel Specs</a>
                    <a href="/weather/" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>Atmospheric Data</a>
                    <a href="/#contact" className="mobile-nav-link" onClick={(e) => { setIsMenuOpen(false); scrollToSection(e, 'contact'); }}>Contact Earth</a>
                </div>
            </div>
        </nav>
    );
}

function VesselSpecs() {
    const specs = [
        { title: "Propulsion", detail: "Gravitational Singularity Drive", icon: "⚙️" },
        { title: "Velocity", detail: "0.98c (Relativistic Constant)", icon: "🚀" },
        { title: "Capacity", detail: "12 Crew + 500 Cryo-Pods", icon: "👥" },
        { title: "Endurance", detail: "Infinite (Quantum Fuel Cell)", icon: "🔋" }
    ];

    return (
        <section className="specs-section" id="vessel">
            <h2 className="section-title">Vessel Specifications</h2>
            <div className="specs-grid">
                {specs.map((spec, i) => (
                    <div key={i} className="spec-item">
                        <span className="spec-icon">{spec.icon}</span>
                        <div className="spec-info">
                            <h4>{spec.title}</h4>
                            <p>{spec.detail}</p>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}

function Footer() {
    return (
        <footer className="footer" id="contact">
            <div className="footer-content">
                <div className="footer-logo">Endurance .</div>
                <div className="footer-text">© 2167 interstellar exploration corp. all rights reserved.</div>
                <div className="footer-links">
                    <Link to="/ipod-mongolia">iPod Shop</Link>
                    <Link to="/ipod">iPod Modding</Link>
                    <Link to="/blackhole">Gargantua</Link>
                    <Link to="/radiant">Radiant</Link>
                    <a href="/portfolio/">Mission Log</a>
                    <a href="/weather/">Weather Feed</a>
                </div>
            </div>
        </footer>
    );
}

function LandingPage() {
    return (
        <div className="app-container">
            <NavBar />

            {/* Hero Section */}
            <section className="hero-section" id="hero">
                <VideoBackground />

                <div className="hero-content">
                    <h1 className="hero-title">GARGANTUA</h1>
                    <p className="hero-subtitle">Explore the Singularity</p>
                    <div className="hero-actions">
                        <button
                            type="button"
                            className="cta-button"
                            onClick={() => {
                                const el = document.getElementById('mission');
                                if (el) el.scrollIntoView({ behavior: 'smooth' });
                            }}
                        >
                            Initiate Launch
                        </button>
                        <Link to="/ipod-mongolia" className="cta-button cta-button-primary">
                            iPod Mongolia →
                        </Link>
                    </div>
                </div>
            </section>

            {/* Content Section (Glassmorphism Cards) */}
            <section className="content-section" id="mission">
                <div className="commander-profile">
                    <div className="profile-label">Mission Commander</div>
                    <h2 className="commander-name">Chuka</h2>
                    <p className="commander-bio">Lead Explorer of the Endurance Mission. Tasked with navigating the singularity and ensuring the survival of the human species through the manipulation of gravity and time.</p>
                </div>

                <h2 className="section-title">Mission Log</h2>
                <div className="feature-grid">

                    <div className="feature-card" style={{ animation: "float 6s ease-in-out infinite" }}>
                        <div className="feature-icon">✧</div>
                        <h3 className="feature-title">Relativity Drive</h3>
                        <p className="feature-text">
                            Harness the immense gravitational field of Gargantua. Time dilation protocols ensure maximum efficiency during deep-space operations.
                        </p>
                    </div>

                    <div className="feature-card" style={{ animation: "float 6s ease-in-out infinite 1s" }}>
                        <div className="feature-icon">⌬</div>
                        <h3 className="feature-title">Tesseract Interface</h3>
                        <p className="feature-text">
                            Communicate across dimensions. Our proprietary 5th-dimensional bridging technology allows data transfer regardless of spacetime coordinates.
                        </p>
                    </div>

                    <div className="feature-card" style={{ animation: "float 6s ease-in-out infinite 2s" }}>
                        <div className="feature-icon">❖</div>
                        <h3 className="feature-title">Cryo-Stasis</h3>
                        <p className="feature-text">
                            Experience zero biological degradation. State-of-the-art life support systems preserve crew viability across millennial voyages.
                        </p>
                    </div>

                </div>
            </section>

            {/* Vessel Specs Section */}
            <VesselSpecs />

            {/* Footer */}
            <Footer />
        </div>
    );
}

function FallbackRoute() {
    const { pathname } = useLocation();
    const normalized = pathname.toLowerCase().replace(/\/+$/, '');

    if (normalized === '/ipod-mongolia' || normalized === '/ipodmongolia') {
        return <Navigate to="/ipod-mongolia" replace />;
    }
    if (normalized === '/ipod') {
        return <Navigate to="/ipod" replace />;
    }
    if (normalized === '/demo' || normalized === '/simulator') {
        return <Navigate to="/demo" replace />;
    }
    if (normalized === '/emulator') {
        return <Navigate to="/emulator" replace />;
    }
    if (normalized === '/blackhole') {
        return <Navigate to="/blackhole" replace />;
    }
    if (normalized === '/radiant') {
        return <Navigate to="/radiant" replace />;
    }

    return (
        <div className="min-h-screen w-full bg-[#030305] text-white flex flex-col items-center justify-center px-6 text-center">
            <div className="font-mono text-xs uppercase tracking-[0.3em] text-white/50 mb-3">404 · Not Found</div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight mb-4" style={{ fontFamily: '"Space Grotesk", sans-serif' }}>
                Хуудас олдсонгүй
            </h1>
            <p className="text-sm text-white/60 max-w-md mb-8">
                Хайсан хаяг (<code className="font-mono text-white/80">{pathname}</code>) буруу эсвэл шилжсэн байна. Доорх хэсгүүдээс сонгон орно уу.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
                <Link to="/ipod-mongolia" className="cta-button cta-button-primary">
                    iPod Shop →
                </Link>
                <Link to="/ipod" className="cta-button">
                    iPod Modding
                </Link>
                <Link to="/" className="cta-button">
                    Нүүр хуудас
                </Link>
            </div>
        </div>
    );
}

function IpodSiteFallback() {
    const { pathname } = useLocation();
    const normalized = pathname.toLowerCase().replace(/\/+$/, '');

    if (normalized === '/ipod' || normalized === '/mod' || normalized === '/modding') {
        return <Navigate to="/ipod" replace />;
    }
    if (normalized === '/demo' || normalized === '/simulator') {
        return <Navigate to="/demo" replace />;
    }
    if (normalized === '/emulator') {
        return <Navigate to="/emulator" replace />;
    }
    if (normalized === '/ipod-mongolia' || normalized === '/ipodmongolia') {
        return <Navigate to="/" replace />;
    }

    return (
        <div
            className="min-h-screen w-full bg-[#f5f5f7] text-[#1d1d1f] flex flex-col items-center justify-center px-6 text-center"
            style={{ fontFamily: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif' }}
        >
            <img
                src="/ipods/ipod-mongolia-logo-clean.png"
                alt="iPod Mongolia"
                className="h-12 w-auto mix-blend-multiply mb-4"
            />
            <div className="font-mono text-xs uppercase tracking-[0.25em] text-[#6e6e73] mb-2">
                404 · Хуудас олдсонгүй
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight mb-3">
                Таны хайсан хуудас олдсонгүй
            </h1>
            <p className="text-sm text-[#6e6e73] max-w-md mb-8">
                Доорх товч дээр дарж бэлэн iPod дэлгүүр эсвэл Custom Modding хэсэг рүү орно уу.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
                <Link
                    to="/"
                    className="px-6 py-3 rounded-full text-xs font-bold text-white bg-gradient-to-b from-[#2c8ff8] to-[#0071e3] hover:from-[#3698ff] hover:to-[#0066cc] border border-[#0062c4] shadow-sm transition-all"
                >
                    iPod Mongolia →
                </Link>
                <Link
                    to="/ipod"
                    className="px-6 py-3 rounded-full text-xs font-semibold text-[#1d1d1f] bg-white hover:bg-[#e8e8ed] border border-[#c7c7cc] transition-all"
                >
                    iPod Custom Modding
                </Link>
            </div>
        </div>
    );
}

function App() {
    const ipodOnly = isIpodDedicatedSite();

    return (
        <Router>
            <RouteEffects />
            <Suspense fallback={<RouteLoadingFallback />}>
                {ipodOnly ? (
                    <Routes>
                        <Route path="/" element={<IpodStorePage />} />
                        <Route path="/ipod" element={<IpodDannyPage />} />
                        <Route path="/mod" element={<IpodDannyPage />} />
                        <Route path="/modding" element={<IpodDannyPage />} />
                        <Route path="/demo" element={<IpodDemoPage />} />
                        <Route path="/simulator" element={<Navigate to="/demo" replace />} />
                        <Route path="/emulator" element={<IpodEmulatorPage />} />
                        <Route path="/ipod-mongolia" element={<Navigate to="/" replace />} />
                        <Route path="/ipodmongolia" element={<Navigate to="/" replace />} />
                        <Route path="/ipodMongolia" element={<Navigate to="/" replace />} />
                        <Route path="/iPodMongolia" element={<Navigate to="/" replace />} />
                        <Route path="/ipod-shop" element={<Navigate to="/" replace />} />
                        <Route path="/shop" element={<Navigate to="/" replace />} />
                        <Route path="/store" element={<Navigate to="/" replace />} />
                        <Route path="*" element={<IpodSiteFallback />} />
                    </Routes>
                ) : (
                    <Routes>
                        <Route path="/" element={<LandingPage />} />
                        <Route path="/blackhole" element={<GargantuaPage />} />
                        <Route path="/radiant" element={<RadiantPage />} />
                        <Route path="/ipod" element={<IpodDannyPage />} />
                        <Route path="/demo" element={<IpodDemoPage />} />
                        <Route path="/simulator" element={<Navigate to="/demo" replace />} />
                        <Route path="/emulator" element={<IpodEmulatorPage />} />
                        <Route path="/ipod-mongolia" element={<IpodStorePage />} />
                        <Route path="/ipodmongolia" element={<IpodStorePage />} />
                        <Route path="/ipodMongolia" element={<IpodStorePage />} />
                        <Route path="/iPodMongolia" element={<IpodStorePage />} />
                        <Route path="/ipod-shop" element={<Navigate to="/ipod-mongolia" replace />} />
                        <Route path="/shop" element={<Navigate to="/ipod-mongolia" replace />} />
                        <Route path="/store" element={<Navigate to="/ipod-mongolia" replace />} />
                        <Route path="/mod" element={<Navigate to="/ipod" replace />} />
                        <Route path="/modding" element={<Navigate to="/ipod" replace />} />
                        <Route path="*" element={<FallbackRoute />} />
                    </Routes>
                )}
            </Suspense>
        </Router>
    );
}

export default App;
