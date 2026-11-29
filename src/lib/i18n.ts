import type { Lang, YesNo } from "./types.ts";

export type Line = { native: string; roman?: string; en: string };
export type Vars = { parent: string; child: string; code: string; contacts: string; med: string };
type Entry = (v: Vars) => { te: [string, string]; hi: [string, string]; en: string };

/** Everything the helper says. Telugu and Hindi carry a romanised caption under the native script. */
const script = {
  greeting: (v) => ({
    te: [`నమస్కారం ${v.parent}! నేను ${v.child} సహాయకురాలిని, ${v.child} ని కాదు. మన కుటుంబ మాట: ${v.code}.`,
      `Namaskaram ${v.parent}! Nenu ${v.child} sahayakuralini, ${v.child} ni kaadu. Mana kutumba maata: ${v.code}.`],
    hi: [`नमस्ते ${v.parent}! मैं ${v.child} की सहायक हूँ, ${v.child} नहीं। हमारा परिवार शब्द: ${v.code}।`,
      `Namaste ${v.parent}! Main ${v.child} ki sahayak hoon, ${v.child} nahin. Hamara parivaar shabd: ${v.code}.`],
    en: `Hello ${v.parent}! This is ${v.child}'s helper, not ${v.child}. Our family word is ${v.code}.`,
  }),
  introNote: (v) => ({
    te: [`${v.child} మీకోసం ఒక మాట చెప్పారు, వినండి.`, `${v.child} meekosam oka maata cheppaaru, vinandi.`],
    hi: [`${v.child} ने आपके लिए एक संदेश भेजा है, सुनिए।`, `${v.child} ne aapke liye ek sandesh bheja hai, suniye.`],
    en: `${v.child} left a message for you. Please listen.`,
  }),
  queuedNote: (v) => ({
    te: [`${v.child} నుంచి ఒక వాయిస్ సందేశం ఉంది.`, `${v.child} nunchi oka voice sandesham undi.`],
    hi: [`${v.child} का एक आवाज़ संदेश है।`, `${v.child} ka ek aawaaz sandesh hai.`],
    en: `There is a voice message from ${v.child}.`,
  }),
  consent: (v) => ({
    te: [`నేను ప్రతి సాయంత్రం మీ ఆరోగ్యం గురించి అడిగి, ${v.child} కి చిన్న సందేశం పంపుతాను. మీ గొంతు రికార్డింగ్ ఎవరికీ పంపను. నేను ఎప్పుడూ డబ్బు, OTP లేదా బ్యాంక్ వివరాలు అడగను. సరేనా?`,
      `Nenu prati saayantram mee aarogyam gurinchi adigi, ${v.child} ki chinna sandesham pamputaanu. Mee gontu recording evariki pampanu. Nenu eppudu dabbu, OTP leda bank vivaralu adaganu. Sarena?`],
    hi: [`मैं हर शाम आपकी सेहत पूछकर ${v.child} को छोटा संदेश भेजूँगी। आपकी आवाज़ की रिकॉर्डिंग किसी को नहीं भेजूँगी। मैं कभी पैसे, OTP या बैंक जानकारी नहीं माँगूँगी। ठीक है?`,
      `Main har shaam aapki sehat poochhkar ${v.child} ko chhota sandesh bhejoongi. Aapki aawaaz ki recording kisi ko nahin bhejoongi. Main kabhi paise, OTP ya bank jaankari nahin maangoongi. Theek hai?`],
    en: `Every evening I'll ask how you are and send ${v.child} a short note. Your voice recording is never shared. I will never ask for money, OTPs or bank details. Is that alright?`,
  }),
  noConsent: (v) => ({
    te: [`సరే ${v.parent}, పర్వాలేదు. ${v.child} కి ఏమీ పంపను.`, `Sare ${v.parent}, parvaaledu. ${v.child} ki emi pampanu.`],
    hi: [`ठीक है ${v.parent}, कोई बात नहीं। ${v.child} को कुछ नहीं भेजूँगी।`, `Theek hai ${v.parent}, koi baat nahin. ${v.child} ko kuch nahin bhejoongi.`],
    en: `That's alright, ${v.parent}. I won't send ${v.child} anything.`,
  }),
  med: (v) => ({
    te: [`ఈరోజు ${v.med} మాత్ర వేసుకున్నారా?`, `Eeroju ${v.med} maatra vesukunnara?`],
    hi: [`आज ${v.med} की गोली ली?`, `Aaj ${v.med} ki goli li?`],
    en: `Did you take your ${v.med} tablet today?`,
  }),
  health: () => ({
    te: ["ఏమైనా నొప్పి లేదా ఆరోగ్య సమస్య ఉందా?", "Emaina noppi leda aarogya samasya undaa?"],
    hi: ["कोई दर्द या तबीयत की परेशानी है?", "Koi dard ya tabiyat ki pareshani hai?"],
    en: "Any pain or health trouble today?",
  }),
  meals: () => ({
    te: ["ఈరోజు భోజనం చేశారా?", "Eeroju bhojanam chesaara?"],
    hi: ["आज खाना खाया?", "Aaj khaana khaaya?"],
    en: "Did you eat properly today?",
  }),
  mood: (v) => ({
    te: [`మనసు ఎలా ఉంది ${v.parent}?`, `Manasu ela undi ${v.parent}?`],
    hi: [`मन कैसा है ${v.parent}?`, `Man kaisa hai ${v.parent}?`],
    en: `How are you feeling, ${v.parent}?`,
  }),
  needs: () => ({
    te: ["ఏమైనా కావాలా? సరుకులు, మందులు, బిల్లులు?", "Emaina kaavaalaa? Sarukulu, mandulu, billulu?"],
    hi: ["कुछ चाहिए? राशन, दवाई, बिल?", "Kuch chahiye? Raashan, dawai, bill?"],
    en: "Do you need anything? Groceries, medicines, bills?",
  }),
  repeat: () => ({
    te: ["క్షమించండి, మళ్ళీ చెప్పగలరా?", "Kshaminchandi, malli cheppagalaraa?"],
    hi: ["माफ़ कीजिए, फिर से बोलेंगी?", "Maaf kijiye, phir se bolengi?"],
    en: "Sorry, could you say that again?",
  }),
  later: (v) => ({
    te: [`సరే ${v.parent}, తర్వాత మాట్లాడదాం. జాగ్రత్త.`, `Sare ${v.parent}, tarvaata maatlaadadaam. Jaagratta.`],
    hi: [`ठीक है ${v.parent}, बाद में बात करते हैं। ध्यान रखना।`, `Theek hai ${v.parent}, baad mein baat karte hain. Dhyaan rakhna.`],
    en: `Alright ${v.parent}, we'll talk later. Take care.`,
  }),
  emConfirm: (v) => ({
    te: [`${v.parent}, మీకు దెబ్బ తగిలిందా? సహాయం కావాలా?`, `${v.parent}, meeku debba tagilindaa? Sahaayam kaavaalaa?`],
    hi: [`${v.parent}, क्या आपको चोट लगी है? मदद चाहिए?`, `${v.parent}, kya aapko chot lagi hai? Madad chahiye?`],
    en: `${v.parent}, are you hurt? Do you need help?`,
  }),
  emergency: (v) => ({
    te: [`అర్థమైంది. ఇప్పుడే ${v.contacts} కి తెలియజేస్తున్నాను. కంగారు పడకండి, కదలకుండా ఉండండి.`,
      `Arthamaindi. Ippude ${v.contacts} ki teliyajestunnaanu. Kangaaru padakandi, kadalakunda undandi.`],
    hi: [`समझ गई। अभी ${v.contacts} को बता रही हूँ। घबराइए मत, हिलिए मत।`, `Samajh gayi. Abhi ${v.contacts} ko bata rahi hoon. Ghabraiye mat, hiliye mat.`],
    en: `I understand. I'm telling ${v.contacts} right now. Stay calm and stay where you are.`,
  }),
  goodbye: (v) => ({
    te: [`సరే ${v.parent}, జాగ్రత్తగా ఉండండి. రేపు మళ్ళీ మాట్లాడదాం.`, `Sare ${v.parent}, jaagrattaga undandi. Repu malli maatlaadadaam.`],
    hi: [`ठीक है ${v.parent}, ध्यान रखना। कल फिर बात करेंगे।`, `Theek hai ${v.parent}, dhyaan rakhna. Kal phir baat karenge.`],
    en: `Alright ${v.parent}, take care. We'll talk again tomorrow.`,
  }),
} satisfies Record<string, Entry>;

export type LineKey = keyof typeof script;

export function line(key: LineKey, lang: Lang, v: Vars): Line {
  const e = script[key](v);
  return lang === "en" ? { native: e.en, en: e.en } : { native: e[lang][0], roman: e[lang][1], en: e.en };
}

/** "You took BP, missed Sugar, right?" built from the medicine answers. */
export function confirmLine(lang: Lang, meds: { name: string; taken: YesNo }[]): Line {
  const part = (m: { name: string; taken: YesNo }) => ({
    te: m.taken === "yes" ? [`${m.name} మాత్ర వేసుకున్నారు`, `${m.name} maatra vesukunnaru`] : [`${m.name} మాత్ర వేసుకోలేదు`, `${m.name} maatra vesukoledu`],
    hi: m.taken === "yes" ? [`${m.name} की गोली ली`, `${m.name} ki goli li`] : [`${m.name} की गोली नहीं ली`, `${m.name} ki goli nahin li`],
    en: m.taken === "yes" ? `took your ${m.name} tablet` : `missed your ${m.name} tablet`,
  });
  const parts = meds.map(part);
  const en = `So you ${parts.map((p) => p.en).join(" and ")}, right?`;
  if (lang === "en") return { native: en, en };
  const tail = lang === "te" ? [", అవునా?", ", avunaa?"] : [", सही है?", ", sahi hai?"];
  return {
    native: parts.map((p) => p[lang][0]).join(", ") + tail[0],
    roman: parts.map((p) => p[lang][1]).join(", ") + tail[1],
    en,
  };
}

export const speechLang: Record<Lang, string> = { te: "te-IN", hi: "hi-IN", en: "en-IN" };

/** Pre-recorded Telugu clips in /public/audio, by line. */
export const clipNames: Partial<Record<LineKey, string>> = {
  greeting: "greeting-te",
  consent: "consent-te",
  health: "q-health-te",
  mood: "q-mood-te",
  goodbye: "goodbye-te",
  emergency: "emergency-te",
};
