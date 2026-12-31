/* eslint-disable react/prop-types -- React 19 workspace without prop-types package */
/*
 * Brick Breakout Mini-Game for iPod Classic Simulator
 * Adapted from ipod-classic-js (https://github.com/tvillarete/ipod-classic-js)
 * MIT License — Copyright (c) 2019 Tanner Villarete
 */
import { useEffect, useRef } from 'react';

const BRICK_ROWS = [
    { top: '#ffc4c4', bottom: '#ef1a1a', points: 7 },
    { top: '#ffcaa1', bottom: '#ff781e', points: 5 },
    { top: '#fef2bd', bottom: '#f0c31f', points: 3 },
    { top: '#a7ffd1', bottom: '#17c870', points: 1 },
    { top: '#8cc8ff', bottom: '#0064de', points: 1 },
];

export function IpodBrickGame({ onQuit }) {
    const canvasRef = useRef(null);
    const onQuitRef = useRef(onQuit);
    onQuitRef.current = onQuit;

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;

        const W = 218;
        const H = 144;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = W * dpr;
        canvas.height = H * dpr;

        const ctx = canvas.getContext('2d');
        if (!ctx) return undefined;
        ctx.scale(dpr, dpr);

        const paddleW = 46;
        const paddleH = 6;
        const paddleY = H - paddleH - 4;
        const ballR = 4.2;

        let phase = 'waiting'; // 'waiting' | 'playing' | 'gameOver'
        let score = 0;
        let lives = 3;
        let menuIdx = 0;
        let paddleX = (W - paddleW) / 2;
        let paddleVx = 0;
        let ballX = W / 2;
        let ballY = paddleY - ballR - 1;
        let ballVx = 1.55;
        let ballVy = -1.65;
        let animId = null;

        const cols = 8;
        const brickSpacing = 2.5;
        const brickMarginX = 5;
        const brickW = (W - brickMarginX * 2 - brickSpacing * (cols - 1)) / cols;
        const brickH = 7.5;
        const brickTopOffset = 18;

        const buildBricks = () => {
            const list = [];
            for (let r = 0; r < BRICK_ROWS.length; r++) {
                for (let c = 0; c < cols; c++) {
                    list.push({
                        x: brickMarginX + c * (brickW + brickSpacing),
                        y: brickTopOffset + r * (brickH + brickSpacing),
                        w: brickW,
                        h: brickH,
                        row: r,
                        alive: true,
                    });
                }
            }
            return list;
        };

        let bricks = buildBricks();

        const resetBallOnPaddle = () => {
            ballX = paddleX + paddleW / 2;
            ballY = paddleY - ballR - 1;
            ballVx = (Math.random() > 0.5 ? 1 : -1) * 1.55;
            ballVy = -1.65;
        };

        const resetGame = () => {
            score = 0;
            lives = 3;
            menuIdx = 0;
            paddleX = (W - paddleW) / 2;
            paddleVx = 0;
            bricks = buildBricks();
            resetBallOnPaddle();
            phase = 'playing';
        };

        const movePaddle = (dir) => {
            if (phase === 'gameOver') {
                menuIdx = dir > 0 ? 1 : 0;
                return;
            }
            paddleVx = dir * 4.4;
        };

        const handleSelect = () => {
            if (phase === 'waiting') {
                phase = 'playing';
            } else if (phase === 'gameOver') {
                if (menuIdx === 0) resetGame();
                else onQuitRef.current?.();
            }
        };

        const onForward = () => movePaddle(1);
        const onBackward = () => movePaddle(-1);
        const onCenter = () => handleSelect();
        const onKeyDown = (e) => {
            if (e.key === 'ArrowRight') movePaddle(1);
            else if (e.key === 'ArrowLeft') movePaddle(-1);
            else if (e.key === 'Enter' || e.key === ' ') handleSelect();
        };

        window.addEventListener('ipod-wheel-forward', onForward);
        window.addEventListener('ipod-wheel-backward', onBackward);
        window.addEventListener('ipod-wheel-select', onCenter);
        window.addEventListener('keydown', onKeyDown);

        const draw = () => {
            // Sky-blue Brick gradient matching ipod-classic-js
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, 'rgb(64, 162, 247)');
            bg.addColorStop(1, 'rgb(141, 204, 254)');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

            // Score & Lives HUD
            ctx.fillStyle = 'rgba(255,255,255,0.92)';
            ctx.font = 'bold 8.5px "Helvetica Neue", sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(`SCORE ${score}`, 6, 11);
            ctx.textAlign = 'right';
            ctx.fillText(`♥ ${lives}`, W - 6, 11);

            // Bricks
            for (const b of bricks) {
                if (!b.alive) continue;
                const style = BRICK_ROWS[b.row];
                const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
                grad.addColorStop(0, style.top);
                grad.addColorStop(1, style.bottom);
                ctx.fillStyle = grad;
                ctx.fillRect(b.x, b.y, b.w, b.h);
                ctx.strokeStyle = 'rgba(0,0,0,0.22)';
                ctx.lineWidth = 0.6;
                ctx.strokeRect(b.x, b.y, b.w, b.h);
            }

            // Update physics
            if (phase === 'playing') {
                paddleX = Math.max(3, Math.min(W - paddleW - 3, paddleX + paddleVx));
                paddleVx *= 0.84;
                if (Math.abs(paddleVx) < 0.08) paddleVx = 0;

                ballX += ballVx;
                ballY += ballVy;

                if (ballX - ballR <= 0) {
                    ballX = ballR;
                    ballVx = Math.abs(ballVx);
                } else if (ballX + ballR >= W) {
                    ballX = W - ballR;
                    ballVx = -Math.abs(ballVx);
                }
                if (ballY - ballR <= 13) {
                    ballY = 13 + ballR;
                    ballVy = Math.abs(ballVy);
                }

                // Paddle bounce
                if (
                    ballVy > 0 &&
                    ballY + ballR >= paddleY &&
                    ballY - ballR <= paddleY + paddleH &&
                    ballX >= paddleX - 2 &&
                    ballX <= paddleX + paddleW + 2
                ) {
                    const hitOffset = (ballX - (paddleX + paddleW / 2)) / (paddleW / 2);
                    ballVx = hitOffset * 2.25;
                    ballVy = -Math.abs(ballVy);
                    ballY = paddleY - ballR;
                }

                // Brick collisions
                for (const b of bricks) {
                    if (!b.alive) continue;
                    if (
                        ballX + ballR > b.x &&
                        ballX - ballR < b.x + b.w &&
                        ballY + ballR > b.y &&
                        ballY - ballR < b.y + b.h
                    ) {
                        b.alive = false;
                        ballVy = -ballVy;
                        score += BRICK_ROWS[b.row].points;
                        break;
                    }
                }

                if (bricks.every((b) => !b.alive)) {
                    bricks = buildBricks();
                    resetBallOnPaddle();
                    phase = 'waiting';
                }

                if (ballY - ballR > H) {
                    lives -= 1;
                    if (lives <= 0) {
                        phase = 'gameOver';
                    } else {
                        resetBallOnPaddle();
                        phase = 'waiting';
                    }
                }
            } else if (phase === 'waiting') {
                paddleX = Math.max(3, Math.min(W - paddleW - 3, paddleX + paddleVx));
                paddleVx *= 0.84;
                ballX = paddleX + paddleW / 2;
                ballY = paddleY - ballR - 1;
            }

            // Brushed metallic paddle
            const padGrad = ctx.createLinearGradient(0, paddleY, 0, paddleY + paddleH);
            padGrad.addColorStop(0, '#f8fafc');
            padGrad.addColorStop(0.5, '#cbd5e1');
            padGrad.addColorStop(1, '#64748b');
            ctx.fillStyle = padGrad;
            ctx.beginPath();
            ctx.roundRect(paddleX, paddleY, paddleW, paddleH, 3);
            ctx.fill();
            ctx.strokeStyle = 'rgba(0,0,0,0.4)';
            ctx.lineWidth = 0.7;
            ctx.stroke();

            // Shaded 3D ball
            const ballGrad = ctx.createRadialGradient(
                ballX - ballR * 0.3,
                ballY - ballR * 0.3,
                0.6,
                ballX,
                ballY,
                ballR
            );
            ballGrad.addColorStop(0, '#ffffff');
            ballGrad.addColorStop(0.5, '#d4d8df');
            ballGrad.addColorStop(1, '#475569');
            ctx.fillStyle = ballGrad;
            ctx.beginPath();
            ctx.arc(ballX, ballY, ballR, 0, Math.PI * 2);
            ctx.fill();

            if (phase === 'waiting') {
                ctx.fillStyle = 'rgba(10, 20, 38, 0.72)';
                ctx.fillRect(36, H / 2 + 12, W - 72, 18);
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 8px "Helvetica Neue", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('Дунд товчийг дарж эхэлнэ үү', W / 2, H / 2 + 24);
            } else if (phase === 'gameOver') {
                ctx.fillStyle = 'rgba(10, 14, 24, 0.8)';
                ctx.fillRect(38, 38, W - 76, 68);
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 10px "Helvetica Neue", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('GAME OVER', W / 2, 54);
                ctx.font = 'bold 8px "Helvetica Neue", sans-serif';
                ctx.fillText(`Оноо: ${score}`, W / 2, 67);

                ['New Game', 'Quit'].forEach((label, idx) => {
                    const y = 76 + idx * 14;
                    if (idx === menuIdx) {
                        ctx.fillStyle = '#1d72d8';
                        ctx.fillRect(54, y - 9, W - 108, 12);
                    }
                    ctx.fillStyle = '#ffffff';
                    ctx.fillText(label, W / 2, y);
                });
            }

            animId = window.requestAnimationFrame(draw);
        };

        animId = window.requestAnimationFrame(draw);

        return () => {
            if (animId) window.cancelAnimationFrame(animId);
            window.removeEventListener('ipod-wheel-forward', onForward);
            window.removeEventListener('ipod-wheel-backward', onBackward);
            window.removeEventListener('ipod-wheel-select', onCenter);
            window.removeEventListener('keydown', onKeyDown);
        };
    }, []);

    return (
        <div
            className="flex-1 relative overflow-hidden cursor-pointer select-none"
            onClick={(e) => {
                e.stopPropagation();
                window.dispatchEvent(new CustomEvent('ipod-wheel-select'));
            }}
        >
            <canvas ref={canvasRef} className="w-full h-full block" />
        </div>
    );
}
