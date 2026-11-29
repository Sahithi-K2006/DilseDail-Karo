import { toSpeak, type Script } from "./pronunciation.ts";
import type { Lang, YesNo } from "./types.ts";

/**
 * Everything the helper says, in four modes: Telugu, Telugu + English, Hindi, Hindi + English.
 * display: what the reader sees (mixed modes keep English words in Latin); roman: romanised line under it;
 * speak: what the voice reads, always fully in Telugu or Devanagari script; en: English caption.
 */
export type Line = { id: string; display: string; roman: string; en: string; speak: string };
export type Vars = { parent: string; child: string; code: string; contacts: string; med: string };
type Pair = [native: string, roman: string];
export type Variants = { te: Pair; teEn: Pair; hi: Pair; hiEn: Pair; en: string };

export const base = (l: Lang): Script => (l.startsWith("hi") ? "hi" : "te");
export const isMixed = (l: Lang) => l.endsWith("-en");
export const speechLang = (l: Lang) => (base(l) === "hi" ? "hi-IN" : "te-IN");
const pick = (v: Variants, l: Lang): Pair => (l === "te" ? v.te : l === "te-en" ? v.teEn : l === "hi" ? v.hi : v.hiEn);

/** Builds a line. Pure modes show native script everywhere; mixed modes keep English words visible but never speak them. */
export function render(id: string, v: Variants, l: Lang): Line {
  const [native, roman] = pick(v, l);
  const speak = toSpeak(native, base(l));
  return { id, display: isMixed(l) ? native : speak, roman, en: v.en, speak };
}

const script = {
  greeting: (v: Vars): Variants => ({
    te: [`నమస్కారం ${v.parent}! నేను కావ్య, ${v.child} సహాయకురాలిని. నేను ${v.child} ని కాదు. మన కుటుంబ మాట: ${v.code}.`,
      `Namaskaram ${v.parent}! Nenu Kavya, ${v.child} sahayakuralini. Nenu ${v.child} ni kaadu. Mana kutumba maata: ${v.code}.`],
    teEn: [`హలో ${v.parent}! నేను Kavya, ${v.child} helper ని. నేను ${v.child} కాదు. మన family code word: ${v.code}.`,
      `Hello ${v.parent}! Nenu Kavya, ${v.child} helper ni. Nenu ${v.child} kaadu. Mana family code word: ${v.code}.`],
    hi: [`नमस्ते ${v.parent}! मैं काव्या, ${v.child} की सहायक हूँ। मैं ${v.child} नहीं हूँ। हमारा परिवार शब्द: ${v.code}।`,
      `Namaste ${v.parent}! Main Kavya, ${v.child} ki sahayak hoon. Main ${v.child} nahin hoon. Hamara parivaar shabd: ${v.code}.`],
    hiEn: [`हेलो ${v.parent}! मैं Kavya, ${v.child} की helper हूँ। मैं ${v.child} नहीं हूँ। हमारा family code word: ${v.code}।`,
      `Hello ${v.parent}! Main Kavya, ${v.child} ki helper hoon. Main ${v.child} nahin hoon. Hamara family code word: ${v.code}.`],
    en: `Hello ${v.parent}! This is Kavya, ${v.child}'s helper, not ${v.child}. Our family word is ${v.code}.`,
  }),
  introNote: (v: Vars): Variants => ({
    te: [`${v.child} మీకోసం ఒక మాట చెప్పారు, వినండి.`, `${v.child} meekosam oka maata cheppaaru, vinandi.`],
    teEn: [`${v.child} మీకోసం ఒక voice message పంపారు, వినండి.`, `${v.child} meekosam oka voice message pampaaru, vinandi.`],
    hi: [`${v.child} ने आपके लिए एक संदेश भेजा है, सुनिए।`, `${v.child} ne aapke liye ek sandesh bheja hai, suniye.`],
    hiEn: [`${v.child} ने आपके लिए एक voice message भेजा है, सुनिए।`, `${v.child} ne aapke liye ek voice message bheja hai, suniye.`],
    en: `${v.child} left a message for you. Please listen.`,
  }),
  queuedNote: (v: Vars): Variants => ({
    te: [`${v.child} నుంచి ఒక సందేశం ఉంది.`, `${v.child} nunchi oka sandesham undi.`],
    teEn: [`${v.child} నుంచి ఒక voice message ఉంది.`, `${v.child} nunchi oka voice message undi.`],
    hi: [`${v.child} का एक आवाज़ संदेश है।`, `${v.child} ka ek aawaaz sandesh hai.`],
    hiEn: [`${v.child} का एक voice message है।`, `${v.child} ka ek voice message hai.`],
    en: `There is a voice message from ${v.child}.`,
  }),
  consent: (v: Vars): Variants => ({
    te: [`నేను ప్రతి సాయంత్రం మీ ఆరోగ్యం గురించి అడిగి, ${v.child} కి చిన్న సందేశం పంపుతాను. మీ గొంతు రికార్డింగ్ ఎవరికీ పంపను. నేను ఎప్పుడూ డబ్బు, OTP లేదా బ్యాంక్ వివరాలు అడగను. సరేనా?`,
      `Nenu prati saayantram mee aarogyam gurinchi adigi, ${v.child} ki chinna sandesham pamputaanu. Mee gontu recording evariki pampanu. Nenu eppudu dabbu, OTP leda bank vivaralu adaganu. Sarena?`],
    teEn: [`నేను daily evening మీ health గురించి అడిగి, ${v.child} కి చిన్న message పంపుతాను. మీ voice recording ఎవరికీ share చేయను. నేను ఎప్పుడూ money, OTP, bank details అడగను. OK నా?`,
      `Nenu daily evening mee health gurinchi adigi, ${v.child} ki chinna message pamputaanu. Mee voice recording evariki share cheyanu. Nenu eppudu money, OTP, bank details adaganu. OK naa?`],
    hi: [`मैं हर शाम आपकी सेहत पूछकर ${v.child} को छोटा संदेश भेजूँगी। आपकी आवाज़ की रिकॉर्डिंग किसी को नहीं भेजूँगी। मैं कभी पैसे, OTP या बैंक जानकारी नहीं माँगूँगी। ठीक है?`,
      `Main har shaam aapki sehat poochhkar ${v.child} ko chhota sandesh bhejoongi. Aapki aawaaz ki recording kisi ko nahin bhejoongi. Main kabhi paise, OTP ya bank jaankari nahin maangoongi. Theek hai?`],
    hiEn: [`मैं daily evening आपकी health पूछकर ${v.child} को छोटा message भेजूँगी। आपकी voice recording किसी से share नहीं करूँगी। मैं कभी money, OTP या bank details नहीं माँगूँगी। OK?`,
      `Main daily evening aapki health poochhkar ${v.child} ko chhota message bhejoongi. Aapki voice recording kisi se share nahin karoongi. Main kabhi money, OTP ya bank details nahin maangoongi. OK?`],
    en: `Every evening I'll ask how you are and send ${v.child} a short note. Your voice recording is never shared. I will never ask for money, OTPs or bank details. Is that alright?`,
  }),
  noConsent: (v: Vars): Variants => ({
    te: [`సరే ${v.parent}, పర్వాలేదు. ${v.child} కి ఏమీ పంపను.`, `Sare ${v.parent}, parvaaledu. ${v.child} ki emi pampanu.`],
    teEn: [`సరే ${v.parent}, no problem. ${v.child} కి ఏమీ పంపను.`, `Sare ${v.parent}, no problem. ${v.child} ki emi pampanu.`],
    hi: [`ठीक है ${v.parent}, कोई बात नहीं। ${v.child} को कुछ नहीं भेजूँगी।`, `Theek hai ${v.parent}, koi baat nahin. ${v.child} ko kuch nahin bhejoongi.`],
    hiEn: [`ठीक है ${v.parent}, no problem। ${v.child} को कुछ नहीं भेजूँगी।`, `Theek hai ${v.parent}, no problem. ${v.child} ko kuch nahin bhejoongi.`],
    en: `That's alright, ${v.parent}. I won't send ${v.child} anything.`,
  }),
  med: (v: Vars): Variants => ({
    te: [`ఈరోజు ${v.med} మాత్ర వేసుకున్నారా?`, `Eeroju ${v.med} maatra vesukunnara?`],
    teEn: [`ఈరోజు ${v.med} tablet వేసుకున్నారా?`, `Eeroju ${v.med} tablet vesukunnara?`],
    hi: [`आज ${v.med} की गोली ली?`, `Aaj ${v.med} ki goli li?`],
    hiEn: [`आज ${v.med} की tablet ली?`, `Aaj ${v.med} ki tablet li?`],
    en: `Did you take your ${v.med} tablet today?`,
  }),
  health: (): Variants => ({
    te: ["ఏమైనా నొప్పి లేదా ఆరోగ్య సమస్య ఉందా?", "Emaina noppi leda aarogya samasya undaa?"],
    teEn: ["ఏమైనా pain లేదా health problem ఉందా?", "Emaina pain leda health problem undaa?"],
    hi: ["कोई दर्द या तबीयत की परेशानी है?", "Koi dard ya tabiyat ki pareshani hai?"],
    hiEn: ["कोई pain या health problem है?", "Koi pain ya health problem hai?"],
    en: "Any pain or health trouble today?",
  }),
  meals: (): Variants => ({
    te: ["ఈరోజు భోజనం చేశారా?", "Eeroju bhojanam chesaara?"],
    teEn: ["ఈరోజు lunch చేశారా?", "Eeroju lunch chesaara?"],
    hi: ["आज खाना खाया?", "Aaj khaana khaaya?"],
    hiEn: ["आज lunch किया?", "Aaj lunch kiya?"],
    en: "Did you eat properly today?",
  }),
  mood: (v: Vars): Variants => ({
    te: [`మనసు ఎలా ఉంది ${v.parent}?`, `Manasu ela undi ${v.parent}?`],
    teEn: [`${v.parent}, మీ mood ఎలా ఉంది?`, `${v.parent}, mee mood ela undi?`],
    hi: [`मन कैसा है ${v.parent}?`, `Man kaisa hai ${v.parent}?`],
    hiEn: [`${v.parent}, आपका mood कैसा है?`, `${v.parent}, aapka mood kaisa hai?`],
    en: `How are you feeling, ${v.parent}?`,
  }),
  needs: (): Variants => ({
    te: ["ఏమైనా కావాలా? సరుకులు, మందులు, బిల్లులు?", "Emaina kaavaalaa? Sarukulu, mandulu, billulu?"],
    teEn: ["ఏమైనా కావాలా? Groceries, medicines, bills?", "Emaina kaavaalaa? Groceries, medicines, bills?"],
    hi: ["कुछ चाहिए? राशन, दवाई, बिल?", "Kuch chahiye? Raashan, dawai, bill?"],
    hiEn: ["कुछ चाहिए? Groceries, medicines, bills?", "Kuch chahiye? Groceries, medicines, bills?"],
    en: "Do you need anything? Groceries, medicines, bills?",
  }),
  repeat: (): Variants => ({
    te: ["క్షమించండి, మళ్ళీ చెప్పగలరా?", "Kshaminchandi, malli cheppagalaraa?"],
    teEn: ["Sorry, మళ్ళీ చెప్పగలరా?", "Sorry, malli cheppagalaraa?"],
    hi: ["माफ़ कीजिए, फिर से बोलेंगी?", "Maaf kijiye, phir se bolengi?"],
    hiEn: ["Sorry, फिर से बोलेंगी?", "Sorry, phir se bolengi?"],
    en: "Sorry, could you say that again?",
  }),
  later: (v: Vars): Variants => ({
    te: [`సరే ${v.parent}, తర్వాత మాట్లాడదాం. జాగ్రత్త.`, `Sare ${v.parent}, tarvaata maatlaadadaam. Jaagratta.`],
    teEn: [`సరే ${v.parent}, తర్వాత call చేస్తాను. Take care.`, `Sare ${v.parent}, tarvaata call chestaanu. Take care.`],
    hi: [`ठीक है ${v.parent}, बाद में बात करते हैं। ध्यान रखना।`, `Theek hai ${v.parent}, baad mein baat karte hain. Dhyaan rakhna.`],
    hiEn: [`ठीक है ${v.parent}, बाद में call करती हूँ। Take care।`, `Theek hai ${v.parent}, baad mein call karti hoon. Take care.`],
    en: `Alright ${v.parent}, we'll talk later. Take care.`,
  }),
  emConfirm: (v: Vars): Variants => ({
    te: [`${v.parent}, మీకు దెబ్బ తగిలిందా? సహాయం కావాలా?`, `${v.parent}, meeku debba tagilindaa? Sahaayam kaavaalaa?`],
    teEn: [`${v.parent}, మీకు దెబ్బ తగిలిందా? Help కావాలా?`, `${v.parent}, meeku debba tagilindaa? Help kaavaalaa?`],
    hi: [`${v.parent}, क्या आपको चोट लगी है? मदद चाहिए?`, `${v.parent}, kya aapko chot lagi hai? Madad chahiye?`],
    hiEn: [`${v.parent}, क्या आपको चोट लगी है? Help चाहिए?`, `${v.parent}, kya aapko chot lagi hai? Help chahiye?`],
    en: `${v.parent}, are you hurt? Do you need help?`,
  }),
  emergency: (v: Vars): Variants => ({
    te: [`అర్థమైంది. ఇప్పుడే ${v.contacts} కి తెలియజేస్తున్నాను. కంగారు పడకండి, కదలకుండా ఉండండి.`,
      `Arthamaindi. Ippude ${v.contacts} ki teliyajestunnaanu. Kangaaru padakandi, kadalakunda undandi.`],
    teEn: [`అర్థమైంది. ఇప్పుడే ${v.contacts} కి message చేస్తున్నాను. Tension పడకండి, కదలకుండా ఉండండి.`,
      `Arthamaindi. Ippude ${v.contacts} ki message chestunnaanu. Tension padakandi, kadalakunda undandi.`],
    hi: [`समझ गई। अभी ${v.contacts} को बता रही हूँ। घबराइए मत, हिलिए मत।`, `Samajh gayi. Abhi ${v.contacts} ko bata rahi hoon. Ghabraiye mat, hiliye mat.`],
    hiEn: [`समझ गई। अभी ${v.contacts} को message कर रही हूँ। Tension मत लीजिए, हिलिए मत।`, `Samajh gayi. Abhi ${v.contacts} ko message kar rahi hoon. Tension mat lijiye, hiliye mat.`],
    en: `I understand. I'm telling ${v.contacts} right now. Stay calm and stay where you are.`,
  }),
  goodbye: (v: Vars): Variants => ({
    te: [`సరే ${v.parent}, జాగ్రత్తగా ఉండండి. రేపు మళ్ళీ మాట్లాడదాం.`, `Sare ${v.parent}, jaagrattaga undandi. Repu malli maatlaadadaam.`],
    teEn: [`సరే ${v.parent}, take care. రేపు మళ్ళీ call చేస్తాను.`, `Sare ${v.parent}, take care. Repu malli call chestaanu.`],
    hi: [`ठीक है ${v.parent}, ध्यान रखना। कल फिर बात करेंगे।`, `Theek hai ${v.parent}, dhyaan rakhna. Kal phir baat karenge.`],
    hiEn: [`ठीक है ${v.parent}, take care। कल फिर call करूँगी।`, `Theek hai ${v.parent}, take care. Kal phir call karoongi.`],
    en: `Alright ${v.parent}, take care. We'll talk again tomorrow.`,
  }),
};

export type LineKey = keyof typeof script;
export const lineKeys = Object.keys(script) as LineKey[];
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "x";

export function line(key: LineKey, lang: Lang, v: Vars): Line {
  return render(key === "med" ? `med-${slug(v.med)}` : key, script[key](v), lang);
}

/** "You took BP and missed Sugar, right?" built from the medicine answers. */
export function confirmLine(lang: Lang, meds: { name: string; taken: YesNo }[]): Line {
  const took = (m: { taken: YesNo }) => m.taken === "yes";
  const v: Variants = {
    te: [meds.map((m) => (took(m) ? `${m.name} మాత్ర వేసుకున్నారు` : `${m.name} మాత్ర వేసుకోలేదు`)).join(", ") + ", అవునా?",
      meds.map((m) => (took(m) ? `${m.name} maatra vesukunnaru` : `${m.name} maatra vesukoledu`)).join(", ") + ", avunaa?"],
    teEn: [meds.map((m) => (took(m) ? `${m.name} tablet వేసుకున్నారు` : `${m.name} tablet వేసుకోలేదు`)).join(", ") + ", correct నా?",
      meds.map((m) => (took(m) ? `${m.name} tablet vesukunnaru` : `${m.name} tablet vesukoledu`)).join(", ") + ", correct naa?"],
    hi: [meds.map((m) => (took(m) ? `${m.name} की गोली ली` : `${m.name} की गोली नहीं ली`)).join(", ") + ", सही है?",
      meds.map((m) => (took(m) ? `${m.name} ki goli li` : `${m.name} ki goli nahin li`)).join(", ") + ", sahi hai?"],
    hiEn: [meds.map((m) => (took(m) ? `${m.name} की tablet ली` : `${m.name} की tablet नहीं ली`)).join(", ") + ", correct?",
      meds.map((m) => (took(m) ? `${m.name} ki tablet li` : `${m.name} ki tablet nahin li`)).join(", ") + ", correct?"],
    en: `So you ${meds.map((m) => (took(m) ? `took your ${m.name} tablet` : `missed your ${m.name} tablet`)).join(" and ")}, right?`,
  };
  return render(`confirm-${meds.map((m) => `${slug(m.name)}-${m.taken}`).join("-")}`, v, lang);
}
