// Read only tag data. Audio playback uses the original File directly.
const MAX_TAG = 8 * 1024 * 1024;
const encodings = ['windows-1252', 'utf-16le', 'utf-16be', 'utf-8'];
const fields = new Map([
    ['TIT2', 'title'], ['TPE1', 'artist'], ['TALB', 'album'],
    ['©nam', 'title'], ['©ART', 'artist'], ['©alb', 'album'], ['©gen', 'genre'],
]);
// ID3v1 genre numbers (0–79), then the commonly used Winamp extensions.
const genres = [
    'Blues', 'Classic Rock', 'Country', 'Dance', 'Disco', 'Funk', 'Grunge', 'Hip-Hop', 'Jazz', 'Metal',
    'New Age', 'Oldies', 'Other', 'Pop', 'R&B', 'Rap', 'Reggae', 'Rock', 'Techno', 'Industrial',
    'Alternative', 'Ska', 'Death Metal', 'Pranks', 'Soundtrack', 'Euro-Techno', 'Ambient', 'Trip-Hop', 'Vocal', 'Jazz+Funk',
    'Fusion', 'Trance', 'Classical', 'Instrumental', 'Acid', 'House', 'Game', 'Sound Clip', 'Gospel', 'Noise',
    'Alternative Rock', 'Bass', 'Soul', 'Punk', 'Space', 'Meditative', 'Instrumental Pop', 'Instrumental Rock', 'Ethnic', 'Gothic',
    'Darkwave', 'Techno-Industrial', 'Electronic', 'Pop-Folk', 'Eurodance', 'Dream', 'Southern Rock', 'Comedy', 'Cult', 'Gangsta Rap',
    'Top 40', 'Christian Rap', 'Pop/Funk', 'Jungle', 'Native American', 'Cabaret', 'New Wave', 'Psychedelic', 'Rave', 'Showtunes',
    'Trailer', 'Lo-Fi', 'Tribal', 'Acid Punk', 'Acid Jazz', 'Polka', 'Retro', 'Musical', 'Rock & Roll', 'Hard Rock',
    'Folk', 'Folk Rock', 'National Folk', 'Swing', 'Fast Fusion', 'Bebop', 'Latin', 'Revival', 'Celtic', 'Bluegrass',
    'Avant-Garde', 'Gothic Rock', 'Progressive Rock', 'Psychedelic Rock', 'Symphonic Rock', 'Slow Rock', 'Big Band', 'Chorus', 'Easy Listening', 'Acoustic',
    'Humour', 'Speech', 'Chanson', 'Opera', 'Chamber Music', 'Sonata', 'Symphony', 'Booty Bass', 'Primus', 'Porn Groove',
    'Satire', 'Slow Jam', 'Club', 'Tango', 'Samba', 'Folklore', 'Ballad', 'Power Ballad', 'Rhythmic Soul', 'Freestyle',
    'Duet', 'Punk Rock', 'Drum Solo', 'A Cappella', 'Euro-House', 'Dance Hall', 'Goa', 'Drum & Bass', 'Club-House', 'Hardcore',
    'Terror', 'Indie', 'Britpop', 'Afro-Punk', 'Polish Punk', 'Beat', 'Christian Gangsta Rap', 'Heavy Metal', 'Black Metal', 'Crossover',
    'Contemporary Christian', 'Christian Rock', 'Merengue', 'Salsa', 'Thrash Metal', 'Anime', 'J-Pop', 'Synthpop', 'Abstract', 'Art Rock',
    'Baroque', 'Bhangra', 'Big Beat', 'Breakbeat', 'Chillout', 'Downtempo', 'Dub', 'EBM', 'Eclectic', 'Electro',
    'Electroclash', 'Emo', 'Experimental', 'Garage', 'Global', 'IDM', 'Illbient', 'Industrial Goth', 'Jam Band', 'Krautrock',
    'Leftfield', 'Lounge', 'Math Rock', 'New Romantic', 'Nu Breaks', 'Post-Punk', 'Post-Rock', 'Psytrance', 'Shoegaze', 'Space Rock',
    'Trop Rock', 'World Music', 'Neoclassical', 'Audiobook', 'Audio Theatre', 'Neue Deutsche Welle', 'Podcast', 'Indie Rock', 'G-Funk', 'Dubstep',
    'Garage Rock', 'Psybient',
];

function id3Genre(value) {
    // TCON permits free text, an ID3v1 number, or a reference plus a refinement.
    const ref = value.match(/^\((\d+|RX|CR)\)/);
    const detail = value.replace(/^(?:\((?:\d+|RX|CR)\))+/, '').trim();
    if (ref && detail) return detail;
    const key = ref ? ref[1] : value;
    if (key === 'RX') return 'Remix';
    if (key === 'CR') return 'Cover';
    return /^\d+$/.test(key) ? genres[Number(key)] || '' : key;
}
const slice = async (file, start, length) =>
    new Uint8Array(await file.slice(start, start + length).arrayBuffer());
const code = (bytes, at) => String.fromCharCode(...bytes.subarray(at, at + 4));
const uint = (bytes, at) => new DataView(bytes.buffer, bytes.byteOffset + at, 4).getUint32(0);
const syncSize = (bytes, at) => (bytes[at] << 21) | (bytes[at + 1] << 14) |
    (bytes[at + 2] << 7) | bytes[at + 3];

function text(bytes, encoding) {
    if (!encodings[encoding]) return '';
    const bigEndian = encoding === 1 && bytes[0] === 0xfe && bytes[1] === 0xff;
    const decoder = new TextDecoder(bigEndian ? 'utf-16be' : encodings[encoding]);
    return decoder.decode(bytes.subarray(0, 2048)).split('\0')[0].trim();
}

function picture(bytes) {
    if (bytes.length < 8) return null;
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
        return new Blob([bytes], { type: 'image/jpeg' });
    }
    if (uint(bytes, 0) === 0x89504e47 && uint(bytes, 4) === 0x0d0a1a0a) {
        return new Blob([bytes], { type: 'image/png' });
    }
    return null;
}

function readPicture(frame, tags) {
    const typeAt = frame.indexOf(0, 1) + 1;
    if (!typeAt || (tags.cover && frame[typeAt] !== 3)) return;
    // The description terminator has to be aligned to its UTF-16 code unit.
    const step = frame[0] === 1 || frame[0] === 2 ? 2 : 1;
    for (let i = typeAt + 1; i < frame.length; i += step) {
        if (!frame[i] && (step === 1 || !frame[i + 1])) {
            tags.cover = picture(frame.subarray(i + step)) || tags.cover;
            break;
        }
    }
}

function unsync(bytes) {
    let end = 0;
    for (let i = 0; i < bytes.length; i++) {
        bytes[end++] = bytes[i];
        if (bytes[i] === 0xff && bytes[i + 1] === 0) i++;
    }
    return bytes.subarray(0, end);
}

async function readId3(file, header, tags) {
    const v4 = header[3] === 4;
    if (!v4 && header[3] !== 3) return;
    const size = v4 ? syncSize : uint;
    const unsynced = header[5] & 0x80;
    let bytes = await slice(file, 10, Math.min(syncSize(header, 6), MAX_TAG));
    if (unsynced && !v4) bytes = unsync(bytes);
    let at = header[5] & 0x40 ? size(bytes, 0) + (v4 ? 0 : 4) : 0;
    for (let n = 0; n < 2048 && at + 10 <= bytes.length; n++) {
        const id = code(bytes, at);
        const length = size(bytes, at + 4);
        const flags = bytes[at + 9];
        at += 10;
        if (!length || at + length > bytes.length) break;
        let frame = bytes.subarray(at, at + length);
        at += length;
        if (flags & (v4 ? 0x0c : 0xc0)) continue; // Compressed or encrypted.
        if (v4 && (unsynced || (flags & 2))) frame = unsync(frame);
        if (flags & (v4 ? 0x40 : 0x20)) frame = frame.subarray(1);
        if (v4 && (flags & 1)) frame = frame.subarray(4);
        if (id === 'APIC') readPicture(frame, tags);
        if (id === 'TCON') tags.genre = id3Genre(text(frame.subarray(1), frame[0])) || tags.genre;
        const key = fields.get(id);
        if (key) tags[key] = text(frame.subarray(1), frame[0]) || tags[key];
    }
}

// ISO BMFF boxes may use 64-bit lengths, or extend to the end of the parent.
function box(bytes, at, remaining) {
    const type = code(bytes, at + 4);
    let size = uint(bytes, at) || remaining;
    const header = size === 1 ? 16 : 8;
    if (header === 16) size = uint(bytes, at + 8) * 2 ** 32 + uint(bytes, at + 12);
    if (size < header || size > remaining) throw new Error('Invalid box length');
    return { type, size, header };
}

function* boxes(bytes, at = 0) {
    for (let n = 0; n < 1024 && at + 8 <= bytes.length; n++) {
        const { type, size, header } = box(bytes, at, bytes.length - at);
        yield [type, bytes.subarray(at + header, at + size)];
        at += size;
    }
}

async function readM4a(file, tags) {
    // Seek past media data even when the movie metadata sits after it.
    let at = 0;
    for (let n = 0; n < 64 && at + 8 <= file.size; n++) {
        const { type, size, header } = box(await slice(file, at, 16), 0, file.size - at);
        if (type === 'moov') {
            const movie = await slice(file, at + header, Math.min(size - header, MAX_TAG));
            const find = (data, name, offset) => {
                for (const [id, body] of boxes(data, offset)) if (id === name) return body;
                return new Uint8Array();
            };
            const user = find(movie, 'udta');
            const meta = find(user.length ? user : movie, 'meta');
            for (const [id, item] of boxes(find(meta, 'ilst', 4))) {
                const data = find(item, 'data');
                const value = data.subarray(8);
                if (id === 'covr') tags.cover = picture(value) || tags.cover;
                const key = fields.get(id);
                if (key) tags[key] = text(value, data[3] === 2 ? 2 : 3) || tags[key];
            }
            return;
        }
        at += size;
    }
}

export async function readTrack(file) {
    const stem = file.name.replace(/\.[^.]+$/, '').trim();
    const split = stem.indexOf(' - ');
    const tags = {
        title: split > 0 ? stem.slice(split + 3).trim() : stem,
        artist: split > 0 ? stem.slice(0, split).trim() : '',
        album: '',
        genre: '',
        cover: null,
    };
    try {
        const header = await slice(file, 0, 10);
        if (code(header, 0).startsWith('ID3')) await readId3(file, header, tags);
        else if (code(header, 4) === 'ftyp') await readM4a(file, tags);
        if (!tags.genre && file.size >= 128 && /\.mp3$/i.test(file.name)) {
            const footer = await slice(file, file.size - 128, 128);
            if (code(footer, 0).startsWith('TAG')) tags.genre = genres[footer[127]] || '';
        }
    } catch {
        // A damaged tag should never prevent importing a playable file.
    }
    return tags;
}
