import type { DeepPartial } from "../types";
import type { Messages } from "./en";
/** Arabic — preview translation of navigation and key labels. Untranslated strings fall back to English. */
const ar: DeepPartial<Messages> = {
  nav: { explore: "استكشف", studio: "استوديو الذكاء الاصطناعي", create: "ابتكر تصميمًا", community: "المجتمع", garage: "مرآبي", signIn: "تسجيل الدخول", signUp: "ابدأ الآن", signOut: "تسجيل الخروج", settings: "الإعدادات", admin: "الإدارة", menu: "القائمة", credits: "رصيد" },
  hero: {
    eyebrow: "عالم خيال المركبات بالذكاء الاصطناعي",
    title: "تخيّل ما هو أبعد من الأصل.",
    body: "اكتشف المركبات من حول العالم. حوّل التصاميم الحالية أو ابتكر مفاهيم مركبات جديدة تمامًا بالذكاء الاصطناعي.",
    transform: "حوّل مركبة",
    imagine: "ابتكر من خيالك",
  },
  common: { sampleData: "بيانات تجريبية", aiConcept: "تصميم بالذكاء الاصطناعي", viewAll: "عرض الكل", save: "حفظ", cancel: "إلغاء", search: "بحث", language: "اللغة" },
  footer: { tagline: "استكشف. خصّص. جرّب." },
};
export default ar;
