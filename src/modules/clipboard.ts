import type { ReferenceImage } from './types'

export async function fileToDataUrl(file: File): Promise<string> {
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
        return
      }

      reject(new Error('No se pudo convertir la imagen'))
    }

    reader.onerror = () => reject(new Error('No se pudo leer la imagen'))
    reader.readAsDataURL(file)
  })
}

export async function createReferenceFromFile(file: File, index: number): Promise<ReferenceImage> {
  const src = await fileToDataUrl(file)
  const baseName = file.name.replace(/\.[^.]+$/, '') || `Referencia ${index + 1}`

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: baseName,
    src,
    createdAt: new Date().toISOString(),
    note: 'Pegada desde el portapapeles',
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
