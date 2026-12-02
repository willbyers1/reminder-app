import { DropCategory, DropMetadata, ExpirationPreset } from '../types';

// Map of common Turkish Bank Codes (first 5 digits after TRxx)
const TR_BANK_CODES: Record<string, string> = {
  '00010': 'Ziraat Bankası',
  '00012': 'Halkbank',
  '00015': 'Vakıfbank',
  '00032': 'Türk Ekonomi Bankası (TEB)',
  '00046': 'Akbank',
  '00062': 'Garanti BBVA',
  '00064': 'Türkiye İş Bankası',
  '00067': 'Yapı ve Kredi Bankası',
  '00099': 'ING Bank',
  '00103': 'Fibabanka',
  '00111': 'QNB Finansbank',
  '00123': 'HSBC',
  '00124': 'Alternatif Bank',
  '00134': 'DenizBank',
  '00135': 'Anadolubank',
  '00146': 'Odea Bank',
  '00203': 'Albaraka Türk',
  '00205': 'Kuveyt Türk',
  '00206': 'Türkiye Finans',
  '00208': 'Vakıf Katılım',
  '00209': 'Ziraat Katılım',
  '00210': 'Emlak Katılım',
  '00801': 'Papara',
};

/**
 * Checks if a trimmed string is an IBAN (Turkish or international)
 */
export function detectIban(text: string): { isIban: boolean; rawIban?: string; formatted?: string; bankName?: string } {
  const cleaned = text.trim().replace(/[\s\.-]/g, '').toUpperCase();

  // Turkish IBAN: TR followed by 2 check digits and 22 digits/chars (total 26 chars)
  const isTrIban = /^TR\d{2}[0-9A-Z]{22}$/.test(cleaned);

  // General International IBAN: 2 letters + 2 digits + 11 to 30 alphanumeric characters
  const isGeneralIban = /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(cleaned);

  if (isTrIban || isGeneralIban) {
    // Format into groups of 4 characters
    const formatted = cleaned.match(/.{1,4}/g)?.join(' ') || cleaned;

    let bankName: string | undefined;
    if (isTrIban) {
      const bankCode = cleaned.substring(4, 9);
      bankName = TR_BANK_CODES[bankCode] || 'Turkish Bank';
    }

    return {
      isIban: true,
      rawIban: cleaned,
      formatted,
      bankName,
    };
  }

  return { isIban: false };
}

/**
 * Checks if a trimmed string is a valid URL
 */
export function detectUrl(text: string): { isUrl: boolean; normalizedUrl?: string; domain?: string } {
  const trimmed = text.trim();

  // If contains spaces or line breaks, unlikely to be a pure URL
  if (/\s/.test(trimmed)) {
    return { isUrl: false };
  }

  let candidate = trimmed;
  if (/^www\./i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  try {
    const url = new URL(candidate);
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      const hostname = url.hostname.replace(/^www\./, '');
      return {
        isUrl: true,
        normalizedUrl: url.toString(),
        domain: hostname,
      };
    }
