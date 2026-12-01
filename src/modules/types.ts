export interface ReferenceImage {
  id: string
  name: string
  src: string
  imageAssetId?: string
  createdAt: string
  note: string
  width: number
  rotation: number
  mirror: boolean
  grayscale: boolean
  x: number
  y: number
  zIndex: number
}
