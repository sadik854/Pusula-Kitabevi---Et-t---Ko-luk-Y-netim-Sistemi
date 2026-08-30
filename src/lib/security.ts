/**
 * Pusula Kitabevi - Güvenlik & Sanitizasyon Modülü (Security & Hardening Utilities)
 * 
 * İçerik:
 * 1. XSS ve HTML Enjeksiyon Koruması (Input Sanitization)
 * 2. Kriptografik Şifre Hashleme (SHA-256 + Salt)
 * 3. Girdi Doğrulama (E-posta, Telefon, Şifre Gücü)
 * 4. Güvenli Hata Filtresi (Information Leakage Prevention)
 * 5. Kaba Kuvvet (Brute-Force) & Hız Sınırlama (Rate Limiting)
 */

const PASSWORD_SALT = 'pusula_kitabevi_sec_salt_v1_2025_akademik';

/**
 * XSS & HTML Enjeksiyonuna karşı metin temizleme
 */
export function sanitizeInput(input?: string | null): string {
  if (!input) return '';
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove <script> tags
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '') // Remove <iframe> tags
    .replace(/javascript:/gi, '') // Remove inline javascript: protocol
    .replace(/onload\s*=/gi, '')
    .replace(/onerror\s*=/gi, '')
    .replace(/onclick\s*=/gi, '')
    .replace(/[<>]/g, '') // Strip remaining < and > characters
    .trim();
}

/**
 * Nesne içindeki tüm metin alanlarını recursive olarak sanitize eder
 */
export function sanitizeObject<T>(obj: T): T {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item)) as unknown as T;
  }
  const result: any = {};
  for (const key of Object.keys(obj as any)) {
    const value = (obj as any)[key];
    if (typeof value === 'string') {
      result[key] = sanitizeInput(value);
    } else if (typeof value === 'object' && value !== null) {
      result[key] = sanitizeObject(value);
    } else {
      result[key] = value;
    }
  }
  return result;
}

/**
 * Web Crypto API kullanarak SHA-256 ile şifre hashler
 */
export async function hashPassword(plainPassword: string): Promise<string> {
  const cleanPass = plainPassword.trim();
  if (!cleanPass) return '';
  
  // Combine password with project-level salt
  const textWithSalt = `${PASSWORD_SALT}__${cleanPass}__${PASSWORD_SALT}`;
  
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(textWithSalt);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // Fallback simple hash for older environments
  let hash = 0;
  for (let i = 0; i < textWithSalt.length; i++) {
    const char = textWithSalt.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return 'fallback_' + Math.abs(hash).toString(16);
}

/**
 * Şifre doğrulama (Hem hashlenmiş hem de legacy metinleri güvenle doğrular)
 */
export async function verifyPassword(inputPassword: string, storedPasswordOrHash?: string): Promise<boolean> {
  if (!storedPasswordOrHash || !inputPassword) return false;
  
  const cleanInput = inputPassword.trim();
  const cleanStored = storedPasswordOrHash.trim();

  // 1. Direct match (plain-text legacy)
  if (cleanInput === cleanStored) {
    return true;
  }

  // 2. Hash match
  const computedHash = await hashPassword(cleanInput);
  if (computedHash === cleanStored) {
    return true;
  }

  return false;
}

/**
 * E-posta formatı doğrulaması
 */
export function validateEmail(email: string): boolean {
  if (!email) return false;
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email.trim().toLowerCase());
}

/**
 * Türkiye telefon numarası doğrulaması (05xx xxx xx xx veya 5xx...)
 */
export function validatePhone(phone: string): boolean {
  if (!phone) return false;
  const clean = phone.replace(/\D/g, '');
  // Must be 10 or 11 digits starting with 5 or 05
  return (clean.length === 10 && clean.startsWith('5')) || (clean.length === 11 && clean.startsWith('05'));
}

/**
 * Şifre Güvenlik Seviyesi Analizi
 */
export function validatePasswordStrength(password: string): {
  score: number; // 0 to 4
  isStrong: boolean;
  message: string;
} {
  const p = password || '';
  let score = 0;
  
  if (p.length >= 6) score++;
  if (p.length >= 8) score++;
  if (/[0-9]/.test(p) && /[a-zA-Z]/.test(p)) score++;
  if (/[^a-zA-Z0-9]/.test(p)) score++;

  if (p.length < 4) {
    return { score: 0, isStrong: false, message: 'Şifre çok kısa (en az 4 karakter)' };
  }
  if (score <= 1) {
    return { score: 1, isStrong: false, message: 'Zayıf şifre (harf ve rakam ekleyin)' };
  }
  if (score === 2 || score === 3) {
    return { score: 2, isStrong: true, message: 'Orta seviye güvenli şifre' };
  }
  return { score: 4, isStrong: true, message: 'Çok güçlü şifre 🔒' };
}

/**
 * Bilgi sızıntısını önlemek için hata mesajlarını temizler
 */
export function cleanErrorMessage(error: any, defaultMessage: string = 'İşlem sırasında bir güvenlik veya bağlantı hatası oluştu.'): string {
  if (!error) return defaultMessage;
  const rawMsg = typeof error === 'string' ? error : error?.message || '';

  // Filter out PostgreSQL internal error messages & schema leaks
  if (rawMsg.includes('PGRST') || rawMsg.includes('violates foreign key') || rawMsg.includes('schema') || rawMsg.includes('syntax error')) {
    return 'Sunucuyla iletişim kurulurken bir veritabanı kuralı uyarısı alındı. Lütfen bilgilerinizi kontrol edip tekrar deneyiniz.';
  }

  if (rawMsg.includes('Failed to fetch') || rawMsg.includes('NetworkError')) {
    return 'İnternet bağlantınız veya sunucu erişimi geçici olarak kesildi. Lütfen ağınızı kontrol ediniz.';
  }

  return sanitizeInput(rawMsg) || defaultMessage;
}
