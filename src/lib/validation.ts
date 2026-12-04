import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_SIZE_BYTES } from '@/src/constants/branding';

export type VerifiedImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 160 || /[\r\n]/.test(trimmed)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function isValidHttpsUrl(url: string): boolean {
  if (!url.trim()) return true;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isValidHttpOrHttpsUrl(url: string): boolean {
  if (!url.trim()) return true;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return 'Kata sandi minimal 8 karakter.';
  }
  if (password.length > 128) {
    return 'Kata sandi maksimal 128 karakter.';
  }
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Kata sandi harus mengandung kombinasi huruf dan angka.';
  }
  return null;
}

/**
 * Membersihkan kata kunci pencarian dari metakarakter PostgREST (.or/.ilike)
 * serta wildcard LIKE agar filter tidak dapat dimanipulasi.
 */
export function sanitizeSearchTerm(raw: string): string {
  return raw
    .replace(/[,()*\\%;_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100);
}

/**
 * Memeriksa magic bytes header berkas gambar untuk mencegah spoofing ekstensi/MIME.
 */
export function detectImageMimeFromBytes(bytes: Uint8Array): VerifiedImageMime | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46 && // F
    bytes[8] === 0x57 && // W
    bytes[9] === 0x45 && // E
    bytes[10] === 0x42 && // B
    bytes[11] === 0x50 // P
  ) {
    return 'image/webp';
  }

  return null;
}

export function validateImageFile(file: File): string | null {
  const allowed = ALLOWED_IMAGE_MIME_TYPES as readonly string[];
  if (!allowed.includes(file.type)) {
    return 'Format berkas tidak didukung. Gunakan gambar JPG, PNG, atau WebP.';
  }
  if (file.size <= 0) {
    return 'Berkas gambar kosong atau rusak.';
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'Ukuran gambar melebihi batas maksimal 3 MB.';
  }
  return null;
}

export async function validateImageFileSignature(file: File): Promise<string | null> {
  const basicError = validateImageFile(file);
  if (basicError) return basicError;

  try {
    const buffer = await file.slice(0, 12).arrayBuffer();
    const detected = detectImageMimeFromBytes(new Uint8Array(buffer));
    if (!detected || detected !== file.type) {
      return 'Isi berkas tidak sesuai dengan format gambar JPG, PNG, atau WebP yang valid.';
    }
    return null;
  } catch {
    return 'Gagal membaca metadata berkas gambar.';
  }
}
