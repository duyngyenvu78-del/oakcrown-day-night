import type { Locale } from './types';

export const COUNTRY_LOCALE: Record<string, Locale> = {
  VN: 'vi', JP: 'ja', KR: 'ko', CN: 'zh-CN', TW: 'zh-TW', HK: 'zh-TW', MO: 'zh-TW', TH: 'th', ID: 'id',
  FR: 'fr', MC: 'fr', DE: 'de', AT: 'de', ES: 'es', MX: 'es', AR: 'es', CO: 'es', CL: 'es', PE: 'es', PT: 'pt', BR: 'pt',
};

/** Nước đa ngữ: đối chiếu ngôn ngữ trình duyệt trong danh sách cho phép, nếu không thì dùng mặc định. */
export const MULTILINGUAL: Record<string, { options: Locale[]; fallback: Locale }> = {
  CH: { options: ['de', 'fr', 'en'], fallback: 'de' },
  BE: { options: ['fr', 'de', 'en'], fallback: 'fr' },
  SG: { options: ['en', 'zh-CN', 'id'], fallback: 'en' },
};

export const TIMEZONE_COUNTRY: Record<string, string> = {
  'Asia/Ho_Chi_Minh': 'VN', 'Asia/Saigon': 'VN', 'Asia/Tokyo': 'JP', 'Asia/Seoul': 'KR',
  'Asia/Shanghai': 'CN', 'Asia/Chongqing': 'CN', 'Asia/Urumqi': 'CN', 'Asia/Harbin': 'CN',
  'Asia/Taipei': 'TW', 'Asia/Hong_Kong': 'HK', 'Asia/Macau': 'MO', 'Asia/Bangkok': 'TH',
  'Asia/Jakarta': 'ID', 'Asia/Pontianak': 'ID', 'Asia/Makassar': 'ID', 'Asia/Jayapura': 'ID', 'Asia/Singapore': 'SG',
  'Europe/Paris': 'FR', 'Europe/Monaco': 'MC', 'Europe/Berlin': 'DE', 'Europe/Busingen': 'DE', 'Europe/Vienna': 'AT',
  'Europe/Zurich': 'CH', 'Europe/Brussels': 'BE', 'Europe/Madrid': 'ES', 'Atlantic/Canary': 'ES', 'Africa/Ceuta': 'ES',
  'America/Mexico_City': 'MX', 'America/Cancun': 'MX', 'America/Monterrey': 'MX', 'America/Tijuana': 'MX',
  'America/Argentina/Buenos_Aires': 'AR', 'America/Buenos_Aires': 'AR', 'America/Argentina/Cordoba': 'AR',
  'America/Bogota': 'CO', 'America/Santiago': 'CL', 'America/Lima': 'PE',
  'Europe/Lisbon': 'PT', 'Atlantic/Madeira': 'PT', 'Atlantic/Azores': 'PT',
  'America/Sao_Paulo': 'BR', 'America/Fortaleza': 'BR', 'America/Manaus': 'BR', 'America/Recife': 'BR', 'America/Bahia': 'BR', 'America/Belem': 'BR',
};
