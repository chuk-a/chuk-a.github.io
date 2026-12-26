import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
const baseHtmlPath = path.join(distDir, 'index.html');
const baseHtml = fs.readFileSync(baseHtmlPath, 'utf8');

// Preserve SPA fallback for unknown routes
fs.copyFileSync(baseHtmlPath, path.join(distDir, '404.html'));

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
];

for (const cfg of routes) {
    const dir = path.join(distDir, cfg.route);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), renderRouteHtml(cfg), 'utf8');
}

console.log(`Generated ${routes.length} route HTML files with Open Graph tags + 404.html`);
