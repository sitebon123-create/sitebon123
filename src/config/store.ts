import heroImage from '../assets/images/hero_buraqflow_showcase_1797194020871.jpg';
import aiToolsImage from '../assets/images/product_ai_neural_suite_1797194018553.jpg';
import designImage from '../assets/images/product_design_studio_pack_1797194022974.jpg';
import videoEditingImage from '../assets/images/product_video_cinema_pro_1797194019735.jpg';
import productivityImage from '../assets/images/product_productivity_cloud_1797194021580.jpg';
import otherDigitalImage from '../assets/images/product_digital_vault_key_1797194026240.jpg';

const rawHandle = (import.meta.env.VITE_TELEGRAM_HANDLE as string | undefined)?.trim();
const sanitizedHandle = rawHandle ? rawHandle.replace(/^@+/, '').replace(/[^a-zA-Z0-9_]/g, '') : '';

export const STORE_CONFIG = {
  brandName: 'BuraqFlow',
  telegramHandle: sanitizedHandle || 'BURAQFLOW',
  get telegramUrl(): string {
    return `https://t.me/${this.telegramHandle}`;
  },
  defaultCurrency: 'USD',
  heroImage,
  categoryImages: {
    'ai-tools': aiToolsImage,
    design: designImage,
    'design-graphics': designImage,
    'video-editing': videoEditingImage,
    productivity: productivityImage,
    'other-digital-products': otherDigitalImage,
  } as Record<string, string>,
} as const;

export function formatCurrency(
  amount: number,
  currency: string = STORE_CONFIG.defaultCurrency
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const code = currency.trim().toUpperCase() || STORE_CONFIG.defaultCurrency;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safeAmount);
  } catch {
    return `${safeAmount.toFixed(2)} ${code}`;
  }
}

export function sanitizeExternalUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return STORE_CONFIG.telegramUrl;
  } catch {
    return STORE_CONFIG.telegramUrl;
  }
}
