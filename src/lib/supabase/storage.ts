import { createClient } from './server'

/**
 * Upload a file to Supabase Storage.
 *
 * @param bucket  - The storage bucket name.
 * @param path    - The destination path within the bucket.
 * @param file    - The file to upload (File, Blob, or ArrayBuffer).
 * @param options - Optional upload options (contentType, upsert, etc.).
 */
export async function uploadFile(
  bucket: string,
  path: string,
  file: File | Blob | ArrayBuffer,
  options?: {
    contentType?: string
    upsert?: boolean
    cacheControl?: string
  }
) {
  const supabase = await createClient()

  const { data, error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: options?.contentType,
    upsert: options?.upsert ?? false,
    cacheControl: options?.cacheControl ?? '3600',
  })

  if (error) {
    throw new Error(`Storage upload failed: ${error.message}`)
  }

  return data
}

/**
 * Get a time-limited signed download URL for a file in Supabase Storage.
 *
 * @param bucket     - The storage bucket name.
 * @param path       - The file path within the bucket.
 * @param expiresIn  - Seconds until the signed URL expires (default 3600 = 1 hour).
 */
export async function downloadFile(
  bucket: string,
  path: string,
  expiresIn = 3600
) {
  const supabase = await createClient()

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, expiresIn)

  if (error) {
    throw new Error(`Storage download URL failed: ${error.message}`)
  }

  return data.signedUrl
}

/**
 * Delete a file from Supabase Storage.
 *
 * @param bucket - The storage bucket name.
 * @param path   - The file path (or array of paths) to delete.
 */
export async function deleteFile(bucket: string, path: string | string[]) {
  const supabase = await createClient()

  const paths = Array.isArray(path) ? path : [path]
  const { data, error } = await supabase.storage.from(bucket).remove(paths)

  if (error) {
    throw new Error(`Storage delete failed: ${error.message}`)
  }

  return data
}

/**
 * Get the public URL for a file in a public bucket.
 *
 * Note: The bucket must have public access enabled in Supabase for this to work.
 *
 * @param bucket - The storage bucket name.
 * @param path   - The file path within the bucket.
 */
export async function getPublicUrl(bucket: string, path: string) {
  const supabase = await createClient()

  const { data } = supabase.storage.from(bucket).getPublicUrl(path)

  return data.publicUrl
}
