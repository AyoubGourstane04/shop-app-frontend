import { ApiError, apiClient, getStoredToken } from './client'

export interface UploadedProductImage {
  key: string
  imageUrl: string
}

const formats = new Set(['image/jpeg', 'image/png', 'image/webp'])
const maxBytes = 5_242_880

export function validateProductImage(file: File): string | undefined {
  if (!formats.has(file.type)) return 'Choose a JPEG, PNG or WebP image.'
  if (!file.size) return 'Choose a nonempty image.'
  if (file.size > maxBytes) return 'Choose an image no larger than 5 MiB.'
}

const uploadErrors: Record<number, string> = {
  400: 'The image is invalid or exceeds the allowed dimensions.',
  401: 'Sign in again to upload product images.',
  403: 'Administrator access is required to upload product images.',
  413: 'The image exceeds the upload size limit.',
  415: 'The server did not accept the image upload format.',
  502: 'Image storage is temporarily unavailable. Try again.',
}

export function imageUploadError(error: unknown) {
  if (error instanceof ApiError) {
    const detail = (error.details as { detail?: unknown } | null)?.detail
    return typeof detail === 'string' && detail.trim() ? detail : uploadErrors[error.status] ?? error.message
  }
  return error instanceof Error ? error.message : 'The image could not be uploaded.'
}

export async function uploadProductImage(file: File, signal?: AbortSignal): Promise<UploadedProductImage> {
  const token = getStoredToken()
  if (!token) throw new ApiError(401, uploadErrors[401])
  const invalid = validateProductImage(file)
  if (invalid) throw new Error(invalid)
  const form = new FormData()
  form.append('file', file)
  const result = await apiClient.post<UploadedProductImage>('/api/v1/admin/images', form, { authorization: token, signal })
  if (typeof result?.key !== 'string' || !result.key || typeof result.imageUrl !== 'string' || !isImageUrl(result.imageUrl)) {
    throw new Error('The server did not return a valid product image.')
  }
  return result
}

export function isImageUrl(value: string) {
  try { return ['http:', 'https:'].includes(new URL(value).protocol) } catch { return false }
}
