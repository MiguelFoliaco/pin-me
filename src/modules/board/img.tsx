import { useEffect, useRef, useState } from 'react';
import type { ReferenceImage } from '../types';
import { Move, X } from 'lucide-react';
import { updateRefermces } from '../storage';

type ImageProps = {
    imgProps: ReferenceImage;
};

export const Image = ({ imgProps: e }: ImageProps) => {
    const [coords, setCoords] = useState({
        x: e.x,
        y: e.y,
    });

    const [isDragging, setIsDragging] = useState(false);

    const ref = useRef<HTMLDivElement>(null);

    const offset = useRef({
        x: 0,
        y: 0,
    });

    const onToggleDragging = () => {
        if (isDragging) {
            updateRefermces({
                ...e,
                x: coords.x,
                y: coords.y,
            });
        }

        setIsDragging((prev) => !prev);
    };

    const onPointerDown = (ev: React.PointerEvent<HTMLDivElement>) => {
        ev.stopPropagation();

        if (!isDragging) return;

        const rect = ref.current!.getBoundingClientRect();

        offset.current = {
            x: ev.clientX - rect.left,
            y: ev.clientY - rect.top,
        };

        ref.current?.setPointerCapture(ev.pointerId);
    };

    useEffect(() => {
        if (!isDragging) return;

        const onPointerMove = (ev: PointerEvent) => {
            setCoords({
                x: ev.clientX - offset.current.x,
                y: ev.clientY - offset.current.y,
            });
        };

        window.addEventListener('pointermove', onPointerMove);

        return () => {
            window.removeEventListener('pointermove', onPointerMove);
        };
    }, [isDragging]);

    return (
        <div
            ref={ref}
            onPointerDown={onPointerDown}
            style={{
                position: 'absolute',
                left: coords.x,
                top: coords.y,
                width: 'fit-content',
                height: 'fit-content',
                cursor: isDragging ? 'grab' : 'default',
            }}
        >
            <div className="relative">
                <img
                    src={e.src}
                    width={300}
                    draggable={false}
                    style={{
                        userSelect: 'none',
                        pointerEvents: isDragging ? 'none' : 'auto',
                        transform: `rotate(${e.rotation}deg) scaleX(${e.mirror ? -1 : 1})`,
                        filter: `grayscale(${e.grayscale ? 1 : 0})`,
                    }}
                />

                <button
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={onToggleDragging}
                    className="absolute top-2 right-2 btn btn-circle btn-sm btn-info"
                >
                    {isDragging ? <X size={16} /> : <Move size={16} />}
                </button>
            </div>
        </div>
    );
};