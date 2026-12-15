import { STORE_CONFIG, formatCurrency } from '../config/store';
import type { Language } from '../types/database';

export interface TelegramOrderPayload {
  productName: string;
  productId: string;
  duration?: string;
  unitPrice: number;
  quantity: number;
  language: Language;
  telegramHandle?: string;
  currency?: string;
  orderNumber?: string;
  serverTotalAmount?: number;
}

export function buildTelegramOrderMessage(payload: TelegramOrderPayload): string {
  const {
    productName,
    productId,
    duration,
    unitPrice,
    quantity,
    language,
    currency = STORE_CONFIG.defaultCurrency,
    orderNumber,
    serverTotalAmount,
  } = payload;

  const safeQty = Math.max(1, Math.min(99, Math.floor(quantity)));
  const total =
    typeof serverTotalAmount === 'number' && Number.isFinite(serverTotalAmount)
      ? serverTotalAmount
      : unitPrice * safeQty;
  const formattedUnitPrice = formatCurrency(unitPrice, currency);
  const formattedTotal = formatCurrency(total, currency);

  if (language === 'ar') {
    if (orderNumber) {
      return [
        'مرحباً فريق BuraqFlow، لقد قمت بإنشاء طلب جديد عبر الموقع:',
        '',
        `رقم الطلب: ${orderNumber}`,
        `المنتج: ${productName}`,
        `الكمية: ${safeQty}`,
        `الإجمالي: ${formattedTotal}`,
        '',
        'يرجى تأكيد التوفر وتزويدي بتفاصيل الدفع والتسليم اليدوي.',
      ].join('\n');
    }

    return [
      'مرحباً فريق BuraqFlow، أود طلب المنتج التالي:',
      '',
      `المنتج: ${productName}`,
      `معرّف المنتج: ${productId}`,
      ...(duration ? [`مدة الاشتراك: ${duration}`] : []),
      `السعر المعروض: ${formattedUnitPrice}`,
      `الكمية: ${safeQty}`,
      ...(safeQty > 1 ? [`الإجمالي التقديري: ${formattedTotal}`] : []),
      '',
      'يرجى تأكيد التوفر وتفاصيل إتمام الطلب.',
    ].join('\n');
  }

  if (orderNumber) {
    return [
      'Hello BuraqFlow team, I just submitted an order on the website:',
      '',
      `Order Number: ${orderNumber}`,
      `Product: ${productName}`,
      `Quantity: ${safeQty}`,
      `Total: ${formattedTotal}`,
      '',
      'Please confirm availability and share manual payment and delivery instructions.',
    ].join('\n');
  }

  return [
    'Hello BuraqFlow team, I would like to place an order:',
    '',
    `Product: ${productName}`,
    `Product ID: ${productId}`,
    ...(duration ? [`Subscription Duration: ${duration}`] : []),
    `Displayed Price: ${formattedUnitPrice}`,
    `Quantity: ${safeQty}`,
    ...(safeQty > 1 ? [`Estimated Total: ${formattedTotal}`] : []),
    '',
    'Please confirm availability and next steps to complete my order.',
  ].join('\n');
}

export function buildTelegramOrderUrl(payload: TelegramOrderPayload): string {
  const cleanHandle =
    (payload.telegramHandle || STORE_CONFIG.telegramHandle)
      .replace(/^@+/, '')
      .replace(/[^a-zA-Z0-9_]/g, '') || STORE_CONFIG.telegramHandle;

  const message = buildTelegramOrderMessage(payload);
  const encoded = encodeURIComponent(message);
  return `https://t.me/${cleanHandle}?text=${encoded}`;
}
