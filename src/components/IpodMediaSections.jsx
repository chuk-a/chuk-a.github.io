/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from 'react';

const media = {
    Videos: { type: 'video', label: 'Видео нэмэх', empty: 'Төхөөрөмжөөсөө видео сонгоорой.' },
    Photos: { type: 'image', label: 'Зураг нэмэх', empty: 'Төхөөрөмжөөсөө зураг сонгоорой.' },
    Podcasts: { type: 'audio', label: 'Дугаар нэмэх', empty: 'Подкастын аудио файл сонгоорой.' },
};

const signalSlots = [0, 1, 2, 3, 4, 5, 6];
const signalRounds = 10;

function SignalGame({ onBack }) {
    const [game, setGame] = useState(null);
    const [cursor, setCursor] = useState(0);
    const round = game?.round || 0;
    const playing = round > 0 && round <= signalRounds;

    useEffect(() => {
        if (!playing) return;
        const timer = setInterval(() => setCursor(slot => (slot + 1) % signalSlots.length), 610 - round * 30);
        return () => clearInterval(timer);
    }, [playing, round]);

    function selectSignal() {
        const nextTarget = Math.floor(Math.random() * signalSlots.length);
        if (!playing) {
            setCursor(0);
            setGame({ round: 1, points: 0, target: nextTarget, lastHit: null });
            return;
        }
        const hit = cursor === game.target;
        setGame({
            round: round + 1,
            points: game.points + Number(hit),
            target: (nextTarget + (nextTarget === game.target ? 1 : 0)) % signalSlots.length,
            lastHit: hit,
        });
    }

    return (
        <section className="emu-games" aria-labelledby="signal-game-title">
            <button className="emu-games-back" type="button" onClick={onBack}>← Extras</button>
            <h3 id="signal-game-title">Дохио тааруулах</h3>
            <p>Хөдөлж буй тэмдэг хүрээтэй нүдэнд ирэхэд SELECT дарна. Нийт {signalRounds} оролдлого.</p>
            <div className="emu-signal-board" aria-hidden="true">
                {signalSlots.map(slot => (
                    <span key={slot} data-target={playing && slot === game.target}
                        data-cursor={playing && slot === cursor}>
                        {playing && slot === cursor ? '◆' : '·'}
                    </span>
                ))}
            </div>
            <div className="emu-signal-status" role="status">
                {playing && <span>{round} / {signalRounds} · Оноо {game.points}</span>}
                {playing && game.lastHit !== null && <span>{game.lastHit ? 'Таарлаа' : 'Зөрлөө'}</span>}
                {!playing && game && <span>Нийт оноо {game.points} / {signalRounds}</span>}
            </div>
            <button type="button" className="emu-signal-select" onClick={selectSignal}>
                {playing ? 'SELECT' : game ? 'Дахин тоглох' : 'Эхлэх'}
            </button>
        </section>
    );
}

function Extras() {
    const [showGames, setShowGames] = useState(false);
    const [now, setNow] = useState(() => Date.now());
    const [started, setStarted] = useState(null);
    const [accumulated, setAccumulated] = useState(0);

    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), started === null ? 1000 : 100);
        return () => clearInterval(timer);
    }, [started]);

    const elapsed = Math.floor((accumulated + (started === null ? 0 : Math.max(0, now - started))) / 100);
    const display = [Math.floor(elapsed / 600), Math.floor(elapsed / 10) % 60, elapsed % 10];

    function toggleTimer() {
        const timestamp = Date.now();
        if (started !== null) setAccumulated(accumulated + timestamp - started);
        setNow(timestamp);
        setStarted(started === null ? timestamp : null);
    }

    if (showGames) return <SignalGame onBack={() => setShowGames(false)} />;

    return (
        <div className="emu-extra">
            <button className="emu-games-menu" type="button" onClick={() => setShowGames(true)}>
                Games <span aria-hidden="true">›</span>
            </button>
            <div>
                <h3>Цаг</h3>
                <time>{new Intl.DateTimeFormat('mn-MN', { timeStyle: 'short' }).format(now)}</time>
                <p>{new Intl.DateTimeFormat('mn-MN', { dateStyle: 'full' }).format(now)}</p>
            </div>
            <div>
                <h3>Секундомер</h3>
                <time>{String(display[0]).padStart(2, '0')}:{String(display[1]).padStart(2, '0')}.{display[2]}</time>
                <div className="emu-extra-buttons">
                    <button type="button" onClick={toggleTimer}>{started === null ? 'Эхлэх' : 'Зогсоох'}</button>
                    <button type="button" onClick={() => { setStarted(null); setAccumulated(0); }}>Тэглэх</button>
                </div>
            </div>
        </div>
    );
}

export function IpodMediaSections({ section, onClose }) {
    const dialog = useRef(null);
    const input = useRef(null);
    const urls = useRef(new Set());
    const [library, setLibrary] = useState({ Videos: [], Photos: [], Podcasts: [] });
    const [index, setIndex] = useState(0);
    const [error, setError] = useState('');
    const config = media[section];
    const items = library[section] || [];
    const item = items[index];

    useEffect(() => {
        const urlsToRelease = urls.current;
        return () => {
            urlsToRelease.forEach(url => URL.revokeObjectURL(url));
            urlsToRelease.clear();
        };
    }, []);

    useEffect(() => {
        const element = dialog.current;
        if (!section || element.open) return;
        setError('');
        setIndex(0);
        element.showModal();
    }, [section]);

    function loadFiles(files) {
        if (!files.length || !config) return;
        const additions = Array.from(files)
            .filter(file => !file.type || file.type.startsWith(config.type + '/'))
            .map(file => {
                const url = URL.createObjectURL(file);
                urls.current.add(url);
                return { url, name: file.name };
            });
        if (!additions.length) {
            setError('Энэ хэсэгт тохирох файл сонгоно уу.');
            return;
        }
        setLibrary(previous => ({ ...previous, [section]: [...previous[section], ...additions] }));
        setIndex(items.length);
        setError('');
    }

    return (
        <dialog className="emu-dialog emu-media" ref={dialog} aria-labelledby="emu-section-title"
            onClose={onClose}
            onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}
            onDragOver={event => { event.preventDefault(); event.stopPropagation(); }}
            onDrop={event => {
                event.preventDefault();
                event.stopPropagation();
                loadFiles(event.dataTransfer.files);
            }}>
            <button type="button" onClick={() => dialog.current.close()} aria-label="Хаах">×</button>
            <article className="emu-tips">
                <h2 id="emu-section-title">{section}</h2>
                {section === 'Extras' && <Extras />}
                {config && (
                    <>
                        {item ? (
                            <figure>
                                {section === 'Photos' && <img src={item.url} alt={item.name} />}
                                {section === 'Videos' && <video src={item.url} controls playsInline preload="metadata" />}
                                {section === 'Podcasts' && <audio src={item.url} controls preload="metadata" />}
                                <figcaption>{item.name}</figcaption>
                            </figure>
                        ) : <p>{config.empty}</p>}
                        {items.length > 1 && (
                            <div className="emu-media-navigation">
                                <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)}>Өмнөх</button>
                                <span>{index + 1} / {items.length}</span>
                                <button type="button" disabled={index + 1 === items.length} onClick={() => setIndex(index + 1)}>Дараах</button>
                            </div>
                        )}
                        <button type="button" className="emu-add" onClick={() => input.current.click()}>{config.label}</button>
                        <input key={section} ref={input} type="file" accept={config.type + '/*'} multiple hidden
                            onChange={event => { loadFiles(event.target.files); event.target.value = ''; }} />
                        {error && <p role="status">{error}</p>}
                    </>
                )}
            </article>
        </dialog>
    );
}
