/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { isIpodDedicatedSite } from '../utils/siteDomain';
import { Shell } from './ipodjs/Shell';
import { readTrack } from './ipodAudioMeta';
import { IpodMediaSections } from './IpodMediaSections';
import './ipod-emulator.css';

const root = '/ipods/emulator/';
const player = '/ipods/classipod/index.html';

function Instructions() {
    return (
        <article className="emu-tips">
            <h2 id="emu-tips-title">Хэрхэн ашиглах вэ?</h2>
            <p>Дугуйг хуруугаараа эсвэл хулганаар тойруулан эргүүлж, голын товчийг дарж сонгоорой.</p>
            <dl>
                <div><dt>Цомгуудаа үзэх</dt><dd>Music → Cover Flow</dd></div>
                <div><dt>Дуу сонгох</dt><dd>Music → Songs</dd></div>
                <div><dt>Буцах</dt><dd>MENU</dd></div>
                <div><dt>Тоглуулах / түр зогсоох</dt><dd>▶ Ⅱ</dd></div>
                <div><dt>Өмнөх / дараах дуу</dt><dd>◀◀ · ▶▶</dd></div>
            </dl>
            <p><b>Дуу нэмэх</b> товчоор эсвэл файл чирж оруулахад тоглуулагч дахин ачаалж, таны дууг санд нэмнэ. Файл сервер рүү илгээгдэхгүй. Эмулятораас гарахад нэмсэн дуунууд арилна.</p>
            <p>Жишээ гурван аяыг Sound ашиглан бүтээв.</p>
            <p><a href="https://github.com/tvillarete/ipod-classic-js" target="_blank" rel="noreferrer">iPod.js</a> · Tanner Villarete · <a href={root+'iPod-js-LICENSE.txt'} target="_blank" rel="noreferrer">MIT</a></p>
            <p><a href="https://github.com/adeeteya/Classipod" target="_blank" rel="noreferrer">ClassiPod</a> · <a href={root+'ClassiPod-LICENSE.txt'} target="_blank" rel="noreferrer">BSD-4-Clause</a><br/>This product includes software developed by Aditya R.</p>
        </article>
    );
}

function audioLength(src) {
    return new Promise(resolve => {
        const audio = new Audio();
        const finish = value => {
            clearTimeout(timeout);
            audio.onloadedmetadata = audio.onerror = null;
            audio.removeAttribute('src');
            resolve(value);
        };
        const timeout = setTimeout(() => finish(0), 8000);
        audio.preload = 'metadata';
        audio.onloadedmetadata = () => finish(Number.isFinite(audio.duration) ? audio.duration : 0);
        audio.onerror = () => finish(0);
        audio.src = src;
    });
}

export function IpodEmulatorPage({ embedded = false, active = true, finish, wheelFinish, clickerEnabled, tilted = false, compact = false }) {
    const [notice,setNotice] = useState('');
    const [dragging,setDragging] = useState(false);
    const [tracks,setTracks] = useState([]);
    const [section,setSection] = useState(null);
    const [musicDetail, setMusicDetail] = useState(null);
    const chooser = useRef(null);
    const selectedAlbum = useRef(null);
    const help = useRef(null);
    const musicDialog = useRef(null);
    const device = useRef(null);
    const urls = useRef(new Set());
    const busy = useRef(false);
    const mounted = useRef(true);

    useEffect(() => {
        const files = urls.current;
        const shell = device.current;
        // Flutter reads its pixel ratio on a viewport resize. CSS transforms
        // alone don't resize the iframe when moving between desktop displays.
        function updateSize() {
            const width = window.devicePixelRatio >= 1.5 ? 480 : 478;
            shell.style.setProperty('--screen-width', width + 'px');
            const renderedWidth = shell.clientWidth;
            if (renderedWidth) shell.style.setProperty('--scale', String(renderedWidth / width));
        }
        updateSize();
        const observer = new ResizeObserver(updateSize);
        observer.observe(shell);
        window.addEventListener('resize', updateSize);
        mounted.current = true;
        return () => {
            observer.disconnect();
            window.removeEventListener('resize', updateSize);
            mounted.current = false;
            files.forEach(url => URL.revokeObjectURL(url));
            files.clear();
        };
    }, []);

    useEffect(() => {
        if (musicDetail && !musicDialog.current.open) musicDialog.current.showModal();
    }, [musicDetail]);

    function urlFor(file) {
        const url = URL.createObjectURL(file);
        urls.current.add(url);
        return url;
    }
    function chooseFiles(album = null) {
        selectedAlbum.current = album;
        chooser.current.click();
    }

    async function addFiles(files, album) {
        if (busy.current || !files.length) return;
        busy.current = true;
        setNotice('Дууны мэдээллийг уншиж байна…');
        try {
            const batch = Array.from(files);
            const additions = [];
            const ids = new Set(tracks.map(tr => tr.id));
            for (const file of batch) {
                if (!mounted.current) return;
                const id = JSON.stringify([file.name,file.size,file.lastModified]);
                if (ids.has(id) || !(/\.(mp3|wav|ogg|m4a|aac|flac|opus)$/i.test(file.name) || file.type.startsWith('audio/'))) continue;
                const src = urlFor(file);
                const [meta,duration] = await Promise.all([readTrack(file),audioLength(src)]);
                if (!mounted.current) return;
                if (!duration) {
                    URL.revokeObjectURL(src);
                    urls.current.delete(src);
                    continue;
                }
                ids.add(id);
                const track = { ...meta, id, src, duration };
                if (album) {
                    track.album = album.album;
                    track.artist = album.artist;
                    track.cover = album.cover;
                    track.mime = 'image/webp';
                } else {
                    track.cover = meta.cover ? urlFor(meta.cover) : location.origin + root + 'blue-sky.png';
                    track.mime = meta.cover?.type || 'image/png';
                }
                additions.push(track);
            }
            if (additions.length) setTracks([...tracks,...additions]);
            setNotice(additions.length ? additions.length + ' дуу нэмлээ · Music → Songs' : 'Өөр аудио файл сонгоно уу.');
        } finally {
            busy.current = false;
        }
    }

    function configureFrame(frame) {
        if (!frame) return;
        frame.localTracks = tracks;
        frame.initialFinish = finish;
        frame.wheelFinish = wheelFinish;
        frame.clickerEnabled = clickerEnabled;
        frame.openSection = setSection;
        frame.openAlbum = setMusicDetail;
        frame.setFinish = colors => {
            if (colors.length < 2) return;
            device.current?.style.setProperty('--face-top', colors[0]);
            device.current?.style.setProperty('--face-bottom', colors.at(-1));
        };
    }

    const Container = embedded ? 'div' : 'main';
    const className = ['emulator', embedded && 'emu-embedded', compact && 'emu-compact'].filter(Boolean).join(' ');
    return (
        <Container className={className} lang="mn" hidden={!active}
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false); }}
            onDrop={e => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}>
            <header className="emu-top" hidden={compact}>
                {!embedded && <Link to={isIpodDedicatedSite() ? '/' : '/ipod-mongolia'}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M21 12H3m7-7-7 7 7 7"/></svg>
                    iPod Mongolia
                </Link>}
                <button className="emu-help" onClick={() => help.current.showModal()} aria-label="Заавар">
                    <span>?</span><b>Заавар</b>
                </button>
                <button className="emu-add" onClick={() => chooseFiles()}>
                    <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M10 2v16M2 10h16"/></svg>
                    Дуу нэмэх
                </button>
                {embedded && <Link className="emu-full-screen" to="/emulator">Бүтэн дэлгэц →</Link>}
                <input type="file" accept="audio/*,.mp3,.m4a,.ogg,.flac,.wav,.aac" ref={chooser} multiple hidden
                    onChange={e => {
                        addFiles(e.target.files, selectedAlbum.current);
                        selectedAlbum.current = null;
                        e.target.value = '';
                    }} />
            </header>
            {!embedded && <h1 className="sr-only">iPod Classic эмулятор</h1>}
            <div className="emu-stage">
                <div className={tilted ? 'emu-device emu-tilted' : 'emu-device'} ref={device}>
                    <Shell $deviceTheme={finish || 'black'} style={{
                        background: 'linear-gradient(180deg, #fff2, transparent 17%, #0002 87%, #0004), linear-gradient(180deg, var(--face-top, #757577), var(--face-bottom, #272725))',
                    }}>
                        {active && <iframe key={[tracks.length, finish, wheelFinish].join(':')} title="iPod Mongolia" src={player}
                            ref={configureFrame} allow="autoplay"/>}
                    </Shell>
                </div>
                <div className="emu-hint" role="status" hidden={compact && !notice}>
                    {notice || 'Дугуйг эргүүлж, голын товчоор сонгоно'}
                </div>
            </div>
            {dragging && <div className="emu-drop">Дуугаа энд тавиарай</div>}
            <IpodMediaSections section={section} onClose={() => setSection(null)} />
            <dialog className="emu-dialog emu-cover-detail" ref={musicDialog} aria-labelledby="emu-music-title"
                onClose={() => setMusicDetail(null)}
                onClick={event => { if (event.target === musicDialog.current) musicDialog.current.close(); }}>
                <button type="button" onClick={() => musicDialog.current.close()} aria-label="Хаах">×</button>
                {musicDetail && (
                    <article className="emu-tips">
                        <img src={musicDetail.cover} alt={musicDetail.album + ' цомгийн хавтас'} />
                        <h2 id="emu-music-title">{musicDetail.album}</h2>
                        <p className="emu-album-artist">{musicDetail.artist}</p>
                        <button type="button" className="emu-add" onClick={() => {
                            musicDialog.current.close();
                            chooseFiles(musicDetail);
                        }}>Энэ цомогт дуу нэмэх</button>
                    </article>
                )}
            </dialog>
            <dialog className="emu-dialog" ref={help} aria-labelledby="emu-tips-title"
                onClick={e=>{if (e.target===help.current) help.current.close();}}>
                <button onClick={()=>help.current.close()} aria-label="Хаах">×</button>
                <Instructions/>
            </dialog>
        </Container>
    );
}
