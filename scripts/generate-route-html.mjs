import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
const baseHtmlPath = path.join(distDir, 'index.html');
const baseHtml = fs.readFileSync(baseHtmlPath, 'utf8');
const isCloudflareBuild =
    process.env.CF_PAGES === '1' ||
    process.env.WORKERS_CI === '1' ||
    process.env.SITE_MODE === 'ipod';

function renderRouteHtml({ title, description, url, image }) {
    let html = baseHtml;
    html = html.replace(/<title>.*?<\/title>/s, `<title>${title}</title>`);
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
    return html;
}

function writeRouteHtmlFiles(routes) {
    for (const cfg of routes) {
        const dir = path.join(distDir, cfg.route);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), renderRouteHtml(cfg), 'utf8');
    }
}

if (isCloudflareBuild) {
    const ORIGIN = 'https://ipodmongolia.store';
    const OG_IMAGE = `${ORIGIN}/ipods/ipod-mongolia-og.png`;

    // Update root index.html metadata for ipodmongolia.store
    fs.writeFileSync(
        baseHtmlPath,
        renderRouteHtml({
            title: 'iPod Mongolia — Бэлэн iPod Худалдаа',
            description:
                'Шалгагдсан iPod Classic, Video 5th Gen, Mini болон Nano загварууд. Бодит зураг, үнэ, дуу хуулах үйлчилгээ, захиалга болон Custom Modding.',
            url: `${ORIGIN}/`,
            image: OG_IMAGE,
        }),
        'utf8'
    );

    const ipodRoutes = ['ipod', 'mod'].map((route) => ({
        route,
        title: 'iPod Mongolia — iPod Classic Custom Modding',
        description:
            'SD карт (Flash Mod), батарей, өнгөт металл гэр болон эд анги солих, захиалгаар угсрах үйлчилгээ.',
        url: `${ORIGIN}/${route}`,
        image: OG_IMAGE,
    }));
    writeRouteHtmlFiles(ipodRoutes);

    // Do NOT emit dist/404.html on Cloudflare Pages (ensures native SPA 200 fallback)
    // and trim unrelated Endurance/portfolio media from the build output only.
    for (const rel of ['404.html', 'CNAME', 'portfolio', 'capture-8.webm', 'gargantua.webm', 'gargantua_hq.mp4', 'gargantua-poster.jpg']) {
        fs.rmSync(path.join(distDir, rel), { recursive: true, force: true });
    }

    console.log(`Generated Cloudflare Pages iPod-only build for ${ORIGIN} (${ipodRoutes.length} route HTML files)`);
} else {
    // Preserve SPA fallback for GitHub Pages unknown routes
    fs.copyFileSync(baseHtmlPath, path.join(distDir, '404.html'));

    const OG_IMAGE = 'https://chuka.qzz.io/ipods/ipod-mongolia-og.png';
    const routes = [
        ...['ipod-mongolia', 'ipodmongolia', 'ipodMongolia', 'iPodMongolia'].map((route) => ({
            route,
            title: 'iPod Mongolia — Бэлэн iPod Худалдаа',
            description:
                'Шалгагдсан iPod Classic, Video 5th Gen, Mini болон Nano загварууд. Бодит зураг, үнэ, дуу хуулах үйлчилгээ, захиалга.',
            url: `https://chuka.qzz.io/${route}`,
            image: OG_IMAGE,
        })),
        {
            route: 'ipod',
            title: 'iPod Mongolia — iPod Classic Custom Modding',
            description:
                'SD карт (Flash Mod), батарей, өнгөт металл гэр болон эд анги солих, захиалгаар угсрах үйлчилгээ.',
            url: 'https://chuka.qzz.io/ipod',
            image: OG_IMAGE,
        },
        {
            route: 'blackhole',
            title: 'Gargantua 3D — Chuka',
            description: 'Interactive real-time WebGL Gargantua black hole shader experience.',
            url: 'https://chuka.qzz.io/blackhole',
            image: OG_IMAGE,
        },
        {
            route: 'radiant',
            title: 'Radiant Shader — Chuka',
            description: 'Interactive WebGL relativistic accretion disk shader experience.',
            url: 'https://chuka.qzz.io/radiant',
            image: OG_IMAGE,
        },
    ];
    writeRouteHtmlFiles(routes);

    console.log(`Generated ${routes.length} route HTML files with Open Graph tags + 404.html`);
}
