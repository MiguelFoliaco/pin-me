import React, { useEffect, useRef, useState } from 'react'

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));


export const useDrag = ({ cWidth, cHeight }: { cWidth: number, cHeight: number }) => {
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [viewport, setViewport] = useState({
        width: window.innerWidth,
        height: window.innerHeight,
    });

    const dragging = useRef(false);
    const last = useRef({ x: 0, y: 0 });

    useEffect(() => {
        const onResize = () => {
            setViewport({
                width: window.innerWidth,
                height: window.innerHeight,
            });
        };

        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        dragging.current = true;
        last.current = {
            x: e.clientX,
            y: e.clientY,
        };

        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!dragging.current) return;

        const dx = e.clientX - last.current.x;
        const dy = e.clientY - last.current.y;

        const minX = viewport.width - cWidth;
        const minY = viewport.height - cHeight;

        const maxX = 0;
        const maxY = 0;

        setPosition((prev) => ({
            x: clamp(prev.x + dx, minX, maxX),
            y: clamp(prev.y + dy, minY, maxY),
        }));

        last.current = {
            x: e.clientX,
            y: e.clientY,
        };
    };

    const onPointerUp = () => {
        dragging.current = false;
    };

    return { position, viewport, onPointerDown, onPointerMove, onPointerUp };
}
