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
// Distinct MP3 sound assets for each of the 15 power families.
// CC0 files hosted by SFXMint; power effects no longer use synthesized beeps.
const powerSoundUrls = [
  "https://sfxmint.com/dl/magic-scifi-rocket-15.mp3",
  "https://sfxmint.com/dl/impact-explosion-45.mp3",
  "https://sfxmint.com/dl/ui-power-on-06.mp3",
  "https://sfxmint.com/dl/magic-scifi-laser-06.mp3",
  "https://sfxmint.com/dl/fire-electric-zap-36.mp3",
  "https://sfxmint.com/dl/magic-scifi-teleport-03.mp3",
  "https://sfxmint.com/dl/energy-burst-01.mp3",
  "https://sfxmint.com/dl/laser-beam-01.mp3",
  "https://sfxmint.com/dl/magic-scifi-hologram-08.mp3",
  "https://sfxmint.com/dl/magic-scifi-portal-32.mp3",
  "https://sfxmint.com/dl/magic-scifi-heal-01.mp3",
  "https://sfxmint.com/dl/magic-scifi-rocket-14.mp3",
  "https://sfxmint.com/dl/impact-explosion-02.mp3",
  "https://sfxmint.com/dl/magic-scifi-alien-36.mp3",
  "https://sfxmint.com/dl/magic-scifi-shield-36.mp3",
] as const;
const powerAudio = new Map<number, HTMLAudioElement>();
function playPowerSound(variant: number) {
  const id = (Math.max(1, variant) - 1) % 15;
  let audio = powerAudio.get(id);
  if (!audio) {
    audio = new Audio(powerSoundUrls[id]);
    audio.preload = "auto";
    audio.volume = 0.32;
    powerAudio.set(id, audio);
  }
  const tier = Math.floor((Math.max(1, variant) - 1) / 15);
  audio.pause();
  audio.currentTime = 0;
  audio.volume = 0.32;
  audio.playbackRate = 1 + (tier % 4) * 0.03;
  void audio.play().catch((error) => console.warn("Power MP3 could not play", error));
}
let ac: AudioContext | undefined;
export function sound(kind = "click", variant = 1) {
  try {
    if (kind === "power") {
      playPowerSound(variant);
      return;
    }
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    if (!ac) ac = new AudioContextClass();
    const c = ac;
    if (c.state === "suspended") void c.resume().catch(() => {});
    const win = kind === "win";
    const notes = win ? [523,659,784,1047,1318,1568] : kind === "match" ? [660,880,1100] : [550];
    notes.forEach((hz, i) => {
      const o = c.createOscillator(), g = c.createGain();
      const t = c.currentTime + i * (win ? 0.13 : 0.065);
      o.frequency.setValueAtTime(hz, t);
      o.type = win ? "triangle" : "sine";
      o.connect(g); g.connect(c.destination);
      const volume = win ? 0.075 : 0.045;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(volume, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, t + (win ? 0.38 : 0.18));
      o.start(t); o.stop(t + (win ? 0.4 : 0.2));
    });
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
  gamesPlayed: 0,
  winStreak: 0,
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
