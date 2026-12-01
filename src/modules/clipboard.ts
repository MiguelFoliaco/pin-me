import type { ReferenceImage } from './types'
import { saveImageAsset } from './storage'

export async function createReferenceFromFile(file: File, index: number): Promise<ReferenceImage> {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  await saveImageAsset(id, file)
  const baseName = file.name.replace(/\.[^.]+$/, '') || `Referencia ${index + 1}`

  return {
    id,
    name: baseName,
    src: '',
    imageAssetId: id,
    createdAt: new Date().toISOString(),
    note: 'Pegada desde el portapapeles',
    width: 300,
    rotation: 0,
    mirror: false,
    grayscale: false,
    // default placement: slightly offset per index so items don't stack exactly
    x: 140 + (index % 10) * 30,
    y: 140 + Math.floor(index / 10) * 30,
    zIndex: Date.now(),
  }
}

export function getImageFiles(files: FileList | File[]): File[] {
  return Array.from(files).filter((file) => file.type.startsWith('image/'))
}
