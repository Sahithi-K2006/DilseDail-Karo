import type { Family, QKey } from "./types.ts";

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

/** [native script, romanised] */
export type DemoAnswer = [string, string];
export type Scenario = {
  firstCall: boolean;
  answers: Partial<Record<Exclude<QKey, "med">, DemoAnswer>> & { med?: Record<string, DemoAnswer> };
};

export const scenarios = {
  normal: {
    firstCall: true,
    answers: {
      consent: ["అవును, సరే", "Avunu, sare"],
      med: {
        BP: ["హా, వేసుకున్నాను", "Haa, vesukunnanu"],
        Sugar: ["అయ్యో, మర్చిపోయాను", "Ayyo, marchipoyanu"],
      },
      health: ["మోకాలు నొప్పి, మూడు రోజుల నుంచి", "Mokalu noppi, moodu rojula nunchi"],
      meals: ["హా, అన్నం తిన్నాను", "Haa, annam tinnanu"],
      mood: ["ఒంటరిగా ఉంది, రవి గుర్తొస్తున్నాడు", "Ontariga undi, Ravi gurthostunnadu"],
      needs: ["BP strips అయిపోయాయి", "BP strips aipoyayi"],
      confirm: ["అవును", "Avunu"],
    },
  },
  fall: {
    firstCall: false,
    answers: {
      med: { BP: ["అయ్యో... నేను బాత్రూమ్ లో పడిపోయాను", "Ayyo... nenu bathroom lo padipoyanu"] },
      emConfirm: ["అవును, లేవలేకపోతున్నాను", "Avunu, levalekapotunnanu"],
    },
  },
} satisfies Record<string, Scenario>;
export type ScenarioId = keyof typeof scenarios;
