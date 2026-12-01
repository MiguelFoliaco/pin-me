import type { ReferenceImage } from './types'

const STORAGE_KEY = 'pinme:references'
const IMAGE_DATABASE = 'pinme:images'
const IMAGE_STORE = 'assets'
let memoryReferences: ReferenceImage[] = []

interface ImageAssetRecord {
    id: string
    blob: Blob
}

function openImageDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        if (typeof indexedDB === 'undefined') {
            reject(new Error('IndexedDB no está disponible en este navegador.'))
            return
        }

        const request = indexedDB.open(IMAGE_DATABASE, 1)
        request.onupgradeneeded = () => {
            request.result.createObjectStore(IMAGE_STORE, { keyPath: 'id' })
        }
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error ?? new Error('No se pudo abrir la base de imágenes.'))
    })
}

export async function saveImageAsset(id: string, blob: Blob): Promise<void> {
    const database = await openImageDatabase()
    try {
        await new Promise<void>((resolve, reject) => {
            const transaction = database.transaction(IMAGE_STORE, 'readwrite')
            transaction.objectStore(IMAGE_STORE).put({ id, blob } satisfies ImageAssetRecord)
            transaction.oncomplete = () => resolve()
            transaction.onerror = () => reject(transaction.error ?? new Error('No se pudo guardar la imagen.'))
            transaction.onabort = () => reject(transaction.error ?? new Error('Se canceló el guardado de la imagen.'))
        })
    } finally {
        database.close()
    }
}

export async function loadImageAsset(id: string): Promise<Blob | undefined> {
    const database = await openImageDatabase()
    try {
        return await new Promise<Blob | undefined>((resolve, reject) => {
            const transaction = database.transaction(IMAGE_STORE, 'readonly')
            const request = transaction.objectStore(IMAGE_STORE).get(id)
            request.onsuccess = () => resolve((request.result as ImageAssetRecord | undefined)?.blob)
            request.onerror = () => reject(request.error ?? new Error('No se pudo leer la imagen.'))
        })
    } finally {
        database.close()
    }
}

async function deleteImageAsset(id: string): Promise<void> {
    const database = await openImageDatabase()
    try {
        await new Promise<void>((resolve, reject) => {
            const transaction = database.transaction(IMAGE_STORE, 'readwrite')
            transaction.objectStore(IMAGE_STORE).delete(id)
            transaction.oncomplete = () => resolve()
            transaction.onerror = () => reject(transaction.error ?? new Error('No se pudo eliminar la imagen.'))
            transaction.onabort = () => reject(transaction.error ?? new Error('Se canceló la eliminación de la imagen.'))
        })
    } finally {
        database.close()
    }
}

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
            imageAssetId: typeof candidate.imageAssetId === 'string' ? candidate.imageAssetId : undefined,
            createdAt: candidate.createdAt,
            note: candidate.note,
            width: typeof candidate.width === 'number' ? candidate.width : 300,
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

export async function migrateLegacyImageSources(images: ReferenceImage[]): Promise<ReferenceImage[]> {
    const migrated: ReferenceImage[] = []

    for (const image of images) {
        if (!image.src.startsWith('data:image/')) {
            migrated.push(image)
            continue
        }

        const response = await fetch(image.src)
        if (!response.ok) {
            throw new Error(`No se pudo migrar la imagen "${image.name}".`)
        }

        await saveImageAsset(image.id, await response.blob())
        migrated.push({ ...image, src: '', imageAssetId: image.id })
    }

    return migrated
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

export async function deleteReference(id: string): Promise<void> {
    const references = loadReferences()
    const index = references.findIndex((ref) => ref.id === id)
    if (index === -1) return
    const imageAssetId = references[index].imageAssetId
    references.splice(index, 1)
    if (!saveReferences(references)) {
        throw new Error('No se pudo guardar la eliminación de la referencia.')
    }
    if (imageAssetId) {
        await deleteImageAsset(imageAssetId)
    }
}