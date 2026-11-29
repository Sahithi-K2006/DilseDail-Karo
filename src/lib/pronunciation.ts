/**
 * Makes speak text fully native-script so Telugu and Hindi voices never read English letters.
 * Order: dictionary (known English words and names) -> numbers as words -> phonetic transliteration for anything left.
 */
export type Script = "te" | "hi";

/** English words that come up on calls, written the way an Indian speaker says them. */
const DICT: Record<string, [te: string, hi: string]> = {
  bp: ["బీపీ", "बीपी"],
  sugar: ["షుగర్", "शुगर"],
  tablet: ["టాబ్లెట్", "टैबलेट"],
  tablets: ["టాబ్లెట్లు", "टैबलेट"],
  otp: ["ఓటీపీ", "ओटीपी"],
  pin: ["పిన్", "पिन"],
  whatsapp: ["వాట్సాప్", "व्हाट्सऐप"],
  doctor: ["డాక్టర్", "डॉक्टर"],
  bill: ["బిల్లు", "बिल"],
  bills: ["బిల్లులు", "बिल"],
  bank: ["బ్యాంక్", "बैंक"],
  strips: ["స్ట్రిప్స్", "स्ट्रिप्स"],
  strip: ["స్ట్రిప్", "स्ट्रिप"],
  medicine: ["మెడిసిన్", "मेडिसिन"],
  medicines: ["మెడిసిన్స్", "मेडिसिन"],
  recording: ["రికార్డింగ్", "रिकॉर्डिंग"],
  voice: ["వాయిస్", "वॉइस"],
  message: ["మెసేజ్", "मैसेज"],
  call: ["కాల్", "कॉल"],
  ok: ["ఓకే", "ओके"],
  okay: ["ఓకే", "ओके"],
  sorry: ["సారీ", "सॉरी"],
  bathroom: ["బాత్రూమ్", "बाथरूम"],
  phone: ["ఫోన్", "फ़ोन"],
  pressure: ["ప్రెషర్", "प्रेशर"],
  knee: ["నీ", "नी"],
  pain: ["పెయిన్", "पेन"],
  daily: ["డైలీ", "डेली"],
  helper: ["హెల్పర్", "हेल्पर"],
  family: ["ఫ్యామిలీ", "फ़ैमिली"],
  code: ["కోడ్", "कोड"],
  word: ["వర్డ్", "वर्ड"],
  groceries: ["గ్రోసరీస్", "ग्रोसरी"],
  thyroid: ["థైరాయిడ్", "थायरॉइड"],
  cholesterol: ["కొలెస్ట్రాల్", "कोलेस्ट्रॉल"],
  vitamin: ["విటమిన్", "विटामिन"],
  evening: ["ఈవినింగ్", "ईवनिंग"],
  health: ["హెల్త్", "हेल्थ"],
  problem: ["ప్రాబ్లమ్", "प्रॉब्लम"],
  money: ["మనీ", "मनी"],
  details: ["డీటెయిల్స్", "डिटेल्स"],
  share: ["షేర్", "शेयर"],
  mood: ["మూడ్", "मूड"],
  lunch: ["లంచ్", "लंच"],
  dinner: ["డిన్నర్", "डिनर"],
  food: ["ఫుడ్", "फ़ूड"],
  help: ["హెల్ప్", "हेल्प"],
  tension: ["టెన్షన్", "टेंशन"],
  take: ["టేక్", "टेक"],
  care: ["కేర్", "केयर"],
  correct: ["కరెక్ట్", "करेक्ट"],
  no: ["నో", "नो"],
  yes: ["యెస్", "यस"],
  hello: ["హలో", "हेलो"],
  lonely: ["లోన్లీ", "लोनली"],
  feel: ["ఫీల్", "फ़ील"],
  miss: ["మిస్", "मिस"],
  emergency: ["ఎమర్జెన్సీ", "इमरजेंसी"],
  please: ["ప్లీజ్", "प्लीज़"],
  day: ["డే", "डे"],
  // People and words in the demo families
  amma: ["అమ్మ", "अम्मा"],
  nanna: ["నాన్న", "नन्ना"],
  maa: ["మా", "माँ"],
  ravi: ["రవి", "रवि"],
  priya: ["ప్రియ", "प्रिया"],
  suresh: ["సురేష్", "सुरेश"],
  garu: ["గారు", "गारू"],
  kavya: ["కావ్య", "काव्या"],
  lakshmi: ["లక్ష్మి", "लक्ष्मी"],
  mallepuvvu: ["మల్లెపువ్వు", "मल्लेपुव्वु"],
  kamla: ["కమల", "कमला"],
  devi: ["దేవి", "देवी"],
  arjun: ["అర్జున్", "अर्जुन"],
  meera: ["మీరా", "मीरा"],
  sharma: ["శర్మ", "शर्मा"],
  ji: ["జీ", "जी"],
  gulmohar: ["గుల్మొహర్", "गुलमोहर"],
  vijayawada: ["విజయవాడ", "विजयवाड़ा"],
  varanasi: ["వారణాసి", "वाराणसी"],
  pune: ["పూణే", "पुणे"],
  bengaluru: ["బెంగళూరు", "बेंगलुरु"],
};

const TE_NUM = ["సున్నా", "ఒకటి", "రెండు", "మూడు", "నాలుగు", "ఐదు", "ఆరు", "ఏడు", "ఎనిమిది", "తొమ్మిది", "పది", "పదకొండు", "పన్నెండు", "పదమూడు", "పద్నాలుగు", "పదిహేను", "పదహారు", "పదిహేడు", "పద్దెనిమిది", "పందొమ్మిది"];
const TE_TENS = ["", "", "ఇరవై", "ముప్పై", "నలభై", "యాభై", "అరవై", "డెబ్బై", "ఎనభై", "తొంభై"];
const HI_NUM = (
  "शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस " +
  "इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस " +
  "इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ " +
  "इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्यासी अस्सी " +
  "इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पंचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे सौ"
).split(" ");

export function numberWords(n: number, s: Script): string {
  if (s === "hi") {
    if (n <= 100) return HI_NUM[n];
  } else {
    if (n < 20) return TE_NUM[n];
    if (n < 100) return n % 10 ? `${TE_TENS[Math.floor(n / 10)]} ${TE_NUM[n % 10]}` : TE_TENS[n / 10];
    if (n === 100) return "వంద";
  }
  // Bigger numbers (phone numbers, years): digit by digit.
  return String(n).split("").map((d) => numberWords(Number(d), s)).join(" ");
}

/* ---------- phonetic transliteration for words not in the dictionary ---------- */

// Consonants: [latin, telugu, devanagari]. Longest first. English t/d are retroflex in Indian speech.
const CONS: [string, string, string][] = [
  ["chh", "ఛ", "छ"], ["kh", "ఖ", "ख"], ["gh", "ఘ", "घ"], ["ch", "చ", "च"], ["jh", "ఝ", "झ"], ["th", "థ", "थ"], ["dh", "ధ", "ध"],
  ["ph", "ఫ", "फ"], ["bh", "భ", "भ"], ["sh", "ష", "श"], ["ck", "క", "क"], ["k", "క", "क"], ["g", "గ", "ग"], ["c", "క", "क"],
  ["j", "జ", "ज"], ["t", "ట", "ट"], ["d", "డ", "ड"], ["n", "న", "न"], ["p", "ప", "प"], ["b", "బ", "ब"], ["m", "మ", "म"],
  ["y", "య", "य"], ["r", "ర", "र"], ["l", "ల", "ल"], ["v", "వ", "व"], ["w", "వ", "व"], ["s", "స", "स"], ["h", "హ", "ह"],
  ["f", "ఫ", "फ़"], ["z", "జ", "ज़"], ["q", "క", "क"], ["x", "క్స", "क्स"],
];
// Vowels: [latin, te independent, te sign, hi independent, hi sign]
const VOW: [string, string, string, string, string][] = [
  ["aa", "ఆ", "ా", "आ", "ा"], ["ee", "ఈ", "ీ", "ई", "ी"], ["ii", "ఈ", "ీ", "ई", "ी"], ["oo", "ఊ", "ూ", "ऊ", "ू"], ["uu", "ఊ", "ూ", "ऊ", "ू"],
  ["ai", "ఐ", "ై", "ऐ", "ै"], ["au", "ఔ", "ౌ", "औ", "ौ"], ["ou", "ఔ", "ౌ", "औ", "ौ"], ["a", "అ", "", "अ", ""], ["e", "ఏ", "ే", "ए", "े"],
  ["i", "ఇ", "ి", "इ", "ि"], ["o", "ఓ", "ో", "ओ", "ो"], ["u", "ఉ", "ు", "उ", "ु"],
];
const VIRAMA = { te: "్", hi: "्" };

export function transliterate(word: string, s: Script): string {
  const w = word.toLowerCase();
  const si = s === "te" ? 0 : 1;
  let out = "";
  let i = 0;
  let pendingConsonant = false; // last output was a bare consonant waiting for a vowel
  while (i < w.length) {
    const c = CONS.find(([l]) => w.startsWith(l, i));
    if (c) {
      if (pendingConsonant) out += VIRAMA[s]; // consonant cluster
      out += c[1 + si];
      pendingConsonant = true;
      i += c[0].length;
      continue;
    }
    // "ay"/"ey" before a consonant or at the end sound like a long e: day, Ramesh-ay.
    const ay = /^(ay|ey)(?![aeiou])/.test(w.slice(i));
    const v = ay ? VOW.find(([l]) => l === "e") : VOW.find(([l]) => w.startsWith(l, i));
    if (v) {
      out += pendingConsonant ? v[s === "te" ? 2 : 4] : v[s === "te" ? 1 : 3];
      pendingConsonant = false;
      i += ay ? 2 : v[0].length;
      continue;
    }
    i++; // apostrophes and other marks
  }
  // A trailing bare consonant keeps its inherent vowel in Hindi names; Telugu gets a virama ("Suresh" -> సురేష్).
  if (pendingConsonant && s === "te") out += VIRAMA.te;
  return out;
}

/** Native-script text for the voice: no Latin letters, numbers as words. */
export function toSpeak(text: string, s: Script): string {
  return text
    .replace(/\d+/g, (d) => numberWords(Number(d), s))
    .replace(/[A-Za-z][A-Za-z']*/g, (word) => DICT[word.toLowerCase()]?.[s === "te" ? 0 : 1] ?? transliterate(word, s))
    .replace(/\s+/g, " ")
    .trim();
}
