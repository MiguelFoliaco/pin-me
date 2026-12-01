
import { useCallback, useEffect, useState } from 'react';
import { useDrag } from './hooks/use-drag';
import { createReferenceFromFile, getImageFiles } from '../clipboard';
import { loadReferences, migrateLegacyImageSources, saveReferences } from '../storage';
import type { ReferenceImage } from '../types';
import { Image } from './img';

const CANVAS_WIDTH = 5000;
const CANVAS_HEIGHT = 5000;

export function Studio() {
    const { position, onPointerDown, onPointerMove, onPointerUp } = useDrag({ cHeight: CANVAS_HEIGHT, cWidth: CANVAS_WIDTH });
    const [images, setImages] = useState<ReferenceImage[]>([]);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const onPaste = (e: ClipboardEvent) => {
            const files = e.clipboardData?.files;
            if (files) {
                getImageFiles(files).forEach(async (file, i) => {
                    try {
                        const referenceImage = await createReferenceFromFile(file, i);
                        setImages((current) => {
                            const next = [...current, referenceImage];
                            if (!saveReferences(next)) {
                                setError('No se pudo guardar la referencia en el navegador.');
                            }
                            return next;
                        });
                    } catch (pasteError) {
                        console.error('No se pudo guardar la imagen pegada.', pasteError);
                        setError('No se pudo guardar la imagen pegada.');
                    }
                });
            }
        };

        document.addEventListener('paste', onPaste);
        return () => document.removeEventListener('paste', onPaste);
    }, []);

    useEffect(() => {
        let cancelled = false;
        const initialize = async () => {
            try {
                const savedImages = loadReferences();
                const needsMigration = savedImages.some((image) => image.src.startsWith('data:image/'));
                const loadedImages = await migrateLegacyImageSources(savedImages);
                if (cancelled) return;
                if (needsMigration) {
                    if (!saveReferences(loadedImages)) {
                        throw new Error('No se pudieron guardar las referencias migradas.')
                    }
                }
                setImages(loadedImages);
            } catch (loadError) {
                console.error('No se pudieron cargar o migrar las imágenes guardadas.', loadError);
                setError('No se pudieron cargar las imágenes guardadas. Intenta recargar la página.');
            }
        };
        void initialize();
        return () => { cancelled = true; };
    }, []);

    const handleChangeImage = useCallback((nextImage: ReferenceImage) => {
        setImages((current) => {
            const next = current.map((img) => (img.id === nextImage.id ? nextImage : img));
            if (!saveReferences(next)) {
                setError('No se pudieron guardar los cambios de la imagen.');
            }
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
            {error && (
                <div role="alert" className="alert alert-error absolute top-20 left-1/2 z-20 w-fit -translate-x-1/2">
                    {error}
                </div>
            )}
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
                    <Image imgProps={e} reload={() => setImages(loadReferences())} key={e.id} onChange={handleChangeImage} onError={setError} />
                ))}
            </div>
        </div>
    );
}