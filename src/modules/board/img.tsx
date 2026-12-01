import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { ReferenceImage } from '../types';
import { Delete, FlipHorizontal, RotateCw, } from 'lucide-react';
import { deleteReference, loadImageAsset } from '../storage';

type ImageProps = {
    imgProps: ReferenceImage;
    onChange: (image: ReferenceImage) => void;
    reload: () => void;
    onError: (message: string) => void;
};

export const Image = ({ imgProps: e, onChange, reload, onError }: ImageProps) => {
    const [coords, setCoords] = useState({
        x: e.x,
        y: e.y,
    });
    const [filters, setFilters] = useState({ grayscale: e.grayscale, mirror: e.mirror, rotation: e.rotation });
    const [source, setSource] = useState(e.src);
    const [sourceError, setSourceError] = useState(false);

    const [isDragging, setIsDragging] = useState(false);

    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let cancelled = false;
        let objectUrl: string | undefined;

        if (!e.imageAssetId) {
            setSource(e.src);
            setSourceError(false);
            return;
        }

        setSource('');
        setSourceError(false);
        void loadImageAsset(e.imageAssetId).then((blob) => {
            if (!blob) {
                throw new Error(`No se encontró el archivo de imagen ${e.imageAssetId}.`);
            }
            const nextObjectUrl = URL.createObjectURL(blob);
            if (cancelled) {
                URL.revokeObjectURL(nextObjectUrl);
                return;
            }
            objectUrl = nextObjectUrl;
            setSource(nextObjectUrl);
        }).catch((error: unknown) => {
            console.error('No se pudo cargar la imagen.', error);
            if (!cancelled) setSourceError(true);
        });

        return () => {
            cancelled = true;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [e.imageAssetId, e.src]);

    const offset = useRef({
        x: 0,
        y: 0,
        parentX: 0,
        parentY: 0,
    });

    useEffect(() => {
        setCoords({ x: e.x, y: e.y });
    }, [e.x, e.y]);

    const onPointerDown = (ev: ReactPointerEvent<HTMLDivElement>) => {
        ev.stopPropagation();

        const rect = ref.current?.getBoundingClientRect();
        const parentRect = ref.current?.parentElement?.getBoundingClientRect();
        if (!rect || !parentRect) return;

        offset.current = {
            x: ev.clientX - rect.left,
            y: ev.clientY - rect.top,
            parentX: parentRect.left,
            parentY: parentRect.top,
        };

        setIsDragging(true);
        ref.current?.setPointerCapture(ev.pointerId);
    };

    useEffect(() => {
        if (!isDragging) return;

        const onPointerMove = (ev: PointerEvent) => {
            setCoords({
                x: ev.clientX - offset.current.x - offset.current.parentX,
                y: ev.clientY - offset.current.y - offset.current.parentY,
            });
        };

        const onPointerUp = (ev: PointerEvent) => {
            setIsDragging(false);
            onChange({
                ...e,
                x: ev.clientX - offset.current.x - offset.current.parentX,
                y: ev.clientY - offset.current.y - offset.current.parentY,
            });
        };

        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);

        return () => {
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
        };
    }, [isDragging, e, onChange]);


    const onDelete = async () => {
        try {
            await deleteReference(e.id);
            reload();
        } catch (error) {
            console.error('No se pudo eliminar el archivo de imagen.', error);
            onError('No se pudo eliminar la imagen.');
        }
    }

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
                cursor: isDragging ? 'grabbing' : 'grab',
            }}
        >
            <div className="relative">
                {sourceError ? (
                    <div role="alert" className="flex items-center justify-center bg-base-200 text-error" style={{ width: e.width, height: 200 }}>
                        No se pudo cargar la imagen
                    </div>
                ) : <img
                    className='transition-all'
                    src={source}
                    width={e.width}
                    draggable={false}
                    style={{
                        width: e.width,
                        userSelect: 'none',
                        pointerEvents: isDragging ? 'none' : 'auto',
                        transform: `rotate(${filters.rotation}deg) scaleX(${filters.mirror ? -1 : 1})`,
                        filter: `grayscale(${filters.grayscale ? 1 : 0})`,
                    }}
                />}

                <button
                    onPointerDown={(e) => e.stopPropagation()}
                    className="absolute opacity-20 hover:opacity-100 top-2 right-2 btn btn-circle btn-sm btn-error"
                    type="button"
                    onClick={onDelete}
                >
                    <Delete />
                </button>

                <div className='bottom-0 gap-2 bg-base-100  w-full h-fit flex items-center p-2'>
                    <button
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                            e.stopPropagation();
                            setFilters({ ...filters, grayscale: !filters.grayscale })
                        }} className='btn cursor-pointer btn-circle btn-sm btn-outline'>
                        <span className={`w-4 h-4 transition-colors rounded-full bg-linear-to-tr ${filters.grayscale ? 'from-blue-500 to-pink-500' : 'from-black to-white'}`} />
                    </button>
                    <button
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                            e.stopPropagation();
                            setFilters({ ...filters, mirror: !filters.mirror })
                        }} className='btn cursor-pointer btn-circle btn-sm btn-outline'>
                        <FlipHorizontal className='w-4 h-4' />
                    </button>
                    <button
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                            e.stopPropagation();
                            setFilters({ ...filters, rotation: (filters.rotation ?? 0) + 90 })
                        }} className='btn cursor-pointer btn-circle btn-sm btn-outline'>
                        <RotateCw className='w-4 h-4' />
                    </button>
                    <input
                        aria-label={`Tamaño de ${e.name}`}
                        className="range range-xs range-primary max-w-24"
                        type="range"
                        min={100}
                        max={900}
                        step={25}
                        value={e.width}
                        onPointerDown={(event) => event.stopPropagation()}
                        onChange={(event) => onChange({ ...e, width: Number(event.target.value) })}
                    />

                </div>
            </div>
        </div>
    );
};