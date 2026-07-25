
import { useEffect, useState } from 'react';
import { useDrag } from './hooks/use-drag';
import { createReferenceFromFile, getImageFiles } from '../clipboard';
import { loadReferences, saveReferences } from '../storage';
import type { ReferenceImage } from '../types';
import { Image } from './img';

const CANVAS_WIDTH = 5000;
const CANVAS_HEIGHT = 5000;



export function Studio() {

    const { position, onPointerDown, onPointerMove, onPointerUp } = useDrag({ cHeight: CANVAS_HEIGHT, cWidth: CANVAS_WIDTH });
    const [images, setImages] = useState<ReferenceImage[]>([]);

    useEffect(() => {


        document.addEventListener('paste', (e) => {
            const files = e.clipboardData?.files;
            if (files) {
                getImageFiles(files)
                    .forEach(async (file, i) => {
                        const referenceImage = await createReferenceFromFile(file, i);
                        if (!referenceImage) return
                        const newArray = [...loadReferences(), referenceImage]
                        saveReferences(newArray)
                        setImages(newArray)
                    })
            }
        })
    }, [])

    useEffect(() => {
        const _images = loadReferences()
        if (_images.length) {
            setImages(_images)
        }
    }, [])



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
                {
                    images.map(e => (
                        <Image imgProps={e} key={e.id} />
                    ))
                }
            </div>
        </div>
    );
}