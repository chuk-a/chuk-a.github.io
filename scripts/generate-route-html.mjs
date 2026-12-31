import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
const baseHtmlPath = path.join(distDir, 'index.html');
const baseHtml = fs.readFileSync(baseHtmlPath, 'utf8');
const isCloudflareBuild =
    process.env.CF_PAGES === '1' ||
    process.env.WORKERS_CI === '1' ||
    process.env.SITE_MODE === 'ipod';

function renderRouteHtml({ title, description, url, canonical, image, jsonLd }) {
    let html = baseHtml;
    const canonicalUrl = canonical || url;
    html = html.replace(/<title>.*?<\/title>/s, `<title>${title}</title>`);
    html = html.replace(
        /<link rel="canonical" href="[^"]*"\s*\/?>/,
        `<link rel="canonical" href="${canonicalUrl}" />`
    );
    html = html.replace(
        /<meta name="description" content="[^"]*"\s*\/?>/,
        `<meta name="description" content="${description}" />`
    );
    html = html.replace(
        /<meta property="og:title" content="[^"]*"\s*\/?>/,
        `<meta property="og:title" content="${title}" />`
    );
    html = html.replace(
        /<meta property="og:description" content="[^"]*"\s*\/?>/,
        `<meta property="og:description" content="${description}" />`
    );
    html = html.replace(
        /<meta property="og:url" content="[^"]*"\s*\/?>/,
        `<meta property="og:url" content="${url}" />`
    );
    html = html.replace(
        /<meta property="og:image" content="[^"]*"\s*\/?>/,
        `<meta property="og:image" content="${image}" />`
    );
    html = html.replace(
        /<meta name="twitter:title" content="[^"]*"\s*\/?>/,
        `<meta name="twitter:title" content="${title}" />`
    );
    html = html.replace(
        /<meta name="twitter:description" content="[^"]*"\s*\/?>/,
        `<meta name="twitter:description" content="${description}" />`
    );
    html = html.replace(
        /<meta name="twitter:image" content="[^"]*"\s*\/?>/,
        `<meta name="twitter:image" content="${image}" />`
    );
    if (jsonLd) {
        const scriptTag = `  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>\n</head>`;
        html = html.replace(/<\/head>/, scriptTag);
    }
    return html;
}

function writeRouteHtmlFiles(routes) {
    for (const cfg of routes) {
        const dir = path.join(distDir, cfg.route);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), renderRouteHtml(cfg), 'utf8');
    }
}

function writeSeoFiles({ origin, entries }) {
    const lastmod = new Date().toISOString().slice(0, 10);
    const robotsTxt = `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`;
    fs.writeFileSync(path.join(distDir, 'robots.txt'), robotsTxt, 'utf8');

    const urlNodes = entries
        .map(
            ({ loc, changefreq, priority }) =>
                `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`
        )
        .join('\n');
    const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlNodes}\n</urlset>\n`;
    fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');
}

function buildStoreJsonLd(origin, url, image) {
    return {
        '@context': 'https://schema.org',
        '@type': 'ElectronicsStore',
        name: 'iPod Mongolia',
        url,
        image,
        telephone: '+97660421111',
        email: 'info@ipodmongolia.store',
        priceRange: '₮₮',
        address: {
            '@type': 'PostalAddress',
            addressLocality: 'Ulaanbaatar',
            addressCountry: 'MN',
        },
        sameAs: ['https://facebook.com/iPodMongolia', ...(origin !== 'https://ipodmongolia.store' ? ['https://ipodmongolia.store/'] : [])],
    };
}

function buildModdingJsonLd(storeUrl, serviceUrl, image) {
    return {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: 'iPod Mongolia — iPod Classic Custom Modding',
        serviceType: 'iPod Classic Custom Modding & Repair',
        url: serviceUrl,
        image,
        areaServed: 'Ulaanbaatar, Mongolia',
        provider: {
            '@type': 'ElectronicsStore',
            name: 'iPod Mongolia',
            url: storeUrl,
            telephone: '+97660421111',
            email: 'info@ipodmongolia.store',
        },
    };
}

if (isCloudflareBuild) {
    const ORIGIN = 'https://ipodmongolia.store';
    const OG_IMAGE = `${ORIGIN}/ipods/ipod-mongolia-og.png`;
    const STORE_DESC =
        'iPod Mongolia — Шалгагдсан оригинал iPod Classic, Video 5th Gen, Mini, Nano загварууд, дуу хуулах үйлчилгээ болон SD карт, батарей солих Custom Modding. Улаанбаатар.';
    const MOD_DESC =
        'iPod Classic Custom Modding — 32GB–512GB SD карт (Flash Mod), 650mAh/2000mAh батарей, урд болон U2 арын гэр, LCD дэлгэц, эд анги солих үйлчилгээ.';

    // Update root index.html metadata for ipodmongolia.store
    fs.writeFileSync(
        baseHtmlPath,
        renderRouteHtml({
            title: 'iPod Mongolia',
            description: STORE_DESC,
            url: `${ORIGIN}/`,
            canonical: `${ORIGIN}/`,
            image: OG_IMAGE,
            jsonLd: buildStoreJsonLd(ORIGIN, `${ORIGIN}/`, OG_IMAGE),
        }),
        'utf8'
    );

    const ipodRoutes = [
        ...['ipod', 'mod'].map((route) => ({
            route,
            title: 'iPod Mongolia — iPod Classic Custom Modding',
            description: MOD_DESC,
            url: `${ORIGIN}/${route}`,
            canonical: `${ORIGIN}/ipod`,
            image: OG_IMAGE,
            jsonLd: buildModdingJsonLd(`${ORIGIN}/`, `${ORIGIN}/ipod`, OG_IMAGE),
        })),
        {
            route: 'demo',
            title: 'iPod Mongolia — Интерактив iPod Симулятор',
            description:
                'iPod Classic, 4th Gen, 3rd Gen болон iPod Mini загваруудыг Click Wheel болон цэсээр нь бодитоор удирдан туршиж үзэх интерактив симулятор.',
            url: `${ORIGIN}/demo`,
            canonical: `${ORIGIN}/demo`,
            image: OG_IMAGE,
            jsonLd: buildStoreJsonLd(ORIGIN, `${ORIGIN}/demo`, OG_IMAGE),
        },
        {
            route: 'emulator',
            title: 'iPod Mongolia — iPod Classic Эмулятор',
            description:
                'Бодит ClassiPod цэс, Cover Flow болон дуу тоглуулагчтай iPod Classic интерактив эмулятор. Өөрийн дууг нэмж сонсох боломжтой.',
            url: `${ORIGIN}/emulator`,
            canonical: `${ORIGIN}/emulator`,
            image: OG_IMAGE,
            jsonLd: buildStoreJsonLd(ORIGIN, `${ORIGIN}/emulator`, OG_IMAGE),
        },
    ];
    writeRouteHtmlFiles(ipodRoutes);
    writeSeoFiles({
        origin: ORIGIN,
        entries: [
            { loc: `${ORIGIN}/`, changefreq: 'daily', priority: '1.0' },
            { loc: `${ORIGIN}/ipod`, changefreq: 'weekly', priority: '0.8' },
            { loc: `${ORIGIN}/demo`, changefreq: 'weekly', priority: '0.7' },
            { loc: `${ORIGIN}/emulator`, changefreq: 'weekly', priority: '0.7' },
        ],
    });

    // Do NOT emit dist/404.html on Cloudflare Pages (ensures native SPA 200 fallback)
    // and trim unrelated Endurance/portfolio media from the build output only.
    for (const rel of ['404.html', 'CNAME', 'portfolio', 'capture-8.webm', 'gargantua.webm', 'gargantua_hq.mp4', 'gargantua-poster.jpg']) {
        fs.rmSync(path.join(distDir, rel), { recursive: true, force: true });
    }

    console.log(`Generated Cloudflare Pages iPod-only build for ${ORIGIN} (${ipodRoutes.length} route HTML files + robots.txt + sitemap.xml)`);
} else {
    // Preserve SPA fallback for GitHub Pages unknown routes
    fs.copyFileSync(baseHtmlPath, path.join(distDir, '404.html'));

    const ORIGIN = 'https://chuka.qzz.io';
    const OG_IMAGE = `${ORIGIN}/ipods/ipod-mongolia-og.png`;
    const STORE_DESC =
        'iPod Mongolia — Шалгагдсан оригинал iPod Classic, Video 5th Gen, Mini, Nano загварууд, дуу хуулах үйлчилгээ болон захиалга. Улаанбаатар.';
    const MOD_DESC =
        'iPod Classic Custom Modding — 32GB–512GB SD карт (Flash Mod), 650mAh/2000mAh батарей, урд болон U2 арын гэр, LCD дэлгэц, эд анги солих үйлчилгээ.';

    fs.writeFileSync(
        baseHtmlPath,
        renderRouteHtml({
            title: 'Endurance — Chuka',
            description: 'Chuka — Endurance interactive WebGL experience, portfolio, and iPod Mongolia store.',
            url: `${ORIGIN}/`,
            canonical: `${ORIGIN}/`,
            image: OG_IMAGE,
        }),
        'utf8'
    );

    const routes = [
        ...['ipod-mongolia', 'ipodmongolia', 'ipodMongolia', 'iPodMongolia'].map((route) => ({
            route,
            title: 'iPod Mongolia',
            description: STORE_DESC,
            url: `${ORIGIN}/${route}`,
            canonical: `${ORIGIN}/ipod-mongolia`,
            image: OG_IMAGE,
            jsonLd: buildStoreJsonLd(ORIGIN, `${ORIGIN}/ipod-mongolia`, OG_IMAGE),
        })),
        {
            route: 'ipod',
            title: 'iPod Mongolia — iPod Classic Custom Modding',
            description: MOD_DESC,
            url: `${ORIGIN}/ipod`,
            canonical: `${ORIGIN}/ipod`,
            image: OG_IMAGE,
            jsonLd: buildModdingJsonLd(`${ORIGIN}/ipod-mongolia`, `${ORIGIN}/ipod`, OG_IMAGE),
        },
        {
            route: 'demo',
            title: 'iPod Mongolia — Интерактив iPod Симулятор',
            description:
                'iPod Classic, 4th Gen, 3rd Gen болон iPod Mini загваруудыг Click Wheel болон цэсээр нь бодитоор удирдан туршиж үзэх интерактив симулятор.',
            url: `${ORIGIN}/demo`,
            canonical: `${ORIGIN}/demo`,
            image: OG_IMAGE,
            jsonLd: buildStoreJsonLd(ORIGIN, `${ORIGIN}/demo`, OG_IMAGE),
        },
        {
            route: 'emulator',
            title: 'iPod Mongolia — iPod Classic Эмулятор',
            description:
                'Бодит ClassiPod цэс, Cover Flow болон дуу тоглуулагчтай iPod Classic интерактив эмулятор. Өөрийн дууг нэмж сонсох боломжтой.',
            url: `${ORIGIN}/emulator`,
            canonical: `${ORIGIN}/emulator`,
            image: OG_IMAGE,
            jsonLd: buildStoreJsonLd(ORIGIN, `${ORIGIN}/emulator`, OG_IMAGE),
        },
        {
            route: 'blackhole',
            title: 'Gargantua 3D — Chuka',
            description: 'Interactive real-time WebGL Gargantua black hole shader experience.',
            url: `${ORIGIN}/blackhole`,
            canonical: `${ORIGIN}/blackhole`,
            image: OG_IMAGE,
        },
        {
            route: 'radiant',
            title: 'Radiant Shader — Chuka',
            description: 'Interactive WebGL relativistic accretion disk shader experience.',
            url: `${ORIGIN}/radiant`,
            canonical: `${ORIGIN}/radiant`,
            image: OG_IMAGE,
        },
    ];
    writeRouteHtmlFiles(routes);
    writeSeoFiles({
        origin: ORIGIN,
        entries: [
            { loc: `${ORIGIN}/`, changefreq: 'monthly', priority: '0.8' },
            { loc: `${ORIGIN}/ipod-mongolia`, changefreq: 'daily', priority: '1.0' },
            { loc: `${ORIGIN}/ipod`, changefreq: 'weekly', priority: '0.8' },
            { loc: `${ORIGIN}/demo`, changefreq: 'weekly', priority: '0.7' },
            { loc: `${ORIGIN}/emulator`, changefreq: 'weekly', priority: '0.7' },
            { loc: `${ORIGIN}/blackhole`, changefreq: 'monthly', priority: '0.5' },
            { loc: `${ORIGIN}/radiant`, changefreq: 'monthly', priority: '0.5' },
        ],
    });

    console.log(`Generated ${routes.length} route HTML files with Open Graph tags + robots.txt + sitemap.xml + 404.html`);
}
