/**
 * Payment-first WhatsApp handoff helpers for deals + brokerage.
 * Deep-link only — does not send via Baileys / Business API.
 */

import { BROKERAGE_COMMISSION_PERCENT } from "@/lib/invoices/content";
import { resolveBusinessE164 } from "@/lib/whatsapp/business-number";
import {
  buildWhatsAppDeepLink,
  getWhatsAppBusinessE164,
} from "@/lib/whatsapp/handoff-adapter";

export type PaymentHandoffResult = {
  businessE164: string;
  messageText: string;
  deepLink: string;
};

export function buildDealPaymentHandoffMessage(input: {
  locale: "ar" | "en";
  reference: string;
  title: string;
  modelNumber: string;
  price: string;
  currency: string;
  traderName: string;
}): string {
  if (input.locale === "ar") {
    return [
      "RARE OUD — دفع صفقة تاجر",
      `المرجع: ${input.reference}`,
      `العنوان: ${input.title}`,
      `رقم الموديل: ${input.modelNumber || "—"}`,
      `السعر المتفق: ${input.price} ${input.currency}`,
      `التاجر: ${input.traderName}`,
      "",
      "أريد مناقشة آلية الدفع لهذه الصفقة مع الإدارة قبل إتمام التحويل.",
    ].join("\n");
  }
  return [
    "RARE OUD — Trader deal payment",
    `Reference: ${input.reference}`,
    `Title: ${input.title}`,
    `Model number: ${input.modelNumber || "—"}`,
    `Agreed price: ${input.price} ${input.currency}`,
    `Trader: ${input.traderName}`,
    "",
    "I want to discuss the payment method for this deal with admin before completing the transfer.",
  ].join("\n");
}

export function buildBrokeragePaymentHandoffMessage(input: {
  locale: "ar" | "en";
  reference: string;
  description: string;
  modelNumber: string;
  statedPriceUsd: number;
  quantity?: number;
  currency?: string;
  traderName: string;
}): string {
  const cur = input.currency === "SYP" ? "SYP" : "USD";
  const goods = input.statedPriceUsd * Math.max(1, input.quantity ?? 1);
  const total = Math.round(goods * (100 + BROKERAGE_COMMISSION_PERCENT)) / 100;
  if (input.locale === "ar") {
    return [
      "RARE OUD — دفع طلب فحص جودة",
      `المرجع: ${input.reference}`,
      `الوصف: ${input.description}`,
      `رقم الموديل: ${input.modelNumber || "—"}`,
      `قيمة البضاعة: ${goods} ${cur}`,
      `الإجمالي مع عمولة فحص الجودة ${BROKERAGE_COMMISSION_PERCENT}%: ${total} ${cur}`,
      `التاجر: ${input.traderName}`,
      "",
      "أريد مناقشة آلية الدفع الآمن لهذا الطلب قبل المعاينة.",
    ].join("\n");
  }
  return [
    "RARE OUD — Quality inspection payment",
    `Reference: ${input.reference}`,
    `Description: ${input.description}`,
    `Model number: ${input.modelNumber || "—"}`,
    `Goods: ${goods} ${cur}`,
    `Total with ${BROKERAGE_COMMISSION_PERCENT}% commission: ${total} ${cur}`,
    `Trader: ${input.traderName}`,
    "",
    "I want to discuss the secure payment method for this request before inspection.",
  ].join("\n");
}

export async function preparePaymentHandoff(messageText: string): Promise<PaymentHandoffResult> {
  const businessE164 = await resolveBusinessE164();
  const deepLink = buildWhatsAppDeepLink(businessE164, messageText);
  return { businessE164, messageText, deepLink };
}
