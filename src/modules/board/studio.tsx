
import { useCallback, useEffect, useState } from 'react';
import { useDrag } from './hooks/use-drag';
import { createReferenceFromFile } from '../clipboard';
import { loadReferences, saveReferences } from '../storage';
import type { ReferenceImage } from '../types';
import { Image } from './img';

const CANVAS_WIDTH = 5000;
const CANVAS_HEIGHT = 5000;

export function Studio() {
    const { position, onPointerDown, onPointerMove, onPointerUp } = useDrag({ cHeight: CANVAS_HEIGHT, cWidth: CANVAS_WIDTH });
    const [images, setImages] = useState<ReferenceImage[]>([]);

    useEffect(() => {
        const onPaste = (e: ClipboardEvent) => {
            const files = e.clipboardData?.files;
            if (files) {
                Array.from(files).forEach(async (file, i) => {
                    const referenceImage = await createReferenceFromFile(file, i);
                    if (!referenceImage) return;
                    setImages((current) => {
                        const next = [...current, referenceImage];
                        saveReferences(next);
                        return next;
                    });
                });
            }
        };

        document.addEventListener('paste', onPaste);
        return () => document.removeEventListener('paste', onPaste);
    }, []);

    useEffect(() => {
        const _images = loadReferences();
        if (_images.length) {
            setImages(_images);
        }
    }, []);

    const handleChangeImage = useCallback((nextImage: ReferenceImage) => {
        setImages((current) => {
            const next = current.map((img) => (img.id === nextImage.id ? nextImage : img));
            saveReferences(next);
            return next;
        });
    }, []);

    return (
        <div
            className="w-screen h-screen overflow-hidden bg-base-100"
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
        >
            <div
                onPointerDown={onPointerDown}
                className="cursor-grab relative active:cursor-grabbing grid-squares"
                style={{
                    width: CANVAS_WIDTH,
                    height: CANVAS_HEIGHT,
                    transform: `translate(${position.x}px, ${position.y}px)`,
                    touchAction: 'none',
                    willChange: 'transform',
                }}
            >
                {images.map((e) => (
                    <Image imgProps={e} reload={() => setImages(loadReferences())} key={e.id} onChange={handleChangeImage} />
                ))}
            </div>
        </div>
    );
}