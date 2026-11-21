/**
 * Payment-first WhatsApp handoff helpers for deals + brokerage.
 * Deep-link only — does not send via Baileys / Business API.
 */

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
  currency?: string;
  traderName: string;
}): string {
  const cur = input.currency === "SYP" ? "SYP" : "USD";
  if (input.locale === "ar") {
    return [
      "RARE OUD — دفع طلب وساطة",
      `المرجع: ${input.reference}`,
      `الوصف: ${input.description}`,
      `رقم الموديل: ${input.modelNumber || "—"}`,
      `السعر: ${input.statedPriceUsd} ${cur}`,
      `التاجر: ${input.traderName}`,
      "",
      "أريد مناقشة آلية الدفع الآمن لهذا الطلب قبل المعاينة.",
    ].join("\n");
  }
  return [
    "RARE OUD — Brokerage payment",
    `Reference: ${input.reference}`,
    `Description: ${input.description}`,
    `Model number: ${input.modelNumber || "—"}`,
    `Price: ${input.statedPriceUsd} ${cur}`,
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
