import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { isIpodDedicatedSite } from '../utils/siteDomain';
import { Shell } from './ipodjs/Shell.jsx';
import { readTrack } from './ipodAudioMeta';
import './ipod-emulator.css';

const root = '/ipods/emulator/';
const player = '/ipods/classipod/index.html';

function Instructions() {
    return (
        <article className="emu-tips">
            <h2 id="emu-tips-title">Хэрхэн ашиглах вэ?</h2>
            <p>Цагаан дугуйг хуруугаараа эсвэл хулганаар тойруулан эргүүлж, голын товчийг дарж сонгоорой.</p>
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

export function IpodEmulatorPage() {
    const [notice,setNotice] = useState('');
    const [dragging,setDragging] = useState(false);
    const [tracks,setTracks] = useState([]);
    const chooser = useRef(null);
    const help = useRef(null);
    const device = useRef(null);
    const urls = useRef(new Set());
    const busy = useRef(false);
    const active = useRef(true);

    useEffect(() => {
        const files = urls.current;
        const shell = device.current;
        // Flutter reads its pixel ratio on a viewport resize. CSS transforms
        // alone don't resize the iframe when moving between desktop displays.
        function updateSize() {
            const width = window.devicePixelRatio >= 1.5 ? 455 : 450;
            shell.style.setProperty('--screen-width', width + 'px');
            shell.style.setProperty('--scale', String(shell.getBoundingClientRect().width / width));
        }
        const observer = new ResizeObserver(updateSize);
        observer.observe(shell);
        window.addEventListener('resize', updateSize);
        active.current = true;
        return () => {
            observer.disconnect();
            window.removeEventListener('resize', updateSize);
            active.current = false;
            files.forEach(url => URL.revokeObjectURL(url));
            files.clear();
        };
    }, []);

    function urlFor(file) {
        const url = URL.createObjectURL(file);
        urls.current.add(url);
        return url;
    }
    async function addFiles(files) {
        if (busy.current || !files.length) return;
        busy.current = true;
        setNotice('Дууны мэдээллийг уншиж байна…');
        try {
            const batch = Array.from(files);
            const additions = [];
            const ids = new Set(tracks.map(tr => tr.id));
            for (const file of batch) {
                if (!active.current) return;
                const id = JSON.stringify([file.name,file.size,file.lastModified]);
                if (ids.has(id) || !(/\.(mp3|wav|ogg|m4a|aac|flac|opus)$/i.test(file.name) || file.type.startsWith('audio/'))) continue;
                const src = urlFor(file);
                const [meta,duration] = await Promise.all([readTrack(file),audioLength(src)]);
                if (!active.current) return;
                if (!duration) {
                    URL.revokeObjectURL(src);
                    urls.current.delete(src);
                    continue;
                }
                ids.add(id);
                const cover = meta.cover ? urlFor(meta.cover) : location.origin + root + 'blue-sky.png';
                additions.push({ ...meta, id, src, duration, cover, mime:meta.cover?.type || 'image/png' });
            }
            if (additions.length) setTracks([...tracks,...additions]);
            setNotice(additions.length ? additions.length + ' дуу нэмлээ · Music → Songs' : 'Өөр аудио файл сонгоно уу.');
        } finally {
            busy.current = false;
        }
    }
    return (
        <main className="emulator" lang="mn"
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false); }}
            onDrop={e => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}>
            <header className="emu-top">
                <Link to={isIpodDedicatedSite() ? '/' : '/ipod-mongolia'}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M21 12H3m7-7-7 7 7 7"/></svg>
                    iPod Mongolia
                </Link>
                <button className="emu-help" onClick={() => help.current.showModal()} aria-label="Заавар">
                    <span>?</span><b>Заавар</b>
                </button>
                <button className="emu-add" onClick={() => chooser.current.click()}>
                    <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M10 2v16M2 10h16"/></svg>
                    Дуу нэмэх
                </button>
                <input type="file" accept="audio/*,.mp3,.m4a,.ogg,.flac,.wav,.aac" ref={chooser} multiple hidden
                    onChange={e => {addFiles(e.target.files); e.target.value='';}} />
            </header>
            <h1 className="sr-only">iPod Classic эмулятор</h1>
            <div className="emu-stage">
                <div className="emu-device" ref={device}>
                    <Shell $deviceTheme="silver">
                        <iframe key={tracks.length} title="ClassiPod" src={player}
                            ref={el => { if (el) el.localTracks = tracks; }} allow="autoplay"/>
                    </Shell>
                </div>
                <div className="emu-hint" role="status">
                    {notice || 'Дугуйг эргүүлж, голын товчоор сонгоно'}
                </div>
            </div>
            {dragging && <div className="emu-drop">Дуугаа энд тавиарай</div>}
            <dialog className="emu-dialog" ref={help} aria-labelledby="emu-tips-title"
                onClick={e=>{if (e.target===help.current) help.current.close();}}>
                <button onClick={()=>help.current.close()} aria-label="Хаах">×</button>
                <Instructions/>
            </dialog>
        </main>
    );
}
