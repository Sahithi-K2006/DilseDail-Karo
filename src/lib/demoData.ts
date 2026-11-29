import type { Family, Lang, QKey } from "./types.ts";

// Placeholder numbers. Replace with your verified sandbox numbers in Family Setup.
export const demoFamily: Family = {
  parentName: "Lakshmi Amma",
  callName: "Amma",
  age: 68,
  city: "Vijayawada",
  language: "te",
  parentPhone: "+91 90000 00001",
  medicines: [
    { name: "BP", time: "08:00" },
    { name: "Sugar", time: "20:00" },
  ],
  conditions: ["Blood pressure", "Diabetes", "Knee pain"],
  callTime: "19:30",
  childName: "Ravi",
  childWhatsApp: "+91 90000 00002",
  contacts: [
    { relation: "Sibling", name: "Priya", whatsapp: "+91 90000 00003" },
    { relation: "Neighbour", name: "Suresh garu", whatsapp: "+91 90000 00004" },
  ],
  codeWord: "Mallepuvvu",
};

export const hindiDemoFamily: Family = {
  parentName: "Kamla Devi",
  callName: "Maa",
  age: 70,
  city: "Varanasi",
  language: "hi",
  parentPhone: "+91 90000 00011",
  medicines: [
    { name: "BP", time: "08:00" },
    { name: "Sugar", time: "20:00" },
  ],
  conditions: ["Blood pressure", "Diabetes", "Knee pain"],
  callTime: "19:00",
  childName: "Arjun",
  childWhatsApp: "+91 90000 00012",
  contacts: [
    { relation: "Sibling", name: "Meera", whatsapp: "+91 90000 00013" },
    { relation: "Neighbour", name: "Sharma ji", whatsapp: "+91 90000 00014" },
  ],
  codeWord: "Gulmohar",
};

/** Lakshmi Amma for the Telugu modes, Kamla Devi for the Hindi modes. */
export const demoFamilyFor = (lang: Lang): Family => ({ ...(lang.startsWith("hi") ? hindiDemoFamily : demoFamily), language: lang });

/** [native script, romanised] — mixed modes keep English words in Latin. */
export type DemoAnswer = [string, string];
export type Scenario = {
  firstCall: boolean;
  answers: Partial<Record<Exclude<QKey, "med">, DemoAnswer>> & { med?: Record<string, DemoAnswer> };
};
export type ScenarioId = "normal" | "fall";

/** Same story in every mode: BP taken, Sugar missed, knee pain day 3, lonely, BP strips running out. Then a fall. */
export const scenarios: Record<Lang, Record<ScenarioId, Scenario>> = {
  te: {
    normal: {
      firstCall: true,
      answers: {
        consent: ["అవును, సరే", "Avunu, sare"],
        med: { BP: ["హా, వేసుకున్నాను", "Haa, vesukunnanu"], Sugar: ["అయ్యో, మర్చిపోయాను", "Ayyo, marchipoyanu"] },
        health: ["మోకాలు నొప్పి, మూడు రోజుల నుంచి", "Mokalu noppi, moodu rojula nunchi"],
        meals: ["హా, అన్నం తిన్నాను", "Haa, annam tinnanu"],
        mood: ["ఒంటరిగా ఉంది, రవి గుర్తొస్తున్నాడు", "Ontariga undi, Ravi gurthostunnadu"],
        needs: ["BP strips అయిపోయాయి", "BP strips aipoyayi"],
        confirm: ["అవును", "Avunu"],
      },
    },
    fall: { firstCall: false, answers: { med: { BP: ["అయ్యో... నేను బాత్రూమ్ లో పడిపోయాను", "Ayyo... nenu bathroom lo padipoyanu"] } } },
  },
  "te-en": {
    normal: {
      firstCall: true,
      answers: {
        consent: ["అవును, OK", "Avunu, OK"],
        med: { BP: ["హా, BP tablet వేసుకున్నాను", "Haa, BP tablet vesukunnanu"], Sugar: ["అయ్యో, sugar tablet మర్చిపోయాను", "Ayyo, sugar tablet marchipoyanu"] },
        health: ["Knee pain ఉంది, మూడు రోజుల నుంచి", "Knee pain undi, moodu rojula nunchi"],
        meals: ["హా, lunch చేశాను", "Haa, lunch chesanu"],
        mood: ["Lonely గా ఉంది, Ravi ని miss అవుతున్నాను", "Lonely gaa undi, Ravi ni miss avutunnanu"],
        needs: ["BP strips అయిపోయాయి", "BP strips aipoyayi"],
        confirm: ["అవును, correct", "Avunu, correct"],
      },
    },
    fall: { firstCall: false, answers: { med: { BP: ["అయ్యో... నేను bathroom లో పడిపోయాను", "Ayyo... nenu bathroom lo padipoyanu"] } } },
  },
  hi: {
    normal: {
      firstCall: true,
      answers: {
        consent: ["हाँ, ठीक है", "Haan, theek hai"],
        med: { BP: ["हाँ, ले ली", "Haan, le li"], Sugar: ["नहीं, भूल गई", "Nahin, bhool gayi"] },
        health: ["घुटने में दर्द है, तीन दिन से", "Ghutne mein dard hai, teen din se"],
        meals: ["हाँ, खाना खा लिया", "Haan, khaana kha liya"],
        mood: ["अकेलापन लगता है, अर्जुन की याद आती है", "Akelapan lagta hai, Arjun ki yaad aati hai"],
        needs: ["BP strips खत्म हो गई", "BP strips khatam ho gayi"],
        confirm: ["हाँ", "Haan"],
      },
    },
    fall: { firstCall: false, answers: { med: { BP: ["हाय... मैं बाथरूम में गिर गई", "Haay... main bathroom mein gir gayi"] } } },
  },
  "hi-en": {
    normal: {
      firstCall: true,
      answers: {
        consent: ["हाँ, OK", "Haan, OK"],
        med: { BP: ["हाँ, BP की tablet ले ली", "Haan, BP ki tablet le li"], Sugar: ["नहीं, sugar की tablet भूल गई", "Nahin, sugar ki tablet bhool gayi"] },
        health: ["Knee pain है, तीन दिन से", "Knee pain hai, teen din se"],
        meals: ["हाँ, lunch कर लिया", "Haan, lunch kar liya"],
        mood: ["Lonely feel होता है, Arjun की याद आती है", "Lonely feel hota hai, Arjun ki yaad aati hai"],
        needs: ["BP strips खत्म हो गई", "BP strips khatam ho gayi"],
        confirm: ["हाँ, correct", "Haan, correct"],
      },
    },
    fall: { firstCall: false, answers: { med: { BP: ["हाय... मैं bathroom में गिर गई", "Haay... main bathroom mein gir gayi"] } } },
  },
};
