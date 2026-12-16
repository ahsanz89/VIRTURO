import type { DeepPartial } from "../types";
import type { Messages } from "./en";
/** Urdu — preview translation of navigation and key labels. Untranslated strings fall back to English. */
const ur: DeepPartial<Messages> = {
  nav: { explore: "دریافت کریں", studio: "اے آئی اسٹوڈیو", create: "تصور بنائیں", community: "کمیونٹی", garage: "میرا گیراج", signIn: "سائن ان", signUp: "شروع کریں", signOut: "سائن آؤٹ", settings: "ترتیبات", admin: "ایڈمن", menu: "مینو", credits: "کریڈٹس" },
  hero: {
    eyebrow: "گاڑیوں کے تصور کی اے آئی دنیا",
    title: "اصل سے آگے سوچیں۔",
    body: "دنیا بھر کی گاڑیاں دریافت کریں۔ موجودہ ڈیزائن بدلیں یا اے آئی سے بالکل نئی گاڑی کا تصور بنائیں۔",
    transform: "گاڑی بدلیں",
    imagine: "تخیل سے بنائیں",
  },
  common: { sampleData: "نمونہ ڈیٹا", aiConcept: "اے آئی تصور", viewAll: "سب دیکھیں", save: "محفوظ کریں", cancel: "منسوخ", search: "تلاش", language: "زبان" },
  footer: { tagline: "دریافت کریں۔ اپنی مرضی سے بنائیں۔ تجربہ کریں۔" },
};
export default ur;
