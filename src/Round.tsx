import "./KingdomMechanics.css";
import { useState, useRef, useEffect } from "react";
import {
  Pause,
  Play,
  House,
  ShoppingBag,
  ArrowLeft,
  Settings,
} from "lucide-react";
import confetti from "canvas-confetti";
import {
  modes,
  fresh,
  fall,
  lines,
  swap,
  move,
  range,
  powers,
  sound,
  worlds,
  type Player,
} from "./game";
const powerArt = ["🚀","💣","⏱️","⏭️","⚡","⏳","💎","♦️","🌟","🟣","❤️","🚀","🌋","👑","✨"];
const tierArt = ["","❄️","⭐","🧲","👑","🔥","🧪","🌪️","🪽","☀️","🌑","⚡","🔷","🥷","🌩️","🐉"];
const worldCrests = ["💚","💎","💗","❤️","🌟","👑","🔮","🌙","✨","🏰","🌌","🐉","👑"];
const worldNames = ["وادي الزمرد","نهر الماس","غابة القلوب","قمم الياقوت","قصر النجوم","جزيرة الذهب","كهف البلور","بحيرة القمر","حديقة السحر","عرش المملكة","بوابة المجرّات","عرين التنين","تاج الخلود"];
const worldMoods = ["emerald","diamond","heart","ruby","star","gold","crystal","moon","magic","royal","galaxy","dragon","crown"];
export function Icon({ id }: { id: number }) {
  if (id >= 2000 && id < 2016) {
    const tier = id - 2000;
    return <span className="shop-distinct-icon shop-category-art" role="img" aria-label={modes[tier][0]}><span>{tierArt[tier]}</span></span>;
  }
  if (id >= 1000 && id < 1240) {
    const product = id - 1000;
    const base = product % 15;
    const tier = Math.floor(product / 15);
    return <span className={`shop-distinct-icon ${tier ? "has-tier" : ""}`} role="img" aria-label={powers[product]?.[0] || "مساعدة"}><span className="shop-distinct-main">{powerArt[base]}</span>{tier > 0 && <small>{tierArt[tier]}</small>}</span>;
  }
  return <img draggable={false} className="icon" src={`/${id}.webp`} alt="" onError={(e) => { e.currentTarget.style.display = "none"; }} />;
}
const sleep = (n: number) => new Promise((r) => setTimeout(r, n));
export default function Round({
  level,
  p,
  update,
  go,
  exit,
  shop,
  covered,
  settings,
  premiumLevel = false,
  returnLevel = 1,
}: {
  settings: () => void;
  level: number;
  p: Player;
  update: (f: (a: Player) => Player) => void;
  go: (n: number) => void;
  exit: () => void;
  shop: () => void;
  covered: boolean;
  premiumLevel?: boolean;
  returnLevel?: number;
}) {
  const hasFeature=(feature:string)=>p.grants.some(g=>g.features.includes(feature)&&g.expiresAt>Date.now()&&(g.level===0||g.level===level));
  const [board, setBoard] = useState(() => fresh(level)),
    [selected, select] = useState(-1),
    [score, setScore] = useState(0),
    [time, setTime] = useState((level <= 10 ? 89 - (level - 1) : level <= 30 ? 78 - (level - 11) * (12 / 19) : level <= 60 ? 62 - (level - 31) * (12 / 29) : level <= 100 ? 47 - (level - 61) * (12 / 39) : [28, 24, 20][level - 101]) + (hasFeature("extraTime15")?15:0) + (hasFeature("extraTime30")?30:0) + (hasFeature("challengeMode")?-15:0) + (hasFeature("hardMode")?-25:0) + (hasFeature("relaxedMode")?30:0)),
    [count, countTo] = useState(3),
    [paused, pause] = useState(false),
    [busy, lock] = useState(false),
    [hit, mark] = useState<number[]>([]),
    [power, setPower] = useState(-1),
    [powerTier, setPowerTier] = useState(0),
    [effect, fx] = useState(""),
    [result, end] = useState(""),
    [hint, setHint] = useState<number[]>([]),
    [epoch, bump] = useState(0),
    [voiceLine, setVoiceLine] = useState(""),
    [extraLifeUsed, setExtraLifeUsed] = useState(false),
    [cinemaIntro, setCinemaIntro] = useState(premiumLevel),
    [pathChoice, setPathChoice] = useState<"storm" | "treasure" | null>(null),
    [phase, setPhase] = useState(0),
    [chargedColor, setChargedColor] = useState<number | null>(null),
    [secretProgress, setSecretProgress] = useState(0),
    [secretClaimed, setSecretClaimed] = useState(false),
    [cursedCells, setCursedCells] = useState<number[]>(() => [6, 20, 42].map((n, i) => (n + level * (i + 2)) % 49)),
    [iceCells, setIceCells] = useState<number[]>(() => [3, 17, 31, 45].map((n, i) => (n + level * (i + 3)) % 49)),
    [portalCells] = useState<number[]>(() => { const a=(level*7+5)%49; let b=(a+23)%49; if(b===a)b=(b+1)%49; return [a,b]; }),
    [guardianHp, setGuardianHp] = useState(level % 10 === 0 || level >= 101 ? 1500 + level * 8 : 0),
    [vaultProgress, setVaultProgress] = useState(0),
    [vaultCell] = useState((level * 11 + 8) % 49),
    [runeCell, setRuneCell] = useState((level * 13 + 2) % 49),
    [vaultOpened, setVaultOpened] = useState(false),
    [mineProgress, setMineProgress] = useState(0),
    [mineStage, setMineStage] = useState(0),
    [runeCount, setRuneCount] = useState(0),
    [runeBoostUntil, setRuneBoostUntil] = useState(0),
    [legendaryCharge, setLegendaryCharge] = useState(0),
    [legendaryReady, setLegendaryReady] = useState(false),
    [legendaryColor] = useState((level + 3) % (level < 6 ? 5 : 6)),
    [mirrorRow, setMirrorRow] = useState<number | null>(null),
    [crownPhase, setCrownPhase] = useState(0),
    [crownObjectiveProgress, setCrownObjectiveProgress] = useState(0);
  const drag = useRef([0, 0]);
  const phaseRef = useRef(0);
  useEffect(() => {
    if (!premiumLevel) { setCinemaIntro(false); return; }
    setCinemaIntro(true);
    if (p.sound) sound("win", level + 113);
    const timer = window.setTimeout(() => setCinemaIntro(false), 3200);
    return () => window.clearTimeout(timer);
  }, [level, premiumLevel]);
  const boostApplied = useRef(false);
  useEffect(() => { if (!boostApplied.current && hasFeature("startingBoosts")) { boostApplied.current = true; update(a => ({ ...a, inventory:a.inventory.map((v,i)=>i<3?v+1:v) })); } }, []);
  const baseGoal = Math.round((level <= 10 ? 600 + level * 30 + level * level * 0.22 : level <= 30 ? (600 + level * 30 + level * level * 0.22) * 1.2 : level <= 60 ? (600 + level * 30 + level * level * 0.22) * 1.5 : level <= 100 ? (600 + level * 30 + level * level * 0.22) * 1.9 : [16000, 21000, 27000][level - 101]) * (hasFeature("hardMode")?1.25:hasFeature("relaxedMode")?0.8:1));
  const goal = Math.round(baseGoal * (pathChoice === "treasure" ? 1.12 : pathChoice === "storm" ? 0.9 : 1)),
    reward = (2 + Math.floor(level / 30)) * (hasFeature("doubleCoins")?2:1) + (hasFeature("bonusCoins")?5:0) + (hasFeature("coinMagnet")?2:0) + (pathChoice === "treasure" ? 5 : pathChoice === "storm" ? 2 : 0),
    active = !paused && !covered && !result && !cinemaIntro && !!pathChoice;
  const focus = (level - 1) % (level < 6 ? 5 : 6);
  const play = (s: string, variant = level) => {
    if (p.sound) sound(s, variant);
  };
  function choosePath(choice: "storm" | "treasure") {
    setPathChoice(choice);
    setTime(t => Math.max(1, t + (choice === "storm" ? 10 : -5)));
    fx(choice === "storm" ? "اخترت مسار العاصفة: وقت إضافي وهدف أسرع!" : "اخترت مسار الكنز: هدف أعلى ومكافأة أكبر!");
  }
  useEffect(() => {
    if (!active) return;
    if (count) {
      play("click");
      const t = setTimeout(() => countTo(count - 1), 850);
      return () => clearTimeout(t);
    }
    const t = setInterval(() => setTime((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(t);
  }, [active, count]);
  useEffect(() => {
    if (!time && !busy && !result) {
      if (hasFeature("extraLives") && !extraLifeUsed) { setExtraLifeUsed(true); setTime(30); fx("فرصة نجاة إضافية +٣٠ ثانية"); }
      else { update((a) => ({ ...a, winStreak: 0 })); end("loss"); }
    }
  }, [time, busy, result, extraLifeUsed]);
  useEffect(() => {
    setHint([]);
    if (!active || busy || count) return;
    const t = setTimeout(() => setHint(move(board)), hasFeature("instantHint")?900:hasFeature("autoHint")?3000:6500);
    return () => clearTimeout(t);
  }, [board, busy, active, count, selected]);
  useEffect(() => {
    if (!active || count || busy) return;
    const timer = window.setInterval(() => {
      phaseRef.current += 1;
      const row = (level + phaseRef.current) % 7;
      const shift = phaseRef.current % 2 ? 1 : -1;
      setBoard(current => {
        const next = current.slice();
        const start = row * 7;
        const cells = current.slice(start, start + 7);
        const moved = shift > 0 ? [cells[6], ...cells.slice(0, 6)] : [...cells.slice(1), cells[0]];
        next.splice(start, 7, ...moved);
        return next;
      });
      setPhase(phaseRef.current);
      fx("تحوّل ميدان الجواهر!");
      window.setTimeout(() => fx(""), 900);
    }, 18000);
    return () => window.clearInterval(timer);
  }, [active, count, level, busy]);
  useEffect(() => {
    if (result !== "win") return;
    const grant = p.voiceTextsEnabled && hasFeature("voiceTexts");
    if (grant) {
      const lines = ["أحسنت! إنجاز رائع، واصل يا بطل!", "ممتاز! لقد تجاوزت هذا المستوى بنجاح!", "بطل المملكة! مهارتك تتحسن في كل مرحلة!", "رائع جدًا! استمر، فالمستوى القادم بانتظارك!"];
      const line = lines[(level - 1) % lines.length];
      setVoiceLine(line);
      if ("speechSynthesis" in window && "SpeechSynthesisUtterance" in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(line);
        utterance.lang = "ar-SA";
        utterance.rate = 0.92;
        window.speechSynthesis.speak(utterance);
      }
    } else setVoiceLine("");
    play("win", level);
    if (!p.effects && !hasFeature("victoryEffects")) return;
    // One bounded celebration burst prevents overlapping full-screen confetti canvases.
    confetti.reset();
    const t = window.setTimeout(() => {
      const legendary = level >= 101;
      confetti({
        particleCount: legendary ? 190 : 105 + (level % 5) * 12,
        startVelocity: legendary ? 42 : 27 + (level % 4) * 3,
        spread: legendary ? 360 : 245 + (level % 3) * 35,
        scalar: legendary ? 1.12 : 0.78 + (level % 3) * 0.12,
        ticks: legendary ? 150 : 88 + (level % 4) * 12,
        gravity: legendary ? 0.82 : 1.05,
        origin: { x: 0.5, y: 0.48 },
        disableForReducedMotion: true,
      });
    }, 0);
    const stop = window.setTimeout(() => confetti.reset(), 1500);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(stop);
      confetti.reset();
    };
  }, [result]);
  function win(skip = false) {
    update((a) => ({
      ...a,
      level: premiumLevel ? a.level : Math.max(a.level, Math.min(103, level + 1)),
      coins: a.coins + (skip ? 0 : reward),
      won: skip || a.won.includes(level) ? a.won : [...a.won, level],
      winStreak: skip ? 0 : (a.winStreak || 0) + 1,
      day: { ...a.day, wins: a.day.wins + (skip ? 0 : 1) },
    }));
    end(skip ? "skip" : "win");
  }
  async function resolve(a: number[], hits: number[], extra = 0, source = -1) {
    lock(true);
    select(-1);
    let combo = 0,
      total = extra,
      secretHits = 0,
      resonance = chargedColor,
      guardianRemaining = guardianHp,
      vaultProgressLocal = vaultProgress,
      vaultOpenedLocal = vaultOpened,
      mineProgressLocal = mineProgress,
      mineStageLocal = mineStage,
      legendaryChargeLocal = legendaryCharge,
      legendaryReadyLocal = legendaryReady,
      runeCellLocal = runeCell,
      crownPhaseLocal = crownPhase,
      crownObjectiveProgressLocal = crownObjectiveProgress;
    const secretColor = (level + 2) % (level < 6 ? 5 : 6);
    while (hits.length) {
      if (resonance !== null && hits.some(i => a[i] === resonance)) {
        const resonant = a.flatMap((v, i) => v === resonance ? [i] : []);
        hits = [...new Set([...hits, ...resonant])];
        resonance = null;
        fx("انفجار الجوهرة الرنانة!");
      } else if (resonance === null && hits.length >= 4) {
        resonance = a[hits[Math.floor(hits.length / 2)]];
        fx("تكوّنت جوهرة رنانة! طابق لونها لتفجير كل الجواهر المشابهة.");
      }
      secretHits += hits.filter(i => a[i] === secretColor).length;
      combo++;
      mark(hits);
      const points =
        (hits.length + hits.filter((i) => a[i] === focus).length) *
        10 *
        Math.min(hasFeature("comboBoost")?6:4, combo) *
        (Date.now() < runeBoostUntil ? 2 : 1) *
        (hasFeature("tripleScore")?3:hasFeature("doubleScore")?2:1);
      total += points;
      fx(combo > 1 ? `مذهل! × ${combo}  +${points}` : `+${points}`);
      play(combo === 1 && source >= 0 ? "power" : "match");
      await sleep(source >= 0 && combo === 1 ? 550 : 270);
      mark([]);
      const cleared = new Set(hits);
      const melted = iceCells.filter(cell => hits.some(h => Math.abs((h % 7) - (cell % 7)) + Math.abs(Math.floor(h / 7) - Math.floor(cell / 7)) <= 1));
      if (melted.length) {
        setIceCells(current => current.filter(cell => !melted.includes(cell)));
        fx("ذابت الجواهر الجليدية! ❄️");
      }
      const cursedCleared = cursedCells.filter(cell => cleared.has(cell));
      if (cursedCleared.length) {
        setCursedCells(current => current.filter(cell => !cleared.has(cell)));
        fx("طهّرت الجوهرة الملعونة وأوقفت انتشارها! ✨");
      }
      if (guardianRemaining > 0) {
        const damage = hits.length * 24 + combo * 35;
        guardianRemaining = Math.max(0, guardianRemaining - damage);
        setGuardianHp(guardianRemaining);
        if (guardianRemaining === 0) { total += 450; fx("سقط حارس المملكة! مكافأة +٤٥٠ 👑"); }
        else fx("ضربة للحارس! -" + damage + " صحة");
      }
      vaultProgressLocal += hits.length;
      if (!vaultOpenedLocal && vaultProgressLocal >= 14 && combo >= 2) {
        vaultOpenedLocal = true;
        setVaultOpened(true);
        total += 280;
        fx("فُتح الصندوق السري! كنز +٢٨٠ 💰");
      }
      setVaultProgress(vaultProgressLocal);
      mineProgressLocal += hits.length;
      if (mineStageLocal < 3 && mineProgressLocal >= 18) {
        mineProgressLocal -= 18;
        mineStageLocal += 1;
        setMineProgress(mineProgressLocal);
        setMineStage(mineStageLocal);
        total += 220 + (mineStageLocal - 1) * 100;
        fx("منجم الجواهر: اكتملت مرحلة التعدين! +" + (220 + (mineStageLocal - 1) * 100) + " ⛏️");
      } else setMineProgress(mineProgressLocal);
      if (combo >= 2 && hits.includes(runeCellLocal)) {
        runeCellLocal = (runeCellLocal + 17) % 49;
        setRuneCell(runeCellLocal);
        setRuneCount(current => {
          const next = current + 1;
          if (next >= 3) { setRuneBoostUntil(Date.now() + 10000); fx("اكتملت رموز المملكة! مضاعف نقاط لمدة ١٠ ثوانٍ ✨"); return 0; }
          fx("جمعت رمزًا من رموز المملكة! ᚱ");
          return next;
        });
      }
      if (level === 103 && crownPhaseLocal < 3) {
        const objectiveColor = [0, 2, 4][crownPhaseLocal];
        crownObjectiveProgressLocal += hits.filter(index => a[index] === objectiveColor).length;
        if (crownObjectiveProgressLocal >= 10) {
          crownPhaseLocal += 1;
          crownObjectiveProgressLocal = 0;
          setCrownPhase(crownPhaseLocal);
          setCrownObjectiveProgress(0);
          total += 350;
          fx(crownPhaseLocal === 3 ? "اكتملت مراحل التاج الثلاث! الطريق إلى العرش مفتوح 👑" : "اكتملت مرحلة من تحدي التاج! +٣٥٠ نقطة");
        } else setCrownObjectiveProgress(crownObjectiveProgressLocal);
      }
      if (!legendaryReadyLocal) {
        legendaryChargeLocal += hits.length;
        if (legendaryChargeLocal >= 20) {
          legendaryChargeLocal = 20;
          legendaryReadyLocal = true;
          setLegendaryCharge(20);
          setLegendaryReady(true);
          fx("الجوهرة الأسطورية اكتملت! اضغط جوهرة بلونها لإطلاق الانفجار 💎");
        } else setLegendaryCharge(legendaryChargeLocal);
      }
      a = fall(a, hits, level);
      const [portalA, portalB] = portalCells;
      [a[portalA], a[portalB]] = [a[portalB], a[portalA]];
      setBoard(a);
      bump((e) => e + 1);
      setScore(score + total);
      await sleep(240);
      hits = lines(a);
    }
    const nextSecretProgress = Math.min(9, secretProgress + secretHits);
    if (!secretClaimed && nextSecretProgress >= 9) {
      total += 350;
      setSecretClaimed(true);
      fx("اكتشفت سر المملكة! +٣٥٠ نقطة");
    }
    setSecretProgress(nextSecretProgress);
    setChargedColor(resonance);
    setScore(score + total);
    update((a) => ({ ...a, totalScore: (a.totalScore || 0) + total, day: { ...a.day, points: a.day.points + total } }));
    if (score + total >= goal && (level !== 103 || crownPhaseLocal >= 3)) win();
    else if (score + total >= goal && level === 103 && crownPhaseLocal < 3) fx("تحدي التاج: أكمل أهداف الجواهر الثلاثة قبل الفوز!");
    else if (!move(a).length) {
      fx("خلط الجواهر");
      await sleep(500);
      setBoard(fresh(level));
    }
    fx("");
    lock(false);
  }
  async function tap(j: number, i = selected) {
    if (busy || !active || count || !time) return;
    if (legendaryReady && board[j] === legendaryColor) {
      setLegendaryReady(false);
      setLegendaryCharge(0);
      const blast = board.flatMap((value, index) => value === legendaryColor ? [index] : []);
      fx("انفجار الجوهرة الأسطورية! 💥");
      void resolve(board, blast, 500);
      return;
    }
    if (iceCells.includes(j) || (i >= 0 && iceCells.includes(i))) {
      fx("هذه الجوهرة محبوسة بالجليد! طابق الجواهر المجاورة لتحريرها ❄️");
      select(-1);
      return;
    }
    if (
      i < 0 ||
      Math.abs((i % 7) - (j % 7)) +
        Math.abs(Math.floor(i / 7) - Math.floor(j / 7)) !==
        1
    ) {
      select(i === j ? -1 : j);
      play("click");
      return;
    }
    select(-1);
    lock(true);
    const b = swap(board, i, j);
    setBoard(b);
    await sleep(145);
    const h = lines(b);
    if (h.length) void resolve(b, h);
    else {
      setBoard(board);
      lock(false);
    }
  }
  function use(item: number) {
    if (busy || count || !active || !time) return;
    const id = item % 15,
      tier = Math.floor(item / 15);
    if (!p.inventory[item]) {
      shop();
      return;
    }
    // Every use consumes exactly one unit. The doublePower entitlement
    // doubles the power's effect; it must never make purchased stock infinite.
    update((a) => ({
      ...a,
      day: { ...a.day, uses: a.day.uses + 1 },
      inventory: a.inventory.map((v, i) =>
        i === item ? Math.max(0, v - 1) : v
      ),
    }));
    play("power", item + 1);
    setPower(id);
    setPowerTier(tier);
    const pos = selected < 0 ? 24 : selected;
    select(-1);
    if (id === 3) {
      win(true);
      return;
    }
    const sec = (tier === 1 ? 10 : 0) + (id === 2 ? 15 : id === 5 ? 30 : 0);
    if (sec) setTime((t) => t + sec);
    let extra = (id === 13 ? 500 : 0) + (tier === 2 ? 150 : 0);
    const hits = board.flatMap((v, i) => {
      const x = Math.abs((i % 7) - (pos % 7));
      const y = Math.abs(Math.floor(i / 7) - Math.floor(pos / 7));
      const color = [1, 0, 2, 3, 4][id - 6];
      const productHit =
        id === 0 ? y === 0 :
        id === 1 ? Math.max(x, y) <= 1 :
        id === 4 ? x === 0 :
        id === 11 ? x === 0 || y === 0 :
        id === 12 ? Math.max(x, y) <= 2 :
        id === 14 ? true :
        id >= 6 && id <= 10 ? v === color : false;
      const row = Math.floor(i / 7), col = i % 7;
      const tierHit = [
        false,
        x <= 1 && y <= 1 || (row === 0 || row === 6 || col === 0 || col === 6) && (x + y <= 5),
        x === y || x + y === 6,
        (row === 0 || row === 6) && (col === 0 || col === 6),
        x === y || x + y === 6,
        Math.max(x, y) <= 2,
        row === 0 || row === 6 || col === 0 || col === 6,
        row === 0 || row === 6,
        col === 0 || col === 6,
        v === 0 || v === 2,
        (row + col) % 2 === 0,
        x === 0 || y === 0,
        x === y || x + y === 6,
        (x === 1 && y === 2) || (x === 2 && y === 1) || (x === 1 && y === 1),
        Math.max(x, y) <= 2 || x === 0 || y === 0,
        x === y || x + y === 6 || x === 0,
      ][tier];
      const hitCell = productHit || tierHit;
      if (productHit && tierHit) extra += 12 + tier * 2;
      return hitCell ? [i] : [];
    });
    if (!hits.length) {
      fx([sec ? `+${sec} ثانية` : "", extra ? `+${extra} نقطة` : ""].join(" "));
      setTimeout(() => fx(""), 850);
      if (extra) {
        setScore(score + extra);
        update((a) => ({
          ...a,
          totalScore: (a.totalScore || 0) + extra,
          day: { ...a.day, points: a.day.points + extra },
        }));
        if (score + extra >= goal) win();
      }
      return;
    }
    void resolve(board, hits, extra, id);
  }
  useEffect(() => {
    if (!active || count || busy) return;
    const timer = window.setInterval(() => {
      setCursedCells(current => {
        if (!current.length || current.length >= 9) return current;
        const source = current[phaseRef.current % current.length];
        const candidates = [source - 1, source + 1, source - 7, source + 7].filter(n => n >= 0 && n < 49 && !(source % 7 === 0 && n === source - 1) && !(source % 7 === 6 && n === source + 1) && !current.includes(n));
        if (!candidates.length) return current;
        fx("انتشرت لعنة الجواهر! اكسر الجوهرة الملعونة قبل أن تتوسع ☠️");
        return [...current, candidates[(phaseRef.current + level) % candidates.length]];
      });
    }, 12000);
    return () => window.clearInterval(timer);
  }, [active, count, busy, level]);
  useEffect(() => {
    if (!active || count || busy) return;
    const timer = window.setInterval(() => {
      const row = (level * 3 + Math.floor(Date.now() / 25000)) % 7;
      setBoard(current => {
        const next = current.slice();
        const start = row * 7;
        next.splice(start, 7, ...current.slice(start, start + 7).reverse());
        return next;
      });
      setMirrorRow(row);
      fx("المرآة السحرية قلبت صف الجواهر! 🪞");
      window.setTimeout(() => { setMirrorRow(null); fx(""); }, 1100);
    }, 25000);
    return () => window.clearInterval(timer);
  }, [active, count, level, busy]);
  return (
    <main className={`round screen ${premiumLevel ? "vip-level-game" : ""}`}>
      {cinemaIntro && <div className="vip-entry-cinema" role="status" aria-label="مشهد دخول المستوى المميز"><div className="vip-entry-sky"/><div className="vip-entry-rays"/><div className="vip-entry-ring vip-entry-ring-one"/><div className="vip-entry-ring vip-entry-ring-two"/><div className="vip-entry-gem">{level>=101?["🌌","🐉","👑"][level-101]:"💎"}</div><div className="vip-entry-title"><small>تجربة النخبة • بوابة المستوى</small><strong>المستوى {level.toLocaleString("ar-SA")}</strong><span>تم فتح بوابتك الخاصة</span></div><div className="vip-entry-stars">✦　✧　✦　✧　✦</div></div>}
      <section className={`game pop world-theme-${Math.floor((level - 1) / 10)} level-variant-${level % 10} ${level >= 101 ? `special-level-${level}` : ""} ${p.photoTheme && p.photoThemeLevel === level && (hasFeature("photoTheme") || hasFeature("customTheme")) ? "photo-themed-level" : ""}`} style={{ "--level-hue": `${(level * 37) % 360}deg`, ...(p.photoTheme && p.photoThemeLevel === level && (hasFeature("photoTheme") || hasFeature("customTheme")) ? { backgroundImage: `linear-gradient(180deg,#09051dcc 0%,#09051d88 26%,#09051d66 65%,#09051dcc 100%),url("${p.photoTheme}")`, backgroundSize: "cover", backgroundPosition: "center", backgroundRepeat: "no-repeat" } : {}) } as React.CSSProperties}>
        {level >= 101 && <div className="special-level-aura" aria-hidden="true"><span>{level === 101 ? "🌌" : level === 102 ? "🐉" : "👑"}</span><b>{level === 101 ? "بوابة المجرّات" : level === 102 ? "عرين التنين" : "تاج الخلود"}</b></div>}
        <div className="flex items-center justify-between gap-2">
          <button
            className="orb"
            disabled={busy || !!count}
            onClick={() => pause(true)}
            aria-label="إيقاف"
          >
            <Pause fill="white" />
          </button>
          <div>
            {level >= 101 ? ["بوابة المجرّات","عرين التنين","تاج الخلود"][level - 101] : worlds[Math.floor((level - 1) / 10)]} • {level}
          </div>
          <span className="focusGem">
            <Icon id={8 + focus} />
            ×2
          </span>
          <strong className={`round-timer ${time < 15 ? "urgent" : ""}`} aria-label={`الوقت المتبقي ${time} ثانية`}>{time.toLocaleString("ar-SA")} ث</strong>
        </div>
        <div className="meter">
          <div style={{ width: Math.min(100, (score / goal) * 100) + "%" }} />
          <span dir="ltr">
            {score} / {goal}
          </span>
        </div>
        <div className="gem-quest-strip" aria-live="polite">
          <span>🌀 تحوّل الميدان: {phase}</span>
          <span className={secretClaimed ? "secret-found" : ""}>{secretClaimed ? "🔓 تم كشف سر المملكة" : `🔒 سر مخفي ${secretProgress}/9`}</span>
          {chargedColor !== null && <span className="resonance-ready">💠 جوهرة رنانة جاهزة</span>}
        </div>
        <div className="kingdom-mechanics-hud" aria-live="polite">
          {(level % 10 === 0 || level >= 101) && guardianHp > 0 && <span className="guardian-meter">🐉 الحارس <b>{guardianHp}</b></span>}
          <span className={vaultOpened ? "mechanic-done" : ""}>🗝️ {vaultOpened ? "الصندوق فُتح" : `الصندوق ${vaultProgress}/14`}</span>
          <span>⛏️ المنجم {mineStage}/3</span>
          <span>ᚱ الرموز {runeCount}/3</span>
          <span className={legendaryReady ? "mechanic-legendary-ready" : ""}>💎 الأسطورية {legendaryReady ? "جاهزة!" : `${legendaryCharge}/20`}</span>
          {mirrorRow !== null && <span>🪞 انعكاس الصف {mirrorRow + 1}</span>}
          {level === 103 && <span className="crown-challenge">👑 التاج {crownPhase}/3 • {["💚 اجمع الزمرد","❤️ اجمع الياقوت","💛 اجمع الذهب","اكتمل التحدي"][crownPhase]} {crownPhase < 3 ? `(${crownObjectiveProgress}/10)` : "✓"}</span>}
        </div>
        <div
          className={`board shape${level % 4} level-skin-${(level - 1) % 15}`}
          dir="ltr"
          style={{ borderColor: `hsl(${level * 31},90%,74%)`, ...(p.photoTheme && p.photoThemeLevel === level && (hasFeature("photoTheme") || hasFeature("customTheme")) ? { backgroundImage: `linear-gradient(145deg,#08051d99,#08051d66),url("${p.photoTheme}")`, backgroundSize: "cover", backgroundPosition: "center", backgroundRepeat: "no-repeat" } : {}) }}
        >
          {board.map((v, i) => (
            <button
              key={i}
              aria-label={`جوهرة ${v + 1}`}
              className={`${selected === i ? "selected" : ""} ${hint.includes(i) ? "hint" : ""} ${chargedColor === v ? "resonance-gem" : ""}`}
              onPointerDown={(e) => {
                drag.current = [e.clientX, e.clientY];
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerUp={(e) => {
                const x = e.clientX - drag.current[0],
                  y = e.clientY - drag.current[1];
                if (Math.max(Math.abs(x), Math.abs(y)) < 14) void tap(i);
                else {
                  const j =
                    i +
                    (Math.abs(x) > Math.abs(y)
                      ? Math.sign(x)
                      : 7 * Math.sign(y));
                  if (j >= 0 && j < 49) void tap(j, i);
                }
              }}
              onClick={(e) => {
                if (!e.detail) void tap(i);
              }}
            >
              <div key={epoch} className={hit.includes(i) ? "burst" : "drop"}>
                <Icon id={8 + v} />
                {chargedColor === v && <span className="resonance-mark" aria-label="جوهرة رنانة">✦</span>}
                {cursedCells.includes(i) && <span className="mechanic-cell-mark curse-mark" title="جوهرة ملعونة">☠</span>}
                {iceCells.includes(i) && <span className="mechanic-cell-mark ice-mark" title="جوهرة محبوسة بالجليد">❄</span>}
                {portalCells.includes(i) && <span className="mechanic-cell-mark portal-mark" title="بوابة ناقلة">🌀</span>}
                {i === vaultCell && !vaultOpened && <span className="mechanic-cell-mark vault-mark" title="صندوق سري">🔒</span>}
                {i === runeCell && <span className="mechanic-cell-mark rune-mark" title="رمز المملكة">ᚱ</span>}
                {legendaryReady && board[i] === legendaryColor && <span className="mechanic-cell-mark legendary-mark" title="الجوهرة الأسطورية">✦</span>}
              </div>
            </button>
          ))}
          {power >= 0 && (
            <div className={`power-cast power-cast-tier-${powerTier} power-cast-item-${power}`} key={`${powerTier}-${power}-${epoch}`} aria-hidden="true">
              <div className="power-cast-ring" />
              <Icon id={1000 + powerTier * 15 + power} />
              <strong>{modes[powerTier][0]}</strong>
              <small>{powers[powerTier * 15 + power][0]}</small>
            </div>
          )}
          {effect && (
            <b className="floating" key={effect}>
              {effect}
            </b>
          )}
          {hit.length > 0 && (power === 0 || power === 11) && (
            <div
              className="rocket"
              style={{
                top: `${(Math.floor(hit[Math.floor(hit.length / 2)] / 7) * 100) / 7}%`,
              }}
            >
              <Icon id={5} />
            </div>
          )}
        </div>
        <div className="boosts">
          {powers.map(
            ([label, , img], i) =>
              (i < 3 || p.inventory[i] > 0) && (
                <button
                  key={label}
                  title={label}
                  aria-label={label}
                  onClick={() => {
                    use(i);
                    setTimeout(() => setPower(-1), 1900);
                  }}
                >
                  <Icon id={img} />
                  {i >= 15 && (
                    <div className="mode">
                      <Icon id={modes[Math.floor(i / 15)][2]} />
                    </div>
                  )}
                  <small>{p.inventory[i].toLocaleString("ar-SA")}</small>
                </button>
              ),
          )}
          <button onClick={shop} disabled={busy || !!count} aria-label="المتجر">
            <ShoppingBag />
          </button>
        </div>
      </section>
      {!pathChoice && !result && (
        <div className="veil path-choice-veil">
          <div className="path-choice-panel" role="dialog" aria-modal="true" aria-label="اختر مسار المرحلة">
            <div className="path-choice-crown">👑</div>
            <h2>اختر مصير هذه المرحلة</h2>
            <p>كل طريق يغيّر قواعد التحدي والمكافأة. لا يمكنك التبديل بعد بدء اللعب.</p>
            <button className="path-choice-card storm-path" onClick={() => choosePath("storm")}>
              <span className="path-choice-icon">🌪️</span><span><b>مسار العاصفة</b><small>وقت إضافي 10 ثوانٍ • هدف نقاط أقل • مكافأة إضافية صغيرة</small></span><strong>اختيار</strong>
            </button>
            <button className="path-choice-card treasure-path" onClick={() => choosePath("treasure")}>
              <span className="path-choice-icon">💎</span><span><b>مسار الكنز</b><small>هدف أعلى 12٪ • وقت أقل 5 ثوانٍ • مكافأة أكبر</small></span><strong>اختيار</strong>
            </button>
          </div>
        </div>
      )}
      {!!count && pathChoice && (
        <div className="veil">
          <div key={count} className="count">
            {count}
          </div>
        </div>
      )}
      {(paused || result) && (
        <div className="veil">
          {result === "win" && (premiumLevel || p.effects || hasFeature("victoryEffects")) && (
            <div className={`victory-cinema victory-${worldMoods[level >= 101 ? level - 91 : Math.floor((level - 1) / 10)]} ${level >= 101 ? "victory-legendary" : ""} ${premiumLevel ? "vip-victory-scene" : ""}`} style={{ "--victory-hue": `${(level * 47) % 360}deg` } as React.CSSProperties} aria-hidden="true">
              <div className="victory-light" />
              <div className="victory-rune">{worldCrests[level >= 101 ? level - 91 : Math.floor((level - 1) / 10)]}</div>
              <div className="victory-orbit victory-orbit-one" />
              <div className="victory-orbit victory-orbit-two" />
              <div className="victory-particles">{range(level >= 101 ? 34 : 22).map(i => <i key={i} style={{ left: `${(i * 43 + 7) % 100}%`, top: `${(i * 29 + 5) % 100}%`, "--particle-delay": `${(i % 9) * -0.23}s` } as React.CSSProperties}>{["✦","◆","✧","●","✺"][i % 5]}</i>)}</div>
              <strong>{level >= 101 ? worldNames[level - 91] : worldNames[Math.floor((level - 1) / 10)]}</strong>
              <small>{level === 103 ? "تُوّجت أسطورة المملكة!" : level === 102 ? "قوة التنين أصبحت لك!" : level === 101 ? "فتحت بوابة المجرّات!" : ["انتصار الزمرد","كنز الماس","نبض القلوب","وهج الياقوت","مجد النجوم","ذهب الأبطال","سحر البلور","سر القمر","لمسة السحر","نصر العرش"][Math.floor((level - 1) / 10)]}</small>
            </div>
          )}
          {result === "win" && p.effects &&
            range(22).map((i) => (
              <i
                key={i}
                className="bubble"
                style={{
                  left: i * 4.6 + "%",
                  animationDelay: Math.random() * 2 + "s",
                }}
              />
            ))}
          <section className={`panel pop compact ${result === "win" ? "victory-panel" : ""}`}>
            {result === "win" ? <span className="victory-panel-crest">{worldCrests[level >= 101 ? level - 91 : Math.floor((level - 1) / 10)]}</span> : <Icon id={paused ? 15 : result === "loss" ? 7 : 14} />}
            <h2>
              {paused
                ? "استراحة"
                : result === "loss"
                  ? "انتهى الوقت"
                  : result === "skip"
                    ? "تم تخطي المستوى"
                    : level === 103
                      ? "أنت بطل المملكة!"
                      : "فوز رائع!"}
            </h2>
            {result === "win" && <p className="victory-level-tag">✦ المستوى {level.toLocaleString("ar-SA")} • {worldNames[level >= 101 ? level - 91 : Math.floor((level - 1) / 10)]} ✦</p>}
            {voiceLine && result === "win" && <p className="coach-line">{voiceLine}</p>}
            <p>
              المستوى {level} • {score} نقطة
            </p>
            {result === "win" && (
              <div className="reward">
                <Icon id={4} /> +{reward}
                {p.effects &&
                  range(9).map((i) => (
                    <span
                      key={i}
                      style={{
                        left: 4 + 11 * i + "%",
                        animationDelay: i * 0.17 + "s",
                      }}
                    >
                      <Icon id={4} />
                    </span>
                  ))}
              </div>
            )}
            <button
              className="action green"
              onClick={() =>
                paused
                  ? pause(false)
                  : result === "win" && premiumLevel
                    ? go(returnLevel)
                    : result === "win" && level >= 103
                      ? exit()
                      : go(result === "loss" || level === 100 ? level : level + 1)
              }
            >
              {paused ? (
                <>
                  <Play />
                  متابعة
                </>
              ) : result === "win" && premiumLevel ? (
                <>العودة إلى مسارك الأساسي <ArrowLeft /></>
              ) : result === "win" && level >= 103 ? (
                <>
                  <House />
                  العودة إلى المملكة
                </>
              ) : result === "loss" || level === 100 ? (
                "العب مجددًا"
              ) : (
                <>
                  المستوى التالي <ArrowLeft />
                </>
              )}
            </button>
            {result === "loss" && hasFeature("freeRetry") && (
              <button className="action violet" onClick={() => { setTime(45); setExtraLifeUsed(true); end(""); }}>
                محاولة إضافية
              </button>
            )}
            {(paused || result === "loss") && hasFeature("freeSkip") && (
              <button className="action violet" onClick={() => win(true)}>تخطي هذا المستوى مجانًا</button>
            )}
            {paused && (
              <button className="plain" onClick={settings}>
                <Settings /> الإعدادات والموسيقى
              </button>
            )}
            <button className="action violet" onClick={exit}>
              <House /> الرئيسية
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
