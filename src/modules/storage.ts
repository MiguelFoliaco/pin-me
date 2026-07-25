import type { ReferenceImage } from './types'

const STORAGE_KEY = 'pinme:references'

export function loadReferences(): ReferenceImage[] {
    if (typeof window === 'undefined') {
        return []
    }

    try {
        const raw = window.localStorage.getItem(STORAGE_KEY)
        if (!raw) {
            return []
        }

        const parsed = JSON.parse(raw) as unknown
        if (!Array.isArray(parsed)) {
            return []
        }

        return parsed.reduce<ReferenceImage[]>((accumulator, item) => {
            if (!item || typeof item !== 'object') {
                return accumulator
            }

            const candidate = item as Partial<ReferenceImage>
            if (
                typeof candidate.id !== 'string' ||
                typeof candidate.name !== 'string' ||
                typeof candidate.src !== 'string' ||
                typeof candidate.createdAt !== 'string' ||
                typeof candidate.note !== 'string'
            ) {
                return accumulator
            }

            accumulator.push({
                id: candidate.id,
                name: candidate.name,
                src: candidate.src,
                createdAt: candidate.createdAt,
                note: candidate.note,
                rotation: typeof candidate.rotation === 'number' ? candidate.rotation : 0,
                mirror: typeof candidate.mirror === 'boolean' ? candidate.mirror : false,
                grayscale: typeof candidate.grayscale === 'boolean' ? candidate.grayscale : false,
                x: typeof candidate.x === 'number' ? candidate.x : 140,
                y: typeof candidate.y === 'number' ? candidate.y : 140,
                zIndex: typeof candidate.zIndex === 'number' ? candidate.zIndex : Date.now(),
            })

            return accumulator
        }, [])
    } catch {
        return []
    }
}


export function saveReferences(images: ReferenceImage[]): void {
    if (typeof window === 'undefined') {
        return
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(images))
}

export function updateRefermces(image: ReferenceImage): void {
    const references = loadReferences()
    const index = references.findIndex((ref) => ref.id === image.id)
    if (index === -1) return
    references[index] = image
    saveReferences(references)
}

export function deleteReference(id: string): void {
    const references = loadReferences()
    const index = references.findIndex((ref) => ref.id === id)
    if (index === -1) return
    references.splice(index, 1)
    saveReferences(references)
}