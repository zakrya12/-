export const base = [
  ["صاروخ", "يمسح صفًا كاملًا", 5, 75],
  ["قنبلة", "تفجّر مساحة ٣ × ٣", 6, 90],
  ["وقت إضافي", "يضيف ١٥ ثانية", 7, 65],
  ["تخطي المستوى", "يفتح المستوى التالي دون مكافأة", 15, 380],
  ["البرق", "يمسح عمودًا كاملًا", 16, 80],
  ["قلب الزمن", "يضيف ٣٠ ثانية", 17, 120],
  ["مطر الماس", "يجمع كل الماسات الزرقاء", 9, 130],
  ["وهج الياقوت", "يجمع كل الياقوت الأحمر", 8, 130],
  ["عاصفة النجوم", "تجمع كل النجوم", 10, 130],
  ["القوة البنفسجية", "تجمع كل الجواهر البنفسجية", 11, 130],
  ["نبض الحب", "يجمع القلوب", 12, 130],
  ["الصاروخ المزدوج", "يمسح صفًا وعمودًا", 18, 190],
  ["الانفجار الكبير", "يفجّر مساحة ٥ × ٥", 19, 250],
  ["الكنز الملكي", "يضيف ٥٠٠ نقطة", 20, 155],
  ["المعجزة", "تجمع كل الجواهر على اللوحة", 21, 480],
] as const;
export const modes = [
  ["الأساسية", "مساعدات كلاسيكية", 2000],
  ["الجليد", "تجميد ومكافآت الأطراف", 2001],
  ["النجوم", "تأثيرات نجمية وقطرية", 2002],
  ["المغناطيس", "جذب الزوايا والجواهر", 2003],
  ["التاج", "ضربات ملكية قطرية", 2004],
  ["اللهب", "انفجارات نارية مركزية", 2005],
  ["الإكسير", "تنقية الحواف الخارجية", 2006],
  ["الإعصار", "اجتياح الصفوف الطرفية", 2007],
  ["الأجنحة", "اجتياح الأعمدة الجانبية", 2008],
  ["الشمس", "جمع الجواهر الذهبية والحمراء", 2009],
  ["الظلال", "تنظيف الخلايا المتناوبة", 2010],
  ["البرق", "صاعقة وسطية أفقية وعمودية", 2011],
  ["الكريستال", "كسر مسارات البلور القطرية", 2012],
  ["النينجا", "ضربات دقيقة حول نقطة الاختيار", 2013],
  ["العاصفة", "موجة تنظيف واسعة", 2014],
  ["التنين", "هجوم تنين قطري", 2015],
] as const;
export const bonusIds = [0, 2, 13, 1, 4, 11, 12, 7, 9, 14, 5, 6, 8, 0, 12, 11];
const categoryEffects = [
  "تأثير أساسي",
  "تجميد ومكافأة الزوايا الأربع",
  "وميض نجمي على القطرين",
  "جذب الزوايا الأربع",
  "ضربة التاج على القطرين",
  "انفجار اللهب في مركز اللوحة",
  "تنقية الحواف الخارجية",
  "اجتياح الصفين الأول والأخير",
  "اجتياح العمودين الجانبيين",
  "جمع الجواهر الذهبية والحمراء",
  "تنظيف الخلايا المتناوبة",
  "صاعقة وسطية أفقية وعمودية",
  "كسر مسارات البلور القطرية",
  "ضربة نينجا دقيقة على الصف والعمود",
  "عاصفة واسعة حول نقطة الضربة",
  "هجوم التنين القطري",
] as const;
const categoryPrefixes = [
  "", "الجليدي", "النجمي", "المغناطيسي", "الملكي", "الناري", "السحري", "الهوائي",
  "السماوي", "الشمسي", "الظلي", "الرعدي", "البلوري", "النينجا", "العاصف", "التنين",
] as const;
const baseNames = ["صاروخ", "قنبلة", "وقت إضافي", "تخطي المستوى", "البرق", "قلب الزمن", "مطر الماس", "وهج الياقوت", "عاصفة النجوم", "القوة البنفسجية", "نبض الحب", "الصاروخ المزدوج", "الانفجار الكبير", "الكنز الملكي", "المعجزة"] as const;
export const powers = modes.flatMap(([mode], tier) =>
  base.map(([, baseDesc, , cost], id) => [
    tier ? baseNames[id] + " " + categoryPrefixes[tier] : baseNames[id],
    baseDesc + " • " + categoryEffects[tier],
    1000 + tier * 15 + id,
    Math.round(cost * (1 + tier * 0.13) + tier * 22 + id * tier * 1.7),
  ] as const),
);
export const worlds = [
  "وادي الزمرد",
  "نهر الماس",
  "غابة القلوب",
  "قمم الياقوت",
  "قصر النجوم",
  "جزيرة الذهب",
  "كهف البلور",
  "بحيرة القمر",
  "حديقة السحر",
  "عرش المملكة",
];
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export function lines(a: number[]) {
  const hit = new Set<number>();
  for (let i = 0; i < 49; i++)
    for (const d of [1, 7])
      if (
        (d === 7 || i % 7 < 5) &&
        a[i] === a[i + d] &&
        a[i] === a[i + d * 2]
      ) {
        hit.add(i);
        hit.add(i + d);
        hit.add(i + d * 2);
      }
  return [...hit];
}
export function swap(a: number[], i: number, j: number) {
  const b = a.slice();
  b[i] = a[j];
  b[j] = a[i];
  return b;
}
export function move(a: number[]) {
  for (let i = 0; i < 49; i++)
    for (const d of [1, 7])
      if (
        i + d < 49 &&
        (d === 7 || i % 7 < 6) &&
        lines(swap(a, i, i + d)).length
      )
        return [i, i + d];
  return [];
}
export function gem(level: number) {
  return Math.floor(Math.random() * (level < 6 ? 5 : 6));
}
export function fresh(level: number) {
  let a: number[];
  do {
    a = [];
    for (let i = 0; i < 49; i++) {
      let v = gem(level);
      while (
        (i % 7 >= 2 && a[i - 1] === v && a[i - 2] === v) ||
        (i >= 14 && a[i - 7] === v && a[i - 14] === v)
      )
        v = gem(level);
      a.push(v);
    }
  } while (!move(a).length);
  return a;
}
export function fall(a: number[], hit: number[], level: number) {
  const b = a.slice();
  for (let x = 0; x < 7; x++) {
    const col = a.filter((_, i) => i % 7 === x && !hit.includes(i));
    for (let y = 6; y >= 0; y--) b[x + y * 7] = col.pop() ?? gem(level);
  }
  return b;
}
let ac: AudioContext | undefined;
export function sound(kind = "click", variant = 1) {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    if (!ac) ac = new AudioContextClass();
    const c = ac;
    if (c.state === "suspended") void c.resume().catch(() => {});
    const win = kind === "win";
    const power = kind === "power";
    const palettes = [
      [523,659,784,1047,1318], [587,740,880,1175,1480], [494,622,740,988,1244],
      [440,554,659,880,1109], [659,784,988,1318,1568], [392,494,587,784,988],
      [466,587,698,932,1175], [554,698,831,1109,1397], [622,784,932,1244,1568],
      [523,698,880,1047,1397], [392,523,659,784,1047], [349,466,587,698,932],
      [698,880,1047,1397,1760]
    ];
    const paletteIndex = Math.max(0, variant >= 101 ? variant - 91 : Math.floor((Math.max(1, variant) - 1) / 10));
    const palette = palettes[paletteIndex % palettes.length];
    const pitchShift = win ? (Math.max(1, variant) % 12) * 17 : 0;
    const order = variant % 3 === 0 ? [0,2,1,3,2,4,3] : variant % 3 === 1 ? [0,1,3,2,4,3,4] : [1,0,2,4,3,2,4];
    const notes = win ? order.map(i => palette[i] + pitchShift)
      : power ? [262 + (variant % 7) * 24,392 + (variant % 5) * 31,523 + (variant % 9) * 22,784 + (variant % 6) * 28,1047 + (variant % 8) * 25]
      : kind === "match" ? [660,880,1100] : [550];
    notes.forEach((hz, i) => {
      const o = c.createOscillator(), g = c.createGain();
      const t = c.currentTime + i * (win ? 0.14 + (variant % 4) * 0.012 : power ? 0.085 : 0.065);
      o.frequency.setValueAtTime(hz, t);
      o.type = win ? (variant >= 101 ? "triangle" : "sine") : power ? "triangle" : "sine";
      o.connect(g); g.connect(c.destination);
      const volume = win ? (variant >= 101 ? 0.13 : 0.105) : power ? 0.085 : 0.09;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(volume, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, t + (win ? 0.42 : 0.28));
      o.start(t); o.stop(t + (win ? 0.44 : 0.3));
    });
    if (win) {
      const b = c.createBuffer(1, c.sampleRate * 1.35, c.sampleRate);
      const data = b.getChannelData(0);
      const bursts = variant >= 101 ? 620 : 260 + (variant % 5) * 35;
      for (let j = 0; j < bursts; j++) {
        const p = Math.floor(Math.random() * data.length);
        for (let k = 0; k < 2200 && p + k < data.length; k++)
          data[p + k] += (Math.random() - 0.5) * (variant >= 101 ? 0.12 : 0.075) * Math.exp(-k / 560) * (1 - p / data.length);
      }
      const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start();
    }
  } catch (error) {
    console.warn("Kingdom sound disabled for this session", error);
  }
}
export const today = () => new Date().toLocaleDateString("sv-SE");
export const daily = () => ({
  date: today(),
  gift: false,
  wins: 0,
  points: 0,
  uses: 0,
  claimed: [] as number[],
});
export const themes = [
  { id: 0, name: "المملكة", colors: ["#783cc1", "#431889"], hue: 0, animated: true },
  { id: 1, name: "زمرد الغابة", colors: ["#168b69", "#07533f"], hue: 35, animated: false },
  { id: 2, name: "الماس الجليدي", colors: ["#39a9d6", "#17618e"], hue: 165, animated: true },
  { id: 3, name: "الياقوت", colors: ["#d83d63", "#761b49"], hue: 315, animated: false },
  { id: 4, name: "الشمس الذهبية", colors: ["#e7a52d", "#8c4c13"], hue: 25, animated: true },
  { id: 5, name: "ليلة بنفسجية", colors: ["#8656e8", "#32116f"], hue: 285, animated: false },
  { id: 6, name: "المحيط", colors: ["#2478bd", "#10345f"], hue: 190, animated: true },
  { id: 7, name: "الورود", colors: ["#e56ca9", "#8d286d"], hue: 335, animated: false },
  { id: 8, name: "البركان", colors: ["#dc5b2c", "#74220f"], hue: 10, animated: true },
  { id: 9, name: "الفضاء", colors: ["#5362a8", "#1b1b4e"], hue: 250, animated: false },
  ...Array.from({ length: 90 }, (_, i) => {
    const hue = (i * 37 + 13) % 360;
    const light = 42 + (i % 4) * 4;
    return {
      id: i + 10,
      name: ["شفق", "مجرة", "زمرد", "لؤلؤ", "عقيق", "نيون", "ملكي", "سماوي", "كريستال", "أسطوري"][i % 10] + " " + (i + 1),
      colors: [`hsl(${hue} 72% ${light}%)`, `hsl(${(hue + 48) % 360} 74% 19%)`],
      hue,
      animated: i % 2 === 0,
    };
  }),
];
export type FeatureGrant = { features: string[]; level: number; issuedAt: number; expiresAt: number; codeId?: string };
export const initial = {
  name: "",
  face: "/a0.webp",
  coins: 0,
  totalScore: 0,
  level: 1,
  won: [] as number[],
  sound: true,
  music: false,
  inventory: powers.map((_, i) => (i < 3 ? 1 : 0)) as number[],
  day: daily(),
  used: [] as string[],
  effects: true,
  theme: 0,
  grants: [] as FeatureGrant[],
  photoTheme: "",
  photoThemeLevel: 1,
  voiceTextsEnabled: true,
};
export type Player = typeof initial;
export function load(): Player {
  try {
    const p = {
      ...initial,
      ...JSON.parse(localStorage.getItem("kingdom") || "{}"),
    };
    return { ...initial, ...p, inventory: powers.map((_, i) => p.inventory[i] ?? 0), grants: Array.isArray(p.grants) ? p.grants : [], theme: Number.isInteger(p.theme) && p.theme >= 0 && p.theme < themes.length ? p.theme : 0, totalScore: Number(p.totalScore || 0) };
  } catch {
    return initial;
  }
}
export function voucher(text: string) {
  let sum = 781;
  for (const c of text) sum = (sum * 31 + c.charCodeAt(0)) % 98765431;
  return btoa(text + "." + sum).replace(/=/g, "");
}
