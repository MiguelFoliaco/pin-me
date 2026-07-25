import type { ReferenceImage } from './types'

const STORAGE_KEY = 'pinme:references'
let memoryReferences: ReferenceImage[] = []

function buildReferences(parsed: unknown): ReferenceImage[] {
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
}

function isStorageQuotaError(error: unknown): boolean {
    if (!error || typeof error !== 'object') {
        return false
    }

    const candidate = error as { name?: string; message?: string }
    return (
        candidate.name === 'QuotaExceededError' ||
        candidate.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
        candidate.name === 'QuotaExceeded' ||
        (typeof candidate.message === 'string' && /quota|exceeded|storage/i.test(candidate.message))
    )
}

export function loadReferences(): ReferenceImage[] {
    if (typeof window === 'undefined') {
        return memoryReferences
    }

    try {
        const raw = window.localStorage.getItem(STORAGE_KEY)
        if (!raw) {
            return memoryReferences
        }

        const parsed = JSON.parse(raw) as unknown
        const references = buildReferences(parsed)
        memoryReferences = references
        return references
    } catch (error) {
        if (isStorageQuotaError(error)) {
            console.warn('No se pudo leer localStorage, usando memoria para esta sesión.', error)
        }

        return memoryReferences
    }
}

export function saveReferences(images: ReferenceImage[]): boolean {
    if (typeof window === 'undefined') {
        memoryReferences = images
        return false
    }

    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(images))
        memoryReferences = images
        return true
    } catch (error) {
        memoryReferences = images

        if (isStorageQuotaError(error)) {
            console.warn('Se excedió la cuota de localStorage; se conservarán las imágenes solo en memoria.', error)
        } else {
            console.warn('No se pudo guardar en localStorage.', error)
        }

        return false
    }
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