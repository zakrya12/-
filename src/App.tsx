import { useEffect, useState, useRef, type ReactNode } from "react";
import {
  Settings,
  Volume2,
  VolumeX,
  Plus,
  Play,
  X,
  ArrowRight,
  Lock,
  Check,
  Shuffle,
  Upload,
  MessageCircle,
  Music,
  Pause,
  Star,
  Copy,
  ChevronLeft,
  Trophy,
  Award,
  Target,
  Users,
} from "lucide-react";
import {
  range,
  modes,
  powers,
  load,
  today,
  daily,
  sound,
  worlds,
  type Player,
} from "./game";
import Round, { Icon } from "./Round";
const titles: Record<string, string> = {
  profile: "ملف اللاعب",
  shop: "متجر المملكة",
  maps: "خريطة المستويات",
  help: "كيف تلعب؟",
  gift: "المكافأة اليومية",
  tasks: "المهام اليومية",
  settings: "الإعدادات",
  admin: "لوحة الإدارة",
  unlock: "موسيقى اللاعب",
  about: "عن اللعبة",
  achievements: "إنجازات اللاعب",
  ranking: "سجل الأبطال",
};

function Contact() {
  return (
    <a
      className="action green contact"
      href="https://wa.me/966530010935"
      target="_blank"
      rel="noreferrer"
    >
      <MessageCircle /> تواصل عبر واتساب
    </a>
  );
}
function Coin({ children }: { children: ReactNode }) {
  return (
    <span className="coin">
      <Icon id={4} />
      {children}
    </span>
  );
}
export default function App() {
  const [p, setP] = useState(load),
    [page, open] = useState(""),
    [level, levelTo] = useState(0),
    [key, restart] = useState(0),
    [tab, showTab] = useState(0),
    [pack, choosePack] = useState(0),
    [msg, notify] = useState(""),
    [name, rename] = useState(p.name),
    [face, photo] = useState(p.face),
    [pending, next] = useState(0),
    [code, setCode] = useState(""),
    [track, setTrack] = useState(""),
    [playing, setPlaying] = useState(false),
    [buy, confirm] = useState(-1),
    [leaders, setLeaders] = useState<Array<{display_name:string; avatar_url?:string|null; best_level:number; total_score:number}>>([]),
    [leaderState, setLeaderState] = useState<"idle"|"loading"|"live"|"offline">("idle");
  const timer = useRef(0),
    clicks = useRef(0),
    audio = useRef<HTMLAudioElement>(null);
  const update = (fn: (a: Player) => Player) =>
    setP((a) => fn(a.day.date === today() ? a : { ...a, day: daily() }));
  const change = (patch: Partial<Player>) =>
    update((a) => ({ ...a, ...patch }));
  function toast(s: string) {
    notify(s);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => notify(""), 2600);
  }
  useEffect(() => {
    localStorage.setItem("kingdom", JSON.stringify(p));
  }, [p]);
  useEffect(() => {
    function refresh() {
      setP((a) => (a.day.date === today() ? a : { ...a, day: daily() }));
    }
    refresh();
    const t = setInterval(refresh, 10000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (page === "maps")
      document.querySelector(".current")?.scrollIntoView({ block: "center" });
  }, [page]);
  useEffect(() => {
    if (page !== "ranking") return;
    let active = true;
    setLeaderState("loading");
    const controller = new AbortController();
    fetch("/api/leaderboard", { headers: { Accept: "application/json" }, signal: controller.signal })
      .then(async (r) => { if (!r.ok) throw new Error("offline"); return r.json(); })
      .then((data) => { if (active) { setLeaders(Array.isArray(data.players) ? data.players : []); setLeaderState("live"); } })
      .catch(() => { if (active) setLeaderState("offline"); });
    return () => { active = false; controller.abort(); };
  }, [page]);
  function menu(s: string) {
    open(s);
    confirm(-1);
    showTab(0);
    setCode("");
    if (s === "profile") {
      rename(p.name);
      photo(p.face);
    }
    if (s !== "profile") next(0);
  }
  function back() {
    menu(page === "unlock" ? "settings" : "");
  }
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (e.key === "Escape" && page) back();
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  });
  function start(n: number, ready = false) {
    if (!p.name && !ready) {
      menu("profile");
      next(n);
      return;
    }
    menu("");
    levelTo(n);
    restart((k) => k + 1);
  }
  function picture(file?: File) {
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 240;
      const w = Math.min(img.width, img.height);
      canvas
        .getContext("2d")!
        .drawImage(
          img,
          (img.width - w) / 2,
          (img.height - w) / 2,
          w,
          w,
          0,
          0,
          240,
          240,
        );
      photo(canvas.toDataURL("image/jpeg", 0.85));
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => toast("تعذر قراءة الصورة");
    img.src = URL.createObjectURL(file);
  }
  function redeem() {
    toast("الشحن الآمن غير مفعّل بعد. لن نقبل رموزًا محلية قابلة للتزوير.");
  }
  function purchase() {
    const n = 1,
      price = powers[buy][3];
    if (price > p.coins) {
      toast("رصيدك غير كافٍ");
      return;
    }
    change({
      coins: p.coins - price,
      inventory: p.inventory.map((v, i) => v + (i === buy ? n : 0)),
    });
    confirm(-1);
    toast("أضيفت المساعدة إلى حقيبتك");
    if (p.sound) sound("power");
  }
  const tasks: [string, number, number, number][] = [
    ["اجمع ١٠٠٠ نقطة", p.day.points, 1000, 2],
    ["اربح ٣ جولات", p.day.wins, 3, 3],
    ["استخدم مساعدة", p.day.uses, 1, 1],
  ];
  const side = (id: number, label: string, s: string, badge = false) => (
    <button className="shortcut" onClick={() => menu(s)}>
      <Icon id={id} />
      {badge && <b>!</b>}
      <span>{label}</span>
    </button>
  );
  const shopPage = (
    <>
      <div className="shophead">
        <Coin>{p.coins}</Coin>
        <div className="tabs">
          {["المنتجات", "رمز الشحن", "واتساب"].map((s, i) => (
            <button
              key={s}
              className={tab === i ? "on" : ""}
              onClick={() => {
                showTab(i);
                confirm(-1);
              }}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      {tab === 0 ? (
        buy < 0 ? (
          <>
            <div className="quantity">
              ١٥٠ منتجًا{" "}
              <select
                value={pack}
                onChange={(e) => choosePack(+e.target.value)}
              >
                {modes.map(([n], i) => (
                  <option key={n} value={i}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div className="products">
              {powers.map(
                ([title, desc, img, price], i) =>
                  Math.floor(i / 15) === pack && (
                    <button key={i} onClick={() => confirm(i)}>
                      <Icon id={img} />
                      {pack > 0 && (
                        <div className="mode">
                          <Icon id={modes[pack][2]} />
                        </div>
                      )}
                      <strong>{title}</strong>
                      <small>{desc}</small>
                      <Coin>{price}</Coin>
                    </button>
                  ),
              )}
            </div>
          </>
        ) : (
          <div className="purchase">
            <Icon id={powers[buy][2]} />
            <h3>{powers[buy][0]}</h3>
            <p>
              {powers[buy][1]} • لديك {p.inventory[buy]}
            </p>
            <button className="action green" onClick={purchase}>
              شراء <Coin>{powers[buy][3]}</Coin>
            </button>
            <button className="plain" onClick={() => confirm(-1)}>
              رجوع للمنتجات
            </button>
          </div>
        )
      ) : tab === 1 ? (
        <>
          <p>أدخل الرمز الذي حصلت عليه من الإدارة</p>
          <input
            dir="ltr"
            placeholder="رمز الشحن"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <button className="action green" onClick={redeem}>
            تفعيل الرمز
          </button>
        </>
      ) : (
        <>
          <p>لشحن العملات أو تفعيل المميزات، تواصل مع إدارة اللعبة.</p>
          <p dir="ltr">+966 53 001 0935</p>
          <Contact />
        </>
      )}
    </>
  );
  const content: Record<string, ReactNode> = {
    shop: shopPage,
    profile: (
      <>
        {!p.name && <p>أهلًا بك في مملكة الجواهر! اختر اسمك وصورتك</p>}
        <img className="portrait" src={face} alt="صورة اللاعب" />
        <div className="faces">
          {range(4).map((i) => (
            <button key={i} onClick={() => photo(`/a${i}.webp`)}>
              <img src={`/a${i}.webp`} alt={`شخصية ${i + 1}`} />
            </button>
          ))}
          <button
            aria-label="عشوائي"
            onClick={() => {
              const options = range(4)
                .map((i) => `/a${i}.webp`)
                .filter((v) => v !== face);
              photo(options[Math.floor(Math.random() * options.length)]);
            }}
          >
            <Shuffle />
          </button>
          <label aria-label="رفع صورة">
            <Upload />
            <input
              hidden
              type="file"
              accept="image/*"
              onChange={(e) => picture(e.target.files?.[0])}
            />
          </label>
        </div>
        <input
          placeholder="اسم اللاعب"
          maxLength={18}
          value={name}
          onChange={(e) => rename(e.target.value)}
        />
        <button
          className="action green"
          onClick={() => {
            if (!name.trim()) return toast("أدخل اسمك أولًا");
            change({ name: name.trim(), face });
            if (pending) start(pending, true);
            else back();
            toast(`مرحبًا ${name.trim()}!`);
          }}
        >
          <Check /> حفظ {pending ? "وبدء اللعب" : ""}
        </button>
        {p.name && (
          <p>
            المستوى {p.level} • {p.won.length} انتصار مختلف
          </p>
        )}
      </>
    ),
    maps: (
      <div className="path">
        {range(100).map((i) => (
          <div key={i}>
            {i % 10 !== 9 && (
              <svg
                className="link"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                <line
                  x1={50 - Math.sin(i * 1.05) * 24}
                  x2={50 - Math.sin((i + 1) * 1.05) * 24}
                  y1="0"
                  y2="100"
                  stroke="#ffd871"
                  strokeWidth="6"
                  strokeDasharray="6 6"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            )}
            {i % 10 === 0 && (
              <h3>
                <Icon id={8 + ((i / 10) % 7)} />
                {worlds[i / 10]}
              </h3>
            )}
            <button
              style={{ marginInlineStart: `${Math.sin(i * 1.05) * 48}%` }}
              disabled={i >= p.level}
              className={`${i + 1 === p.level ? "current" : ""} ${p.won.includes(i + 1) ? "won" : ""}`}
              onClick={() => start(i + 1)}
            >
              {i + 1}
              {i >= p.level ? (
                <Lock />
              ) : p.won.includes(i + 1) ? (
                <Star fill="gold" />
              ) : null}
            </button>
          </div>
        ))}
      </div>
    ),
    gift: (
      <>
        <Icon id={0} />
        <h3>{p.day.gift ? "استلمت هديتك اليوم" : "هدية اليوم"}</h3>
        <Coin>٣ عملات</Coin>
        <button
          disabled={p.day.gift}
          className="action green"
          onClick={() => {
            change({ coins: p.coins + 3, day: { ...p.day, gift: true } });
            if (p.sound) sound("power");
            toast("أضيفت ٣ عملات إلى رصيدك");
          }}
        >
          {p.day.gift ? "عُد غدًا" : "استلام الهدية"}
        </button>
      </>
    ),
    tasks: (
      <>
        {tasks.map(([label, n, target, prize], i) => (
          <div className="row" key={i}>
            <div>
              {label}
              <small dir="ltr">
                {Math.min(n, target)} / {target}
              </small>
            </div>
            <button
              className="mini"
              disabled={n < target || p.day.claimed.includes(i)}
              onClick={() => {
                change({
                  coins: p.coins + prize,
                  day: { ...p.day, claimed: [...p.day.claimed, i] },
                });
                toast("تم استلام المكافأة");
              }}
            >
              {p.day.claimed.includes(i) ? <Check /> : <Coin>{prize}</Coin>}
            </button>
          </div>
        ))}
        <p>تتجدد المهام عند منتصف الليل</p>
      </>
    ),
    help: (
      <>
        <div className="demo">
          {range(3).map((i) => (
            <Icon key={i} id={9} />
          ))}
        </div>
        <p>
          اسحب جوهرة نحو جارتها أو انقر عليهما بالتتابع. طابق ٣ جواهر أو أكثر
          أفقيًا أو عموديًا قبل انتهاء الوقت.
        </p>
        <p>
          كل جوهرة تمنحك ١٠ نقاط. الجوهرة المميزة أعلى اللوحة تمنح ضعف النقاط.
          المطابقات المتتالية تضاعف النقاط حتى ٤ مرات! أكمل الهدف لتحصل على
          العملات وتفتح المستوى التالي.
        </p>
        <p>
          حدّد جوهرة ثم اضغط على المساعدة لاستهدافها. لديك في البداية صاروخ
          وقنبلة ووقت إضافي. يمكنك شراء المزيد من المتجر.
        </p>
        <button className="action green" onClick={() => start(p.level)}>
          العب الآن
        </button>
      </>
    ),
    settings: (
      <>
        <button className="row" onClick={() => change({ sound: !p.sound })}>
          المؤثرات الصوتية <span>{p.sound ? "مفعّلة" : "متوقفة"}</span>
        </button>
        <button className="row" onClick={() => change({ effects: !p.effects })}>
          احتفالات الفوز <span>{p.effects ? "مفعّلة" : "متوقفة"}</span>
        </button>
        {p.music ? (
          <>
            <label className="row">
              رفع موسيقى <Upload />
              <input
                type="file"
                hidden
                accept="audio/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    if (track) URL.revokeObjectURL(track);
                    setTrack(URL.createObjectURL(f));
                  }
                }}
              />
            </label>
            {track && (
              <button
                className="row"
                onClick={() =>
                  playing ? audio.current?.pause() : void audio.current?.play()
                }
              >
                الموسيقى {playing ? <Pause /> : <Play />}
              </button>
            )}
          </>
        ) : (
          <button className="row" onClick={() => menu("unlock")}>
            <Music /> رفع موسيقى <Lock />
          </button>
        )}
        <button className="row" onClick={() => menu("about")}>
          عن اللعبة <ChevronLeft />
        </button>
      </>
    ),
    unlock: (
      <>
        <p>
          هذه الميزة مغلقة. تواصل مع الإدارة لتفعيل رفع الموسيقى والاستماع إليها
          أثناء الجولات.
        </p>
        <Contact />
      </>
    ),
    about: (
      <>
        <img className="miniLogo" src="/logo.webp" alt="مملكة الجواهر" />
        <p>مغامرة مطابقة عبر ١٠٠ مستوى</p>
        <button
          className="plain"
          onClick={() => {
            if (++clicks.current >= 5) {
              clicks.current = 0;
              menu("admin");
            }
          }}
        >
          جميع الحقوق محفوظة للمطور زكريا ياسين ©
        </button>
        <Contact />
      </>
    ),
    admin: (
      <>
        <div className="demo"><Lock /></div>
        <h3>لوحة الإدارة محمية</h3>
        <p>تم تعطيل الدخول المحلي وتوليد رموز الشحن من المتصفح؛ لأن ذلك لا يوفر حماية حقيقية ويمكن التلاعب به.</p>
        <p>تفعيل الإدارة والشحن يتطلب خادمًا موثوقًا مع تسجيل دخول وصلاحيات وتخزين آمن للرموز وسجل للعمليات.</p>
        <p className="notice">لا توجد حاليًا لوحة إدارة أو عمليات شحن حقيقية متصلة بالخادم.</p>
      </>
    ),
    achievements: (
      <>
        <div className="demo"><Trophy /></div>
        <h3>رحلتك في المملكة</h3>
        <div className="row"><span>المستوى الحالي</span><b>{p.level} / 100</b></div>
        <div className="row"><span>المستويات التي فزت بها</span><b>{p.won.length}</b></div>
        <div className="row"><span>رصيد العملات</span><Coin>{p.coins}</Coin></div>
        {[
          ["البداية الأولى", "ابدأ اللعب وافتح المستوى الأول", p.level > 1, 1],
          ["صائد الجواهر", "أكمل 5 مستويات", p.won.length >= 5, 5],
          ["بطل المملكة", "أكمل 25 مستوى", p.won.length >= 25, 25],
          ["أسطورة الجواهر", "أكمل 100 مستوى", p.won.length >= 100, 100],
        ].map(([title, desc, done], i) => (
          <div className="row" key={i}>
            <div><b>{title}</b><small>{desc}</small></div>
            <span>{done ? "🏆 مكتمل" : "🔒 غير مكتمل"}</span>
          </div>
        ))}
      </>
    ),
    ranking: (
      <>
        <div className="demo"><Users /></div>
        <h3>أبطال مملكة الجواهر</h3>
        <div className="row"><span>حالة الترتيب العالمي</span><b>{leaderState === "live" ? "متصل" : leaderState === "loading" ? "جارٍ الاتصال…" : "غير مفعّل"}</b></div>
        {leaderState === "live" ? (
          leaders.length ? leaders.map((player, i) => (
            <div className="row" key={`${player.display_name}-${i}`}>
              <div><b>#{i + 1}　{player.display_name}</b><small>المستوى {player.best_level} · النقاط {player.total_score}</small></div>
              <Trophy />
            </div>
          )) : <p>لا يوجد لاعبون في الترتيب حتى الآن. كن أول بطل!</p>
        ) : (
          <>
            <div className="notice">تعذر تحميل الترتيب العالمي. تحقق من اتصال الخادم وإعداد قاعدة البيانات ثم أعد المحاولة. تقدمك المحلي محفوظ على جهازك ولن يتأثر.</div>
            <button className="action green" onClick={() => { setLeaderState("loading"); fetch("/api/leaderboard", { headers: { Accept: "application/json" } }).then(async r => { if (!r.ok) throw new Error("offline"); return r.json(); }).then(data => { setLeaders(Array.isArray(data.players) ? data.players : []); setLeaderState("live"); }).catch(() => setLeaderState("offline")); }}>إعادة المحاولة</button>
          </>
        )}
        <h3>إحصائياتك على هذا الجهاز</h3>
        <div className="row"><span>المستوى</span><b>{p.level}</b></div>
        <div className="row"><span>المستويات المكتملة</span><b>{p.won.length}</b></div>
        <div className="row"><span>العملات</span><Coin>{p.coins}</Coin></div>
      </>
    ),
  };
  return (
    <div
      className="app"
      onClickCapture={(e) => {
        if (
          p.sound &&
          (e.target as HTMLElement).closest("button:not(.board button)")
        )
          sound();
      }}
    >
      <audio
        ref={audio}
        src={track || undefined}
        autoPlay
        loop
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => toast("تعذر تشغيل الملف")}
      />
      <div
        className="world"
        style={{
          filter: level
            ? `hue-rotate(${Math.floor((level - 1) / 10) * 29}deg)`
            : "",
        }}
      />
      {!level ? (
        <main className="screen home">
          <header>
            <button className="playerButton" onClick={() => menu("profile")}>
              <img src={p.face} alt="" />
              <span>
                {p.name || "لاعب جديد"}
                <small>المستوى {p.level}</small>
              </span>
            </button>
            <div className="tools" dir="ltr">
              <button
                className="orb"
                aria-label="الإعدادات"
                onClick={() => menu("settings")}
              >
                <Settings />
              </button>
              <button
                className="orb"
                aria-label="الصوت"
                onClick={() => change({ sound: !p.sound })}
              >
                {p.sound ? <Volume2 /> : <VolumeX />}
              </button>
              <button className="balance" onClick={() => menu("shop")}>
                <Icon id={4} />
                {p.coins}
                <b>
                  <Plus />
                </b>
              </button>
            </div>
          </header>
          <div className="side right">
            {side(0, "هدية يومية", "gift", !p.day.gift)}
            {side(
              1,
              "المهام",
              "tasks",
              tasks.some(([, n, t], i) => n >= t && !p.day.claimed.includes(i)),
            )}
          </div>
          <div className="side left">
            {side(2, "المتجر", "shop")}
            {side(3, "كيف تلعب؟", "help")}
          </div>
          <div className="hero">
            <div className="logo">
              <img src="/logo.webp" alt="مملكة الجواهر" />
              {range(5).map((i) => (
                <i key={i}>✦</i>
              ))}
            </div>
            <button
              className="action green play"
              onClick={() => start(p.level)}
            >
              العب الآن <Play fill="white" />
            </button>
            <button className="action violet map" onClick={() => menu("maps")}>
              <Icon id={15} /> خريطة المستويات
            </button>
            <div className="home-extras">
              <button className="action violet" onClick={() => menu("achievements")}><Award /> إنجازاتي</button>
              <button className="action violet" onClick={() => menu("ranking")}><Trophy /> سجل الأبطال</button>
            </div>
          </div>
          <footer>
            <button onClick={() => menu("about")}>
              ✦　تطوير زكريا ياسين　✦
            </button>
          </footer>
        </main>
      ) : (
        <Round
          settings={() => menu("settings")}
          key={key}
          level={level}
          p={p}
          update={update}
          go={(n) => start(n)}
          exit={() => levelTo(0)}
          shop={() => menu("shop")}
          covered={!!page}
        />
      )}
      {!!page && (
        <div
          className="veil"
          onClick={(e) => {
            if (e.target === e.currentTarget) back();
          }}
        >
          <section
            role="dialog"
            aria-label={titles[page]}
            className={`panel pop ${page}`}
          >
            <div className="heading">
              <button className="orb" aria-label="رجوع" onClick={back}>
                {page === "maps" ? <ArrowRight /> : <X />}
              </button>
              <h2>{titles[page]}</h2>
            </div>
            <div className="inside">{content[page]}</div>
          </section>
        </div>
      )}
      {msg && (
        <div key={msg} className="toast pop">
          {msg}
        </div>
      )}
    </div>
  );
}
