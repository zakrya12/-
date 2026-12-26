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
  ChevronLeft,
  Trophy,
  Award,
  Target,
  Users,
  Bell,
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
  themes,
} from "./game";
import Round, { Icon } from "./Round";
import ProfileStudio from "./ProfileStudio";
const KINGDOM_API_URL = "https://qcaruxtvelvbbtcfxduo.supabase.co/functions/v1/kingdom-api";
const KINGDOM_PUBLIC_KEY = "sb_publishable_sAf50i-nUMVjrvpTm19srg_a4C8H7ca";
const featureCatalog: [string,string][] = [
["photoTheme","ثيم صورة داخل المستوى"],["voiceTexts","العبارات الصوتية والتشجيعية"],["music","رفع الموسيقى"],["doubleCoins","مضاعفة عملات الفوز"],["bonusCoins","٥ عملات إضافية عند الفوز"],["extraTime15","١٥ ثانية إضافية"],["extraTime30","٣٠ ثانية إضافية"],["doubleScore","مضاعفة النقاط"],["tripleScore","ثلاثة أضعاف النقاط"],["autoHint","تلميح تلقائي أسرع"],["instantHint","تلميح فوري"],["freeRetry","محاولة إضافية"],["freeSkip","تخطي مستوى مجاني"],["startingBoosts","حزمة مساعدات بداية"],["doublePower","استخدام المساعدة دون استهلاك"],["discountShop","خصم ٥٠٪ في المتجر"],["themeEmerald","ثيم زمرد الغابة"],["themeIce","ثيم الماس الجليدي"],["themeRuby","ثيم الياقوت"],["themeGold","ثيم الشمس الذهبية"],["themeSpace","ثيم الفضاء"],["victoryEffects","مؤثرات الفوز المميزة"],["extraDailyGift","مكافأة يومية مضاعفة"],["doubleTaskRewards","مضاعفة مكافآت المهام"],["vipBadge","شارة VIP"],["profileFrame","إطار ملف شخصي"],["avatarPack","حزمة شخصيات إضافية"],["customTheme","خلفية مخصصة"],["unlockAllWorlds","فتح جميع العوالم"],["challengeMode","وضع التحدي"],["hardMode","الوضع الصعب"],["relaxedMode","الوضع الهادئ"],["extraLives","فرصة نجاة إضافية"],["comboBoost","مضاعف كومبو أعلى"],["coinMagnet","مكافأة عملات مغناطيسية"]
];
function kingdomPlayerId(){let id=localStorage.getItem("kingdom_player_id");if(!id){id=typeof crypto!=="undefined"&&"randomUUID" in crypto?crypto.randomUUID():"player-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2);localStorage.setItem("kingdom_player_id",id);}return id;}
async function kingdomApi(payload:Record<string,unknown>,adminKey=""){const response=await fetch(KINGDOM_API_URL,{method:"POST",headers:{apikey:KINGDOM_PUBLIC_KEY,"content-type":"application/json",...(adminKey?{"x-admin-key":adminKey}:{})},body:JSON.stringify(payload)});const data=await response.json();if(!response.ok)throw new Error(data.message||"تعذر تنفيذ الطلب");return data;}
type Announcement = { id: string; title: string; message: string; category?: string; date?: string; level?: number; world?: string; target?: "maps" | "shop" | "level-shop" | "player-profile"; whatsappUrl?: string; };
type PublicPlayerProfile = { display_id:string; display_name:string; avatar_url?:string|null; best_level:number; total_score:number; wins:number; games_played:number; active_frame_key?:string|null; active_background_key?:string|null; active_name_frame_key?:string|null; };
const titles: Record<string, string> = {
  notifications: "مركز إشعارات المملكة",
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
  wheel: "عجلة الحظ اليومية",
  weekly: "تحدي الأسبوع",
  cosmetics: "متجر المظاهر",
  friends: "الأصدقاء والتحديات",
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
  const [showIntro, setShowIntro] = useState(true);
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
    [leaderState, setLeaderState] = useState<"idle"|"loading"|"live"|"offline">("idle"),
    [friendSearchId, setFriendSearchId] = useState(""),
    [friendSearchLoading, setFriendSearchLoading] = useState(false),
    [friendSearchMessage, setFriendSearchMessage] = useState(""),
    [friendSearchResult, setFriendSearchResult] = useState<PublicPlayerProfile|null>(null),
    [friendProfiles, setFriendProfiles] = useState<PublicPlayerProfile[]>([]),
    [friendsLoading, setFriendsLoading] = useState(false),
    [friendActionBusy, setFriendActionBusy] = useState(""),
    [selectedFriend, setSelectedFriend] = useState<PublicPlayerProfile|null>(null),
    [coinAdminKey, setCoinAdminKey] = useState(""),
    [featureAdminKey, setFeatureAdminKey] = useState(""),
    [adminDays, setAdminDays] = useState("7"),
    [adminLevel, setAdminLevel] = useState("0"),
    [adminFeatures, setAdminFeatures] = useState<string[]>(["photoTheme","voiceTexts"]),
    [adminCodeType, setAdminCodeType] = useState<"coin_topup"|"feature_bundle">("feature_bundle"),
    [adminCoins, setAdminCoins] = useState("100"),
    [gameSettings, setGameSettings] = useState({game_open:true,shop_open:true,levels_open:true,worlds_open:true,max_unlocked_level:103,locked_levels:[] as number[],locked_worlds:[] as number[],maintenance_message:"اللعبة متوقفة مؤقتًا للصيانة. نعود قريبًا!"}),
    [generatedCode, setGeneratedCode] = useState(""),
    [activationNotice, setActivationNotice] = useState<any>(null),
    [announcements, setAnnouncements] = useState<Announcement[]>([]),
    [readAnnouncementIds, setReadAnnouncementIds] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem("kingdom_read_announcements") || "[]"); } catch { return []; } }),
    [deletedAnnouncementIds, setDeletedAnnouncementIds] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem("kingdom_deleted_announcements") || "[]"); } catch { return []; } }),
    [notificationFilter, setNotificationFilter] = useState<"all"|"unread">("all"),
    [notificationPrefs, setNotificationPrefs] = useState<{enabled:boolean;sound:boolean}>(() => { try { const saved=localStorage.getItem("kingdom_notification_prefs"); return saved ? JSON.parse(saved) : {enabled:false,sound:true}; } catch { return {enabled:false,sound:true}; } }),
    [showNotificationSetup, setShowNotificationSetup] = useState(() => localStorage.getItem("kingdom_notification_prefs") === null),
    [clockNow, setClockNow] = useState(Date.now()),
    [loginStreak, setLoginStreak] = useState(() => { try { return JSON.parse(localStorage.getItem("kingdom_login_streak") || '{"count":0,"last":""}'); } catch { return {count:0,last:""}; } }),
    [wheelPrize, setWheelPrize] = useState<number | null>(null),
    [wheelSpinning, setWheelSpinning] = useState(false),
    [wheelRotation, setWheelRotation] = useState(0),
    [wheelDone, setWheelDone] = useState(() => localStorage.getItem("kingdom_wheel_claimed") === today()),
    [ownedThemes, setOwnedThemes] = useState<number[]>(() => { try { return JSON.parse(localStorage.getItem("kingdom_owned_themes") || "[0]"); } catch { return [0]; } }),
    [purchasedLevels, setPurchasedLevels] = useState<number[]>(() => { try { const a=JSON.parse(localStorage.getItem("kingdom_purchased_levels")||"[]"); return Array.isArray(a)?a.filter((n:number)=>Number.isInteger(n)&&n>=1&&n<=103):[]; } catch { return []; } }),
    [selectedLevelPurchase, setSelectedLevelPurchase] = useState(0),
    [, setPurchaseCelebration] = useState(0),
    [shopQuantity, setShopQuantity] = useState(1),
    [weeklyData, setWeeklyData] = useState(() => { const now=new Date(); const monday=new Date(now); monday.setHours(0,0,0,0); monday.setDate(now.getDate()-((now.getDay()+6)%7)); const week=monday.toISOString().slice(0,10); try { const saved=JSON.parse(localStorage.getItem("kingdom_weekly")||"null"); return saved?.week===week?saved:{week,startWins:p.won.length,claimed:false}; } catch { return {week,startWins:p.won.length,claimed:false}; } });
  const [customLook, setCustomLook] = useState<{image:string;expiresAt:number} | null>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("kingdom_custom_look") || "null");
      return saved && typeof saved.image === "string" && Number(saved.expiresAt) > Date.now() ? saved : null;
    } catch { return null; }
  });
  const timer = useRef(0),
    clicks = useRef(0),
    knownAnnouncementIds = useRef<string[] | null>(null),
    audio = useRef<HTMLAudioElement>(null),
    wheelTimer = useRef<number | null>(null);
  const update = (fn: (a: Player) => Player) =>
    setP((a) => fn(a.day.date === today() ? a : { ...a, day: daily() }));
  const change = (patch: Partial<Player>) =>
    update((a) => ({ ...a, ...patch }));
  function toast(s: string) {
    notify(s);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => notify(""), 2600);
  }
  async function searchPlayerById() {
    const value=friendSearchId.trim();
    if(value.length<6)return setFriendSearchMessage("أدخل معرّف اللاعب الظاهر في ملفه الشخصي.");
    setFriendSearchLoading(true);setFriendSearchMessage("");setFriendSearchResult(null);setSelectedFriend(null);
    try {
      const data=await kingdomApi({action:"player_search",player_id:value});
      if(!data.profile)throw new Error("لم يتم العثور على لاعب بهذا المعرّف.");
      setFriendSearchResult(data.profile);setSelectedFriend(data.profile);
    } catch(e) { setFriendSearchMessage(e instanceof Error?e.message:"تعذر البحث عن اللاعب."); }
    finally { setFriendSearchLoading(false); }
  }
  async function loadFriends() {
    setFriendsLoading(true);
    try { const data=await kingdomApi({action:"friends_list",player_id:kingdomPlayerId()});setFriendProfiles(Array.isArray(data.friends)?data.friends:[]); }
    catch { setFriendProfiles([]); }
    finally { setFriendsLoading(false); }
  }
  async function addFriend(profile:PublicPlayerProfile) {
    setFriendActionBusy(profile.display_id);
    try {
      await kingdomApi({action:"friends_add",player_id:kingdomPlayerId(),friend_display_id:profile.display_id,display_name:p.name||"بطل المملكة",avatar_url:p.face,best_level:Math.max(1,p.level),total_score:Math.max(0,Number(p.totalScore||0))});
      await loadFriends();toast("تمت إضافة "+profile.display_name+" إلى أصدقائك.");
    } catch(e) { toast(e instanceof Error?e.message:"تعذرت إضافة اللاعب."); }
    finally { setFriendActionBusy(""); }
  }
  async function removeFriend(profile:PublicPlayerProfile) {
    setFriendActionBusy(profile.display_id);
    try { await kingdomApi({action:"friends_remove",player_id:kingdomPlayerId(),friend_display_id:profile.display_id});await loadFriends();toast("تم حذف اللاعب من قائمة أصدقائك."); }
    catch(e) { toast(e instanceof Error?e.message:"تعذر حذف الصديق."); }
    finally { setFriendActionBusy(""); }
  }
  useEffect(() => {
    localStorage.setItem("kingdom", JSON.stringify(p));
  }, [p]);
  useEffect(() => () => { if (wheelTimer.current !== null) window.clearTimeout(wheelTimer.current); }, []);
  useEffect(() => { localStorage.setItem("kingdom_owned_themes", JSON.stringify(ownedThemes)); }, [ownedThemes]);
  useEffect(() => { localStorage.setItem("kingdom_purchased_levels", JSON.stringify(purchasedLevels)); }, [purchasedLevels]);
  useEffect(() => { if(customLook && customLook.expiresAt>Date.now()) localStorage.setItem("kingdom_custom_look",JSON.stringify(customLook)); else localStorage.removeItem("kingdom_custom_look"); }, [customLook]);
  useEffect(() => { if(!customLook)return; const delay=Math.max(0,customLook.expiresAt-Date.now()); const timer=window.setTimeout(()=>{setCustomLook(null);toast("انتهت مدة المظهر المخصص وعاد مظهرك السابق");},delay); return ()=>window.clearTimeout(timer); },[customLook]);
  useEffect(() => { localStorage.setItem("kingdom_login_streak", JSON.stringify(loginStreak)); }, [loginStreak]);
  useEffect(() => { localStorage.setItem("kingdom_weekly", JSON.stringify(weeklyData)); }, [weeklyData]);
  useEffect(() => { const refresh=()=>setWheelDone(localStorage.getItem("kingdom_wheel_claimed")===today()); const timer=window.setInterval(refresh,60000); return ()=>window.clearInterval(timer); }, []);
  useEffect(() => {
    let active = true;
    const loadAnnouncements = () => fetch("/updates.json?ts=" + Date.now(), { cache: "no-store" }).then(async response => { if (!response.ok) throw new Error("updates"); return response.json(); }).then(data => { if (active) setAnnouncements(Array.isArray(data.updates) ? data.updates : []); }).catch(() => {});
    loadAnnouncements();
    const updateTimer = window.setInterval(loadAnnouncements, 60000);
    return () => { active = false; window.clearInterval(updateTimer); };
  }, []);
  useEffect(() => { localStorage.setItem("kingdom_read_announcements", JSON.stringify(readAnnouncementIds)); }, [readAnnouncementIds]);
  useEffect(() => { localStorage.setItem("kingdom_deleted_announcements", JSON.stringify(deletedAnnouncementIds)); }, [deletedAnnouncementIds]);
  function deleteAnnouncement(id:string) { setDeletedAnnouncementIds(ids => ids.includes(id) ? ids : [...ids,id]); toast("تم حذف الإشعار من قائمتك"); }
  function clearAnnouncements() { if (!visibleAnnouncements.length) return; setDeletedAnnouncementIds(ids => [...new Set([...ids,...visibleAnnouncements.map(item=>item.id)])]); toast("تم حذف جميع الإشعارات"); }
  useEffect(() => { localStorage.setItem("kingdom_notification_prefs", JSON.stringify(notificationPrefs)); }, [notificationPrefs]);
  useEffect(() => {
    if (!announcements.length) return;
    const ids = announcements.map(item => item.id);
    if (knownAnnouncementIds.current === null) {
      let previouslyKnown: string[] = [];
      try { previouslyKnown = JSON.parse(localStorage.getItem("kingdom_known_announcements") || "[]"); } catch {}
      const firstLoad = !previouslyKnown.length;
      const freshOnReturn = announcements.filter(item => !previouslyKnown.includes(item.id));
      knownAnnouncementIds.current = ids;
      localStorage.setItem("kingdom_known_announcements", JSON.stringify(ids));
      const launchUpdate = firstLoad ? announcements[0] : freshOnReturn[0];
      if (launchUpdate && !readAnnouncementIds.includes(launchUpdate.id)) {
        notify(launchUpdate.title + " — " + launchUpdate.message);
        window.setTimeout(() => notify(""), 8000);
        if (notificationPrefs.enabled && notificationPrefs.sound) playNotificationTone();
        try {
          if (notificationPrefs.enabled && "Notification" in window && Notification.permission === "granted") {
            const notice = new Notification(launchUpdate.title, { body: launchUpdate.message, icon: "/logo.webp", tag: launchUpdate.id });
            notice.onclick = () => { window.focus(); openAnnouncement(launchUpdate); notice.close(); };
          }
        } catch {}
      }
      return;
    }
    const fresh = announcements.filter(item => !knownAnnouncementIds.current!.includes(item.id));
    knownAnnouncementIds.current = ids;
    localStorage.setItem("kingdom_known_announcements", JSON.stringify(ids));
    if (!fresh.length) return;
    const latest = fresh[0];
    notify(latest.title + " — " + latest.message);
    window.setTimeout(() => notify(""), 6500);
    if (notificationPrefs.enabled && notificationPrefs.sound) playNotificationTone();
    try {
      if (notificationPrefs.enabled && "Notification" in window && Notification.permission === "granted") {
        const notice = new Notification(latest.title, { body: latest.message, icon: "/logo.webp", tag: latest.id });
        notice.onclick = () => {
          window.focus();
          openAnnouncement(latest);
          notice.close();
        };
      }
    } catch {}
  }, [announcements, notificationPrefs.enabled, notificationPrefs.sound, readAnnouncementIds]);
  function playNotificationTone() {
    try { const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext; if (!AudioContextClass) return; const ctx = new AudioContextClass(); const now = ctx.currentTime; [740, 990].forEach((frequency, index) => { const oscillator=ctx.createOscillator(); const gain=ctx.createGain(); oscillator.type="sine"; oscillator.frequency.value=frequency; gain.gain.setValueAtTime(0.0001,now+index*0.13); gain.gain.exponentialRampToValueAtTime(0.12,now+index*0.13+0.025); gain.gain.exponentialRampToValueAtTime(0.0001,now+index*0.13+0.19); oscillator.connect(gain); gain.connect(ctx.destination); oscillator.start(now+index*0.13); oscillator.stop(now+index*0.13+0.2); }); window.setTimeout(()=>void ctx.close(),700); } catch {}
  }
  function saveNotificationChoice(enabled:boolean,sound:boolean) {
    setNotificationPrefs({ enabled, sound });
    localStorage.setItem("kingdom_notification_prefs", JSON.stringify({ enabled, sound }));
    setShowNotificationSetup(false);
    if (enabled && "Notification" in window && Notification.permission === "default") {
      void Notification.requestPermission().catch(() => {});
    }
    if (enabled && sound) playNotificationTone();
  }
  function openAnnouncement(item:Announcement) { setReadAnnouncementIds(ids=>ids.includes(item.id)?ids:[...ids,item.id]); if(item.target==="level-shop"){menu("shop");showTab(4);} else if(item.target==="player-profile"){menu("player");} else if(item.target==="maps" || item.level) menu("maps"); else if(item.target==="shop") menu("shop"); else toast("تم فتح الرسالة وقراءتها"); }
  useEffect(() => {
    fetch(KINGDOM_API_URL+"?action=config",{headers:{apikey:KINGDOM_PUBLIC_KEY}}).then(async r=>{if(!r.ok)throw new Error("config");return r.json();}).then(data=>{if(data.settings)setGameSettings(v=>({...v,...data.settings}));}).catch(()=>{});
    kingdomApi({action:"player",player_id:kingdomPlayerId()}).then(data=>{const grants=(data.grants||[]).map((g:any,i:number)=>({codeId:"server-"+g.feature_key+"-"+i,features:[g.feature_key],level:Number(g.level||0),issuedAt:Date.now(),expiresAt:new Date(g.expires_at).getTime()}));if(grants.length)setP(a=>({...a,grants:[...a.grants.filter(x=>x.expiresAt>Date.now()),...grants]}));}).catch(()=>{});
  },[]);
  useEffect(() => {
    const interval = window.setInterval(() => setClockNow(Date.now()), 30000);
    return () => window.clearInterval(interval);
  }, []);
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
    if (!p.name) return;
    const timer=window.setTimeout(()=>{ void kingdomApi({action:"leaderboard_submit",player_id:kingdomPlayerId(),display_name:p.name,avatar_url:p.face,best_level:Math.max(1,p.level),total_score:Math.max(0,Number(p.totalScore||0))}).catch(()=>{}); },450);
    return ()=>window.clearTimeout(timer);
  },[p.name,p.face,p.level,p.won.length,p.totalScore]);
  useEffect(() => {
    if (page === "friends") { void loadFriends(); setFriendSearchResult(null); setSelectedFriend(null); setFriendSearchMessage(""); }
  }, [page]);
  useEffect(() => {
    if (page !== "ranking") return;
    let active = true;
    setLeaderState("loading");
    const controller = new AbortController();
    kingdomApi({action:"leaderboard"})
      .then((data) => { if (active) { setLeaders(Array.isArray(data.players) ? data.players : []); setLeaderState("live"); } })
      .catch(() => { if (active) setLeaderState("offline"); });
    return () => { active = false; controller.abort(); };
  }, [page]);
  function menu(s: string) {
    if(s==="shop"&&!gameSettings.shop_open){toast("المتجر مغلق حاليًا من الإدارة");return;}
    if(s==="maps"&&!gameSettings.levels_open){toast("خريطة المستويات مغلقة حاليًا");return;}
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
    if (wheelTimer.current !== null) {
      window.clearTimeout(wheelTimer.current);
      wheelTimer.current = null;
    }
    setWheelSpinning(false);
    confirm(-1);
    showTab(0);
    next(0);
    open(page === "unlock" ? "settings" : "");
  }
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (e.key === "Escape" && page) back();
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  });
  function start(n: number, ready = false) {
    if(!gameSettings.game_open){toast(gameSettings.maintenance_message||"اللعبة متوقفة للصيانة");return;}
    const worldNo=Math.floor((n-1)/10)+1;
    if(!gameSettings.levels_open||n>gameSettings.max_unlocked_level||gameSettings.locked_levels.includes(n)){toast("هذا المستوى مغلق من الإدارة");return;}
    if(n>p.level&&!purchasedLevels.includes(n)){toast("هذا المستوى مقفل. افتحه من قسم شراء المستويات في المتجر");return;}
    if((!gameSettings.worlds_open||gameSettings.locked_worlds.includes(worldNo))&&!hasFeature("unlockAllWorlds",n)){toast("هذا العالم مغلق حاليًا");return;}
    if (!p.name && !ready) {
      menu("profile");
      next(n);
      return;
    }
    update((a) => ({ ...a, gamesPlayed: (a.gamesPlayed || 0) + 1 }));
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
  function hasFeature(feature: string, atLevel = level || p.level || 1) {
    return p.grants.some((g) => g.features.includes(feature) && g.expiresAt > Date.now() && (g.level === 0 || g.level === atLevel));
  }
  function pictureTheme(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast("اختر ملف صورة صالحًا");
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        // Keep a clear landscape/portrait composition while compressing enough for
        // reliable persistence in the player's local save (localStorage).
        const maxEdge = 1280;
        const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("canvas unavailable");
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        let image = canvas.toDataURL("image/webp", 0.78);
        if (image.length > 2_400_000) image = canvas.toDataURL("image/jpeg", 0.68);
        if (image.length > 2_800_000) throw new Error("الصورة كبيرة جدًا بعد الضغط");
        change({ photoTheme: image });
        toast("تم حفظ الخلفية المضغوطة؛ ستظهر داخل ساحة اللعب وخلف الأحجار");
      } catch {
        toast("تعذر حفظ الصورة. اختر صورة أصغر أو بجودة أقل");
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      toast("تعذر قراءة الصورة");
    };
    img.src = objectUrl;
  }
  async function redeem() {
    const value=code.trim(); if(!value)return toast("أدخل الرمز");
    try {
      const data=await kingdomApi({action:"redeem",code:value,player_id:kingdomPlayerId()});
      setCode("");
      if(data.type==="coin_topup"){change({coins:p.coins+Number(data.coins_added||0)});toast(`تم شحن ${Number(data.coins_added).toLocaleString("ar-SA")} عملة بنجاح`);showTab(0);return;}
      const grant={codeId:data.code_id,features:data.features||[],level:Number(data.level||0),issuedAt:Number(data.issued_at||Date.now()),expiresAt:Number(data.expires_at||Date.now())};
      change({grants:[...p.grants.filter(g=>g.codeId!==grant.codeId),grant],music:p.music||grant.features.includes("music")});
      const labels=Object.fromEntries(featureCatalog);const detail=grant.features.map((f:string)=>labels[f]||f).join("، ");
      const until=new Date(grant.expiresAt).toLocaleString("ar-SA");setActivationNotice({grant,detail,until});toast("🎉 تم تفعيل المميزات بنجاح");showTab(0);
    } catch(e){toast(e instanceof Error?e.message:"تعذر تفعيل الرمز");}
  }
  async function createFeatureCode() {
    const selectedKey = adminCodeType === "coin_topup" ? coinAdminKey : featureAdminKey;
    if(!selectedKey.trim())return toast(adminCodeType==="coin_topup"?"أدخل مفتاح شحن العملات":"أدخل مفتاح المميزات");
    if(adminCodeType==="feature_bundle"&&!adminFeatures.length)return toast("اختر ميزة واحدة على الأقل");
    try {
      const data=await kingdomApi({action:"admin_create_code",code_type:adminCodeType,coin_amount:Number(adminCoins),features:adminFeatures,level:Number(adminLevel),duration_days:Number(adminDays)},selectedKey);
      setGeneratedCode(data.code);toast(adminCodeType==="coin_topup"?"تم إنشاء كود شحن العملات":"تم إنشاء كود المميزات");
    } catch(e){toast(e instanceof Error?e.message:"تعذر إنشاء الرمز");}
  }
  async function saveGameSettings(patch:Record<string,unknown>) {
    const selectedKey = featureAdminKey || coinAdminKey;
    if(!selectedKey.trim())return toast("أدخل أحد مفتاحي الإدارة أولًا");
    try{await kingdomApi({action:"admin_settings",...patch},selectedKey);setGameSettings(v=>({...v,...patch}) as typeof v);toast("تم حفظ إعدادات التحكم");}
    catch(e){toast(e instanceof Error?e.message:"تعذر حفظ الإعدادات");}
  }
  async function shareGameInvite() {
    const url = "https://kingdom-of-gems.onrender.com";
    const text = `انضم إليّ في مملكة الجواهر 💎\n${url}`;
    if (navigator.share) {
      try { await navigator.share({ title: "مملكة الجواهر", text, url }); return; }
      catch (error) { if (error instanceof Error && error.name === "AbortError") return; }
    }
    try { if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); toast("تم نسخ دعوة اللعبة؛ أرسلها إلى أصدقائك"); return; } } catch {}
    window.prompt("انسخ رسالة الدعوة وأرسلها لصديقك:", text);
  }
  async function copyGameLink() {
    const url = "https://kingdom-of-gems.onrender.com";
    try { if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(url); toast("تم نسخ رابط اللعبة بنجاح"); return; } } catch {}
    window.prompt("انسخ رابط اللعبة:", url);
  }
  function spinWheel() {
    if (wheelDone || wheelSpinning) return;
    if (wheelTimer.current !== null) window.clearTimeout(wheelTimer.current);
    const prizes=[3,5,8,10,15,20,30,50];
    const prizeIndex=Math.floor(Math.random()*prizes.length), prize=prizes[prizeIndex];
    setWheelPrize(null);
    setWheelSpinning(true);
    setWheelRotation(current=>{
      const currentAngle=((current%360)+360)%360;
      const targetAngle=(360-(prizeIndex*45+22.5)+360)%360;
      const correction=(targetAngle-currentAngle+360)%360;
      return current+720+correction;
    });
    wheelTimer.current=window.setTimeout(()=>{
      wheelTimer.current=null;
      localStorage.setItem("kingdom_wheel_claimed",today());
      setWheelDone(true);
      setWheelPrize(prize);
      setWheelSpinning(false);
      setP(current=>({...current,coins:current.coins+prize}));
      toast(`مبروك! ربحت ${prize} عملة`);
      if(p.sound)sound("win");
    },2300);
  }
  function buyTheme(id:number,cost:number) {
    if(ownedThemes.includes(id)){change({theme:id});return toast("تم تطبيق المظهر");}
    if(p.coins<cost)return toast("رصيدك غير كافٍ لشراء هذا المظهر");
    setOwnedThemes(old=>[...old,id]); change({coins:p.coins-cost,theme:id}); toast("تم شراء المظهر وفتحه دائمًا على هذا الجهاز");
  }
  function uploadCustomLook(file?:File) {
    if(!file)return;
    if(p.coins<100000){toast("تحتاج إلى 100,000 عملة لشراء المظهر المخصص");return;}
    if(!file.type.startsWith("image/")){toast("اختر ملف صورة صالحًا");return;}
    if(file.size>15*1024*1024){toast("حجم الصورة كبير؛ اختر صورة أقل من 15 ميغابايت");return;}
    const url=URL.createObjectURL(file); const img=new Image();
    img.onload=()=>{const canvas=document.createElement("canvas");canvas.width=canvas.height=720;const side=Math.min(img.width,img.height);canvas.getContext("2d")!.drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,0,0,720,720);const image=canvas.toDataURL("image/jpeg",0.68);setCustomLook({image,expiresAt:Date.now()+3*86400000});change({coins:p.coins-100000});URL.revokeObjectURL(url);toast("تم شراء المظهر المخصص لمدة 3 أيام");};
    img.onerror=()=>{URL.revokeObjectURL(url);toast("تعذر قراءة الصورة");};img.src=url;
  }
  const themePrice=(id:number)=>id===0?0:id<10?id*12:250+(id-10)*35;
  const levelPrice=(n:number)=>200+n*35;
  function purchaseLevel(n:number) {
    if(purchasedLevels.includes(n)) { start(n); return; }
    if(n<=p.level) return toast("هذا المستوى مفتوح لك بالفعل ضمن تقدمك");
    const price=levelPrice(n);
    if(p.coins<price) return toast("رصيدك غير كافٍ لشراء هذا المستوى");
    setPurchasedLevels(old=>old.includes(n)?old:[...old,n]);
    change({coins:Math.max(0,p.coins-price)});
    setSelectedLevelPurchase(n);
    setPurchaseCelebration(0);
    if(p.sound) sound("win",n);
    toast("تم شراء المستوى! زر الدخول أصبح متاحًا في نفس النافذة");
  }
  const themeGrid=(shop:boolean)=><div className="theme-grid">{themes.map(t=><button key={t.id} className={`theme-choice ${p.theme===t.id?"selected-theme":""} ${t.animated?"theme-animated":""}`} style={{background:`linear-gradient(145deg,${t.colors[0]},${t.colors[1]})`}} onClick={()=>shop?buyTheme(t.id,themePrice(t.id)):ownedThemes.includes(t.id)||t.id===0?(change({theme:t.id}),toast("تم تطبيق المظهر")):toast("اشترِ هذا المظهر أولًا من متجر المظاهر")}><span>✦</span><b>{t.name}</b><small>{ownedThemes.includes(t.id)||t.id===0?"مملوك":`${themePrice(t.id).toLocaleString("ar-SA")} عملة`}</small>{p.theme===t.id&&<Check/>}</button>)}</div>;
  function purchase() {
    const n = Math.max(1, Math.min(999, Math.floor(Number(shopQuantity) || 1)));
    const unitPrice = Math.ceil(powers[buy][3] * (hasFeature("discountShop") ? 0.5 : 1));
    const totalPrice = unitPrice * n;
    if (totalPrice > p.coins) {
      toast(`رصيدك غير كافٍ. تحتاج ${totalPrice.toLocaleString("ar-SA")} عملة`);
      return;
    }
    change({
      coins: p.coins - totalPrice,
      inventory: p.inventory.map((v, i) => v + (i === buy ? n : 0)),
    });
    confirm(-1);
    setShopQuantity(1);
    toast(`تم شراء ${n.toLocaleString("ar-SA")} قطعة وإضافتها إلى حقيبتك`);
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
          {["المنتجات", "كود شحن العملات", "كود المميزات", "واتساب", "شراء المستويات"].map((s, i) => (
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
            <div className="quantity shop-quantity">
              <b>{powers.length.toLocaleString("ar-SA")} منتجًا متاحًا</b>
            </div>
            <div className={`shop-category-strip shop-category-theme-${pack}`} role="tablist" aria-label="أقسام متجر المساعدات">
              {modes.map(([n, , icon], i) => (
                <button type="button" role="tab" aria-selected={pack === i} key={n}
                  className={pack === i ? "shop-category active" : "shop-category"}
                  onClick={() => { choosePack(i); confirm(-1); }}>
                  <Icon id={icon} />
                  <span>{n}</span>
                </button>
              ))}
            </div>
            <div className={`shop-category-intro shop-category-theme-${pack}`}>
              <Icon id={modes[pack][2]} />
              <div><strong>قسم {modes[pack][0]}</strong><small>{modes[pack][1]}</small></div>
              <span>15 قدرة متخصصة</span>
            </div>
            <div className={`products shop-products shop-category-theme-${pack}`}>
              {powers.map(
                ([title, desc, img, price], i) =>
                  Math.floor(i / 15) === pack && (
                    <button className={`shop-power-card shop-power-${pack}`} key={i} onClick={() => { setShopQuantity(1); confirm(i); }}>
                      <div className="shop-power-art"><Icon id={img} /></div>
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
            <div className="shop-quantity-box">
              <label htmlFor="shop-quantity">الكمية المطلوبة</label>
              <div className="shop-quantity-controls">
                <button type="button" aria-label="تقليل الكمية" onClick={() => setShopQuantity(q => Math.max(1, q - 1))}>−</button>
                <input id="shop-quantity" type="number" min="1" max="999" step="1" inputMode="numeric" value={shopQuantity} onChange={e => setShopQuantity(Math.max(1, Math.min(999, Math.floor(Number(e.target.value) || 1))))}/>
                <button type="button" aria-label="زيادة الكمية" onClick={() => setShopQuantity(q => Math.min(999, q + 1))}>+</button>
              </div>
              <div className="shop-quantity-summary"><span>سعر الحبة</span><b>{Math.ceil(powers[buy][3] * (hasFeature("discountShop") ? 0.5 : 1)).toLocaleString("ar-SA")} عملة</b></div>
              <div className="shop-quantity-summary total"><span>الإجمالي ({shopQuantity} حبة)</span><b>{(Math.ceil(powers[buy][3] * (hasFeature("discountShop") ? 0.5 : 1)) * shopQuantity).toLocaleString("ar-SA")} عملة</b></div>
              <small>يمكنك شراء حبة واحدة أو كمية دفعة واحدة.</small>
            </div>
            <button className="action green" onClick={purchase}>
              شراء الكمية الآن
            </button>
            <button className="plain" onClick={() => confirm(-1)}>
              رجوع للمنتجات
            </button>
          </div>
        )
      ) : tab === 4 ? (
        <section className="level-vault">
          <div className="level-vault-hero"><div className="level-vault-crown">👑</div><span className="level-vault-kicker">بوابات النخبة • تجربة VIP</span><h3>اختر مستواك… وافتح عالمًا خاصًا</h3><p>اشترِ أي مستوى منفردًا. يظل كل مستوى آخر مغلقًا حتى تفتحه بشرائه أو تصل إليه بتقدمك الطبيعي.</p><div className="level-vault-stats"><span>💎 {purchasedLevels.length} مستوى مملوك</span><span>رصيدك <b>{p.coins.toLocaleString("ar-SA")}</b></span></div></div>
          <div className="level-vault-worlds">{worlds.map((world,i)=><span key={world}>{["💚","💎","💗","❤️","🌟","👑","🔮","🌙","✨","🏰"][i]} {world}</span>)}<span>🌌 بوابات الأساطير</span></div>
          <div className="level-vault-grid">{range(103).map(i=>{const n=i+1,owned=purchasedLevels.includes(n),progressed=n<=p.level,wi=n>=101?10+n-101:Math.floor(i/10),crest=["💚","💎","💗","❤️","🌟","👑","🔮","🌙","✨","🏰","🌌","🐉","👑"][wi]||"💎";return <button type="button" key={n} className={`level-vault-card ${owned?"is-owned":""} ${progressed?"is-progressed":""} ${selectedLevelPurchase===n?"is-selected":""}`} style={{"--vault-hue":(n*47)%360+"deg"} as React.CSSProperties} onClick={()=>setSelectedLevelPurchase(n)}><span className="level-vault-art">{crest}</span><b>{n.toLocaleString("ar-SA")}</b><small>{owned?"مملوك VIP":progressed?"مفتوح بتقدمك":"بوابة مغلقة"}</small><i>{owned?"✓":progressed?"★":"🔒"}</i></button>})}</div>
          {selectedLevelPurchase>0&&(()=>{const n=selectedLevelPurchase,owned=purchasedLevels.includes(n),progressed=n<=p.level,price=levelPrice(n),wi=n>=101?10+n-101:Math.floor((n-1)/10),crest=["💚","💎","💗","❤️","🌟","👑","🔮","🌙","✨","🏰","🌌","🐉","👑"][wi]||"💎";return <div className="level-vault-detail-backdrop" onClick={()=>setSelectedLevelPurchase(0)}><section className="level-vault-detail" key={n} role="dialog" aria-modal="true" aria-label={`تفاصيل المستوى ${n}`} onClick={e=>e.stopPropagation()}><button type="button" className="level-vault-detail-close" aria-label="إغلاق" onClick={()=>setSelectedLevelPurchase(0)}><X/></button><div className="level-vault-detail-art" style={{"--vault-hue":(n*47)%360+"deg"} as React.CSSProperties}>{crest}<span>✦ ✧ ✦</span></div><div><small>بوابة النخبة المختارة</small><h3>المستوى {n}</h3><p>{owned?"هذا المستوى مملوك لك. استمتع بمشهد الدخول والفوز الخاص.":progressed?"هذا المستوى مفتوح ضمن تقدمك الحالي.":"شراء مستقل • لا يفتح أي مستوى آخر."}</p></div>{owned?<button className="action green" onClick={()=>start(n)}>دخول المشهد السينمائي <Play/></button>:progressed?<button className="action violet" onClick={()=>start(n)}>العب المستوى <Play/></button>:<><div className="level-vault-price"><span>سعر المستوى</span><b>{price.toLocaleString("ar-SA")} عملة</b></div><button className="action green level-vault-buy" onClick={()=>purchaseLevel(n)} disabled={p.coins<price}>شراء المستوى الآن <Coin>{price.toLocaleString("ar-SA")}</Coin></button>{p.coins<price&&<small className="level-vault-insufficient">رصيدك غير كافٍ لإتمام الشراء</small>}</>}</section></div>})()}
        </section>
      ) : tab === 1 || tab === 2 ? (
        <>
          <p>{tab===1?"أدخل كود شحن العملات الذي حصلت عليه من الإدارة":"أدخل كود تفعيل المميزات الذي حصلت عليه من الإدارة"}</p>
          <input dir="ltr" placeholder={tab===1?"كود شحن العملات":"كود المميزات"} value={code} onChange={e=>setCode(e.target.value)} />
          <button className="action green" onClick={redeem}>{tab===1?"شحن العملات":"تفعيل المميزات"}</button>
        </>
      ) : (
        <>
          <p>للتواصل مع إدارة اللعبة.</p>
          <p dir="ltr">+966 53 001 0935</p>
          <Contact />
        </>
      )}
    </>
  );
  const visibleAnnouncements = announcements.filter(item => !deletedAnnouncementIds.includes(item.id));
  const unreadAnnouncements = visibleAnnouncements.filter(item => !readAnnouncementIds.includes(item.id)).length;
  const filteredAnnouncements = notificationFilter === "unread" ? visibleAnnouncements.filter(item => !readAnnouncementIds.includes(item.id)) : visibleAnnouncements;
  function markAllAnnouncementsRead() { const ids = visibleAnnouncements.map(item => item.id); setReadAnnouncementIds(current => [...new Set([...current, ...ids])]); toast("تم تحديد جميع الإشعارات كمقروءة"); }
  const content: Record<string, ReactNode> = {
    notifications: (
      <div className="announcement-list notification-center">
        <div className="notification-hero">
          <div className="notification-hero-icon"><Bell /></div>
          <div className="notification-hero-copy"><strong>أخبار المملكة وتحديثاتها</strong><span>تابع الإضافات والمستويات والإعلانات الرسمية في مكان واحد.</span></div>
          <div className="notification-unread-total"><b>{unreadAnnouncements}</b><small>غير مقروء</small></div>
        </div>
        <div className="notification-toolbar notification-toolbar-pro">
          <div className="notification-filters" role="group" aria-label="تصفية الإشعارات">
            <button type="button" className={notificationFilter==="all"?"is-active":""} onClick={()=>setNotificationFilter("all")}>الكل <span>{visibleAnnouncements.length}</span></button>
            <button type="button" className={notificationFilter==="unread"?"is-active":""} onClick={()=>setNotificationFilter("unread")}>غير المقروء <span>{unreadAnnouncements}</span></button>
          </div>
          <div className="notification-tools">
            <button type="button" className="mark-read-notifications" onClick={markAllAnnouncementsRead} disabled={!unreadAnnouncements}>تحديد الكل كمقروء</button>
            <button type="button" className="delete-all-notifications" onClick={clearAnnouncements} disabled={!visibleAnnouncements.length}>حذف الكل</button>
          </div>
        </div>
        {filteredAnnouncements.length ? filteredAnnouncements.map(item => (
          <article className={"announcement-card "+(readAnnouncementIds.includes(item.id)?"is-read":"is-unread")} key={item.id} role="button" tabIndex={0} aria-label={item.title+"، "+(readAnnouncementIds.includes(item.id)?"مقروء":"إشعار جديد")} onClick={() => openAnnouncement(item)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openAnnouncement(item);}}}>
            <div className="announcement-card-accent" aria-hidden="true"></div>
            <button type="button" className="delete-notification" aria-label={`حذف إشعار ${item.title}`} title="حذف الإشعار" onClick={e=>{e.stopPropagation();deleteAnnouncement(item.id);}}>حذف <span aria-hidden="true">×</span></button>
            <div className="announcement-top"><span className="announcement-kind">{item.category || "تحديث جديد"}</span>{!readAnnouncementIds.includes(item.id)&&<span className="announcement-new-pill">جديد ✦</span>}<time>{item.date || "تحديث من المملكة"}</time></div>
            <h3>{item.title}</h3>
            <p>{item.message}</p>
            {(item.level || item.world) && <div className="announcement-tags">{item.level ? <span>المستوى {item.level}</span> : null}{item.world ? <span>{item.world}</span> : null}</div>}
            {item.whatsappUrl ? <a className="announcement-whatsapp" href={item.whatsappUrl} target="_blank" rel="noopener noreferrer" onClick={e=>e.stopPropagation()} aria-label="تواصل مع إدارة اللعبة عبر واتساب"><span aria-hidden="true">☏</span> تواصل مع الإدارة <span aria-hidden="true">↗</span></a> : <div className="announcement-action">{item.target==="player-profile" ? "استكشف متجر هوية اللاعب ←" : item.target==="shop" || item.target==="level-shop" ? "انتقل إلى المتجر ←" : (item.target==="maps" || item.level) ? "اكتشف المستويات ←" : "عرض تفاصيل التحديث ←"}</div>}
          </article>
        )) : <div className="notification-empty"><span>✦</span><strong>{notificationFilter==="unread"?"أحسنت! لا توجد رسائل غير مقروءة":"لا توجد إشعارات حاليًا"}</strong><p>{notificationFilter==="unread"?"لقد اطلعت على جميع أخبار المملكة الجديدة.":"ستظهر هنا أخبار اللعبة وتحديثاتها فور نشرها."}</p></div>}
      </div>
    ),
    shop: gameSettings.shop_open ? shopPage : <div className="notice"><Lock /> المتجر مغلق حاليًا من الإدارة.</div>,
    profile: (
      <>
        {!p.name && <p>أهلًا بك في مملكة الجواهر! اختر اسمك وصورتك</p>}
        <img className={`portrait ${hasFeature("profileFrame")?"premium-frame":""}`} src={face} alt="صورة اللاعب" />
        {hasFeature("avatarPack") && <p className="notice">👑 حزمة الشخصيات الملكية مفعّلة</p>}
        {hasFeature("avatarPack") && <div className="faces premium-avatars">{["👑","🦁","🐉","💎"].map((emoji,i)=><button key={i} aria-label={"شخصية ملكية "+(i+1)} onClick={()=>photo("data:image/svg+xml;charset=UTF-8,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><rect width="240" height="240" rx="120" fill="'+["#6d28d9","#0f766e","#9f1239","#1d4ed8"][i]+'"/><text x="120" y="158" font-size="112" text-anchor="middle">'+emoji+'</text></svg>'))}>{emoji}</button>)}</div>}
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
        <ProfileStudio player={p} playerId={kingdomPlayerId()} onChange={(patch) => { change(patch); if (patch.name !== undefined) rename(patch.name); if (patch.face !== undefined) photo(patch.face); }} toast={toast} />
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
                <Icon id={8 + i / 10} />
                {worlds[i / 10]}
              </h3>
            )}
            <button
              style={{ marginInlineStart: `${Math.sin(i * 1.05) * 48}%` }}
              disabled={i + 1 > p.level && !purchasedLevels.includes(i+1)}
              className={`${i + 1 === p.level ? "current" : ""} ${p.won.includes(i + 1) ? "won" : ""} ${purchasedLevels.includes(i+1) ? "purchased-node" : ""}`}
              onClick={() => start(i + 1)}
            >
              {i + 1}
              {purchasedLevels.includes(i+1) ? <span className="purchased-map-crown">👑</span> : i + 1 > p.level ? (
                <Lock />
              ) : p.won.includes(i + 1) ? (
                <Star fill="gold" />
              ) : null}
            </button>
          </div>
        ))}
        <div className="special-map-heading">✦ بوابات الأساطير ✦</div>
        {[
          { level: 101, icon: "🌌", title: "بوابة المجرّات", subtitle: "رحلة بين النجوم", cls: "cosmos" },
          { level: 102, icon: "🐉", title: "عرين التنين", subtitle: "تحدّي اللهب الأزرق", cls: "dragon" },
          { level: 103, icon: "👑", title: "تاج الخلود", subtitle: "الاختبار الملكي الأخير", cls: "crown" },
        ].map(item => (
          <button key={item.level} className={`special-map-node ${item.cls} ${p.level === item.level ? "current" : ""} ${p.won.includes(item.level) ? "won" : ""}`} disabled={(p.level < item.level && !purchasedLevels.includes(item.level)) || item.level > gameSettings.max_unlocked_level} onClick={() => start(item.level)}>
            <span className="special-map-icon">{item.icon}</span><b>{item.title}</b><small>{item.subtitle}</small><em>المستوى {item.level}</em>
          </button>
        ))}
      </div>
    ),
    gift: (
      <>
        <Icon id={0} />
        <h3>{p.day.gift ? "استلمت هديتك اليوم" : "هدية اليوم"}</h3>
        <Coin>{hasFeature("extraDailyGift") ? "٦ عملات" : "٣ عملات"} + مكافأة الاستمرار</Coin>
        <div className="row"><span>سلسلة الدخول المتتالي</span><b>🔥 {loginStreak.count} يوم</b></div>
        <p>حافظ على دخولك اليومي لزيادة مكافأة الاستمرار.</p>
        <button
          disabled={p.day.gift}
          className="action green"
          onClick={() => {
            const yesterday=new Date(); yesterday.setDate(yesterday.getDate()-1); const yesterdayKey=yesterday.toLocaleDateString("sv-SE");
            const streak=loginStreak.last===yesterdayKey?loginStreak.count+1:loginStreak.last===today()?loginStreak.count:1;
            const reward=(hasFeature("extraDailyGift")?6:3)+Math.min(streak,7);
            setLoginStreak({count:streak,last:today()});
            change({ coins: p.coins + reward, day: { ...p.day, gift: true } });
            if (p.sound) sound("power");
            toast(`أضيفت ${reward} عملة مع مكافأة الاستمرار`);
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
                  coins: p.coins + prize * (hasFeature("doubleTaskRewards") ? 2 : 1),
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
          المؤثرات الصوتية داخل اللعبة <span>{p.sound ? "مفعّلة" : "متوقفة"}</span>
        </button>
        <h3>إعدادات الإشعارات</h3>
        <button className="row" onClick={() => setNotificationPrefs(v=>({...v,enabled:!v.enabled}))}>عرض إشعارات التحديثات <span>{notificationPrefs.enabled ? "مفعّلة" : "متوقفة"}</span></button>
        <button className="row" onClick={() => setNotificationPrefs(v=>({...v,sound:!v.sound}))} disabled={!notificationPrefs.enabled}>صوت عند وصول تحديث جديد <span>{notificationPrefs.sound ? "مفعّل" : "متوقف"}</span></button>
        <button className="row" onClick={playNotificationTone} disabled={!notificationPrefs.enabled || !notificationPrefs.sound}>تجربة صوت الإشعار <Volume2 /></button>
        <button className="row" onClick={() => change({ effects: !p.effects })}>
          احتفالات الفوز <span>{p.effects ? "مفعّلة" : "متوقفة"}</span>
        </button>
        <h3>اختر ثيمك المفضل</h3>
        <p>100 مظهر متنوع. اشترِ المظهر من المتجر ثم طبّقه من هنا.</p>
        {themeGrid(false)}
        <h3>ثيم صورتك داخل المستوى</h3>
        <p>هذه الميزة لا تعمل إلا إذا منحتك الإدارة صلاحيتها للمستوى المحدد.</p>
        <select value={p.photoThemeLevel} onChange={(e) => change({ photoThemeLevel: Number(e.target.value) })}>
          {range(103).map((i) => <option key={i+1} value={i+1}>المستوى {i+1}</option>)}
        </select>
        {(hasFeature("photoTheme", p.photoThemeLevel) || hasFeature("customTheme", p.photoThemeLevel)) ? (
          <label className="row photo-upload"><Upload /> اختر صورة الثيم للمستوى {p.photoThemeLevel}
            <input hidden type="file" accept="image/*" onChange={(e) => pictureTheme(e.target.files?.[0])} />
          </label>
        ) : <div className="notice"><Lock /> ميزة ثيم الصورة مقفلة لهذا المستوى. اطلب من الإدارة منحها لك.</div>}
        {p.photoTheme && <div className="row"><img className="theme-preview" src={p.photoTheme} alt="معاينة ثيم الصورة" /><button className="mini" onClick={() => change({ photoTheme: "" })}>إزالة الصورة</button></div>}
        <button className="row" onClick={() => hasFeature("voiceTexts") && change({ voiceTextsEnabled: !p.voiceTextsEnabled })}>
          النصوص داخل اللعب <span>{hasFeature("voiceTexts") ? (p.voiceTextsEnabled ? "مفعّلة" : "متوقفة") : "🔒 مقفلة"}</span>
        </button>
        <h3>المميزات الممنوحة</h3>
        {p.grants.filter(g => g.expiresAt > Date.now()).length ? p.grants.filter(g => g.expiresAt > Date.now()).map((g,i) => <div className="row" key={g.codeId || i}><div><b>{g.features.map(f => ({photoTheme:"ثيم الصورة",voiceTexts:"النصوص الصوتية",music:"الموسيقى"} as Record<string,string>)[f] || f).join(" • ")}</b><small>{g.level ? `المستوى ${g.level}` : "جميع المستويات"} · ينتهي {new Date(g.expiresAt).toLocaleString("ar-SA")}</small><small>المتبقي: {Math.floor(Math.max(0,g.expiresAt-clockNow)/86400000)} يوم و{Math.floor((Math.max(0,g.expiresAt-clockNow)%86400000)/3600000)} ساعة و{Math.floor((Math.max(0,g.expiresAt-clockNow)%3600000)/60000)} دقيقة</small></div><span>مفعّلة</span></div>) : <p>لا توجد مميزات مؤقتة مفعّلة حاليًا.</p>}
        {hasFeature("music") ? (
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
        <h3>لوحة تحكم المملكة</h3>
        <p>أدخل مفتاح الإدارة لتوليد الأكواد والتحكم بإعدادات اللعبة. لا تشارك المفتاح مع اللاعبين.</p>
        <div className="admin-key-fields">
          <label className="row">مفتاح شحن العملات<input type="password" dir="ltr" placeholder="أدخل مفتاح الشحن" value={coinAdminKey} onChange={e=>setCoinAdminKey(e.target.value)} autoComplete="off" /></label>
          <label className="row">مفتاح تفعيل المميزات<input type="password" dir="ltr" placeholder="أدخل مفتاح المميزات" value={featureAdminKey} onChange={e=>setFeatureAdminKey(e.target.value)} autoComplete="off" /></label>
        </div>
        <h3>توليد الأكواد</h3>
        <div className="tabs">
          <button className={adminCodeType==="coin_topup"?"on":""} onClick={()=>{setAdminCodeType("coin_topup");setGeneratedCode("");}}>كود شحن العملات</button>
          <button className={adminCodeType==="feature_bundle"?"on":""} onClick={()=>{setAdminCodeType("feature_bundle");setGeneratedCode("");}}>كود المميزات</button>
        </div>
        {adminCodeType==="coin_topup"?(
          <>
            <label className="row">عدد العملات المراد شحنها<input dir="ltr" type="number" min="1" max="10000000" value={adminCoins} onChange={e=>setAdminCoins(e.target.value)} /></label>
            <button className="action green" onClick={createFeatureCode}>إنشاء كود شحن العملات</button>
          </>
        ):(
          <>
            <h3>اختر المميزات ({adminFeatures.length} محددة من ٣٥)</h3>
            <div className="admin-feature-list">{featureCatalog.map(([id,label])=><label className="row admin-check" key={id}><input type="checkbox" checked={adminFeatures.includes(id)} onChange={e=>setAdminFeatures(old=>e.target.checked?[...old,id]:old.filter(x=>x!==id))}/>{label}</label>)}</div>
            <label className="row">المستوى<select value={adminLevel} onChange={e=>setAdminLevel(e.target.value)}><option value="0">جميع المستويات</option>{range(100).map(i=><option key={i+1} value={i+1}>المستوى {i+1}</option>)}</select></label>
            <label className="row">مدة المميزات<select value={adminDays} onChange={e=>setAdminDays(e.target.value)}>{[1,3,7,14,30,60,90,180,365].map(n=><option key={n} value={n}>{n} يوم</option>)}</select></label>
            <button className="action green" onClick={createFeatureCode}>إنشاء كود المميزات</button>
          </>
        )}
        {generatedCode&&<div className="generated-code"><b>الكود الجديد</b><strong dir="ltr">{generatedCode}</strong><button className="action violet" onClick={()=>{void navigator.clipboard?.writeText(generatedCode);toast("تم نسخ الكود");}}>نسخ الكود</button><p>يُستخدم الكود مرة واحدة فقط، ويُسجل الاسترداد في قاعدة البيانات.</p></div>}
        <h3>التحكم باللعبة</h3>
        <button className="row" onClick={()=>saveGameSettings({game_open:!gameSettings.game_open})}>حالة اللعبة <b>{gameSettings.game_open?"مفتوحة":"مغلقة للصيانة"}</b></button>
        <button className="row" onClick={()=>saveGameSettings({shop_open:!gameSettings.shop_open})}>المتجر <b>{gameSettings.shop_open?"مفتوح":"مغلق"}</b></button>
        <button className="row" onClick={()=>saveGameSettings({levels_open:!gameSettings.levels_open})}>المستويات <b>{gameSettings.levels_open?"مفتوحة":"مغلقة"}</b></button>
        <button className="row" onClick={()=>saveGameSettings({worlds_open:!gameSettings.worlds_open})}>العوالم <b>{gameSettings.worlds_open?"مفتوحة":"مغلقة"}</b></button>
        <label className="row">أعلى مستوى مسموح<input dir="ltr" type="number" min="1" max="103" value={gameSettings.max_unlocked_level} onChange={e=>setGameSettings(v=>({...v,max_unlocked_level:Number(e.target.value)}))}/></label>
        <button className="action violet" onClick={()=>saveGameSettings({max_unlocked_level:gameSettings.max_unlocked_level})}>حفظ حد المستويات</button>
        <label className="row">أرقام المستويات المقفلة (افصل بينها بفواصل)
          <input dir="ltr" value={gameSettings.locked_levels.join(",")} onChange={e=>setGameSettings(v=>({...v,locked_levels:e.target.value.split(",").map(x=>Number(x.trim())).filter(x=>Number.isInteger(x)&&x>=1&&x<=103)}))}/>
        </label>
        <button className="action violet" onClick={()=>saveGameSettings({locked_levels:gameSettings.locked_levels})}>حفظ قفل المستويات المحددة</button>
        <label className="row">أرقام العوالم المقفلة من ١ إلى ١٠
          <input dir="ltr" value={gameSettings.locked_worlds.join(",")} onChange={e=>setGameSettings(v=>({...v,locked_worlds:e.target.value.split(",").map(x=>Number(x.trim())).filter(x=>Number.isInteger(x)&&x>=1&&x<=10)}))}/>
        </label>
        <button className="action violet" onClick={()=>saveGameSettings({locked_worlds:gameSettings.locked_worlds})}>حفظ قفل العوالم المحددة</button>
        <label className="row">رسالة الصيانة<input value={gameSettings.maintenance_message} onChange={e=>setGameSettings(v=>({...v,maintenance_message:e.target.value}))}/></label>
        <button className="action violet" onClick={()=>saveGameSettings({maintenance_message:gameSettings.maintenance_message})}>حفظ رسالة الصيانة</button>
        <p className="notice">الأكواد محفوظة في قاعدة بيانات دائمة، وتُرفض تلقائيًا بعد أول استخدام.</p>
      </>
    ),
    achievements: (
      <>
        <div className="demo"><Trophy /></div>
        <h3>رحلتك في المملكة</h3>
        <div className="row"><span>المستوى الحالي</span><b>{p.level} / 103</b></div>
        <div className="row"><span>المستويات التي فزت بها</span><b>{p.won.length}</b></div>
        <div className="row"><span>رصيد العملات</span><Coin>{p.coins}</Coin></div>
        {[
          ["البداية الأولى", "ابدأ اللعب وافتح المستوى الأول", p.level > 1, 1],
          ["صائد الجواهر", "أكمل 5 مستويات", p.won.length >= 5, 5],
          ["مغامر نشيط", "أكمل 10 مستويات", p.won.length >= 10, 10],
          ["بطل المملكة", "أكمل 25 مستوى", p.won.length >= 25, 25],
          ["سيد العوالم", "أكمل 50 مستوى", p.won.length >= 50, 50],
          ["ملك الجواهر", "أكمل 75 مستوى", p.won.length >= 75, 75],
          ["أسطورة الجواهر", "أكمل 103 مستويات", p.won.length >= 103, 103],
        ].map(([title, desc, done], i) => (
          <div className={`achievement-row ${done ? "achievement-done" : ""}`} key={i}>
            <span className="achievement-medal">{done ? "🏆" : "🔒"}</span>
            <div><b>{title}</b><small>{desc}</small><div className="achievement-track"><span style={{width:Math.min(100,p.won.length/Number([1,5,10,25,50,75,103][i])*100)+"%"}} /></div></div>
            <strong>{done ? "مكتمل" : `${Math.min(p.won.length,Number([1,5,10,25,50,75,103][i]))}/${[1,5,10,25,50,75,103][i]}`}</strong>
          </div>
        ))}
      </>
    ),
    wheel: (
      <>
        <div className="wheel-stage"><div className={`wheel-disc ${wheelSpinning ? "wheel-spinning" : ""}`} style={{transform:`rotate(${wheelRotation}deg)`}}>{[3,5,8,10,15,20,30,50].map((value,i)=><span className="wheel-label" key={value} style={{transform:`rotate(${i*45+22.5}deg) translateY(-78px) rotate(${-i*45-22.5}deg)`}}>{value} 💎</span>)}</div><div className="wheel-pointer">▼</div></div>
        <h3>{wheelPrize===null?"جرّب حظك واربح العملات":"مبروك! ربحت "+wheelPrize+" عملة"}</h3>
        <p>فرصة واحدة يوميًا. تدور العجلة وتتوقف على الجائزة التي تُضاف إلى رصيدك مباشرة.</p>
        <button className="action green" disabled={wheelDone || wheelSpinning} onClick={spinWheel}>{wheelSpinning?"العجلة تدور…":wheelDone?"استخدمت فرصتك اليوم":"لف العجلة الآن"}</button>
        {wheelDone&&<p className="notice">تتجدد فرصتك عند بداية يوم جديد على جهازك.</p>}
      </>
    ),
    weekly: (
      <>
        <div className="demo"><Trophy /></div><h3>تحدي الأسبوع: انتصر في ٣ مستويات جديدة</h3>
        <p>أكمل ثلاثة مستويات لم تفز بها من قبل خلال هذا الأسبوع لتحصل على ٢٥ عملة.</p>
        <div className="weekly-progress"><span style={{width:Math.min(100,Math.max(0,(p.won.length-weeklyData.startWins)/3*100))+"%"}} /></div>
        <div className="row"><b>التقدم</b><strong>{Math.min(3,Math.max(0,p.won.length-weeklyData.startWins))} / 3</strong></div>
        <button className="action green" disabled={p.won.length-weeklyData.startWins<3||weeklyData.claimed} onClick={()=>{change({coins:p.coins+25});setWeeklyData((v: typeof weeklyData)=>({...v,claimed:true}));toast("استلمت مكافأة تحدي الأسبوع: ٢٥ عملة");}}>{weeklyData.claimed?"تم استلام المكافأة":p.won.length-weeklyData.startWins>=3?"استلام ٢٥ عملة":"أكمل التحدي أولًا"}</button>
        <p className="notice">يبدأ تحدٍ جديد كل يوم اثنين. التقدم محفوظ على هذا الجهاز.</p>
      </>
    ),
    cosmetics: (
      <>
        <Coin>{p.coins}</Coin><p>اختر من 100 مظهر ثابت ومتحرك. المظاهر التي تشتريها تحفظ على هذا الجهاز.</p>
        {themeGrid(true)}
        <div className="custom-look-card"><h3>مظهرك من صورة هاتفك</h3><p>ارفع صورة خاصة بك مقابل 100,000 عملة. يبقى المظهر 3 أيام ثم يُغلق تلقائيًا.</p><label className="action green"><Upload/> رفع صورة وشراء المظهر <input hidden type="file" accept="image/*" onChange={e=>uploadCustomLook(e.target.files?.[0])}/></label>{customLook&&<p className="notice">المظهر المخصص نشط حتى {new Date(customLook.expiresAt).toLocaleString("ar-SA")}</p>}</div>
      </>
    ),
    friends: (
      <div className="friends-hub" dir="rtl">
        <section className="friends-hero-banner">
          <div className="friends-hero-icon"><Users size={30}/></div>
          <div><span>مملكة الجواهر الاجتماعية</span><h3>اكتشف الأبطال وأضف أصدقاءك</h3><p>ابحث بالـ ID، افتح بطاقة اللاعب وتابع إنجازاته ومستواه.</p></div>
          <strong>{friendProfiles.length.toLocaleString("ar-SA")}<small>أصدقاء</small></strong>
        </section>
        <section className="friends-search-card">
          <div className="friends-section-title"><span className="friends-title-icon">⌕</span><div><b>البحث عن لاعب</b><small>أدخل معرّف اللاعب كما يظهر في ملفه الشخصي</small></div></div>
          <div className="friends-search-row">
            <input dir="ltr" autoComplete="off" spellCheck={false} placeholder="مثال: A1B2C3D4 أو KJ-777-100" value={friendSearchId} onChange={e=>setFriendSearchId(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")void searchPlayerById();}}/>
            <button type="button" disabled={friendSearchLoading||friendSearchId.trim().length<6} onClick={()=>void searchPlayerById()}>{friendSearchLoading?"جارٍ البحث…":"بحث"} <span>⌕</span></button>
          </div>
          <small className="friends-search-hint">يمكنك استخدام المعرّف الأساسي أو المعرّف المميز للاعب.</small>
          {friendSearchMessage&&<div className="friends-inline-message">{friendSearchMessage}</div>}
          {friendSearchResult&&<article className="friends-result-card">
            <div className="friends-result-main"><img src={friendSearchResult.avatar_url||"/a0.webp"} alt="صورة اللاعب"/><div><b>{friendSearchResult.display_name}</b><small dir="ltr">ID: {friendSearchResult.display_id}</small><span>المستوى {friendSearchResult.best_level} · {friendSearchResult.wins.toLocaleString("ar-SA")} انتصار</span></div><i>✦</i></div>
            <div className="friends-result-stats"><span><b>{friendSearchResult.best_level}</b><small>المستوى</small></span><span><b>{friendSearchResult.total_score.toLocaleString("ar-SA")}</b><small>النقاط</small></span><span><b>{friendSearchResult.wins.toLocaleString("ar-SA")}</b><small>الانتصارات</small></span></div>
            <div className="friends-result-actions"><button type="button" onClick={()=>setSelectedFriend(friendSearchResult)}>تصفح الملف الشخصي</button>{friendProfiles.some(x=>x.display_id===friendSearchResult.display_id)?<button type="button" className="is-added" disabled>✓ تمت الإضافة</button>:<button type="button" className="add-friend-button" disabled={friendActionBusy===friendSearchResult.display_id} onClick={()=>void addFriend(friendSearchResult)}>{friendActionBusy===friendSearchResult.display_id?"جارٍ الإضافة…":"＋ إضافة صديق"}</button>}</div>
          </article>}
        </section>
        {selectedFriend&&<section className="friends-public-profile">
          <div className="friends-profile-cover"><span>✦ ✧ 👑 ✧ ✦</span><button type="button" aria-label="إغلاق الملف" onClick={()=>setSelectedFriend(null)}>×</button></div>
          <div className="friends-profile-identity"><div className="friends-profile-avatar"><img src={selectedFriend.avatar_url||"/a0.webp"} alt="صورة اللاعب"/></div><div><span className="friends-profile-kicker">بطل من أبطال المملكة</span><h3>{selectedFriend.display_name}</h3><small dir="ltr">PLAYER ID · {selectedFriend.display_id}</small></div><span className="friends-profile-crown">♛</span></div>
          <div className="friends-profile-level"><div><b>المستوى {selectedFriend.best_level}</b><span>{Math.round(Math.min(100,selectedFriend.best_level/103*100))}% من رحلة المملكة</span></div><div className="friends-profile-progress"><i style={{width:Math.min(100,selectedFriend.best_level/103*100)+"%"}}/></div></div>
          <div className="friends-profile-stats"><div><span>🏆</span><b>{selectedFriend.best_level}</b><small>أعلى مستوى</small></div><div><span>⭐</span><b>{selectedFriend.total_score.toLocaleString("ar-SA")}</b><small>مجموع النقاط</small></div><div><span>👑</span><b>{selectedFriend.wins.toLocaleString("ar-SA")}</b><small>الانتصارات</small></div><div><span>🎮</span><b>{selectedFriend.games_played.toLocaleString("ar-SA")}</b><small>مرات اللعب</small></div></div>
          <div className="friends-profile-actions">{friendProfiles.some(x=>x.display_id===selectedFriend.display_id)?<button type="button" className="remove-friend-button" disabled={friendActionBusy===selectedFriend.display_id} onClick={()=>void removeFriend(selectedFriend)}>{friendActionBusy===selectedFriend.display_id?"جارٍ الحذف…":"إزالة من الأصدقاء"}</button>:<button type="button" className="add-friend-button" disabled={friendActionBusy===selectedFriend.display_id} onClick={()=>void addFriend(selectedFriend)}>＋ إضافة إلى الأصدقاء</button>}</div>
        </section>}
        <section className="friends-list-card">
          <div className="friends-list-heading"><div><b>قائمة أصدقائك</b><small>اضغط على أي لاعب لتصفح ملفه الشخصي</small></div><button type="button" onClick={()=>void loadFriends()} disabled={friendsLoading}>↻ تحديث</button></div>
          {friendsLoading?<div className="friends-empty-state">جارٍ تحميل قائمة الأصدقاء…</div>:friendProfiles.length?friendProfiles.map(profile=><button type="button" className="friends-list-item" key={profile.display_id} onClick={()=>setSelectedFriend(profile)}><img src={profile.avatar_url||"/a0.webp"} alt=""/><span><b>{profile.display_name}</b><small dir="ltr">ID: {profile.display_id}</small></span><strong>المستوى {profile.best_level}</strong><i>‹</i></button>):<div className="friends-empty-state"><span>💎</span><b>قائمة أصدقائك ما زالت فارغة</b><small>ابحث عن لاعب باستخدام ID وأضفه لتبدأ رحلتكم معًا.</small></div>}
        </section>
        <section className="friends-invite-card"><div><b>ادعُ المزيد من الأبطال</b><small>شارك رابط مملكة الجواهر مع أصدقائك.</small></div><button type="button" onClick={()=>void shareGameInvite()}>مشاركة الدعوة</button><button type="button" className="friends-copy-link" onClick={()=>void copyGameLink()}>نسخ الرابط</button></section>
      </div>
    ),
    ranking: (
      <>
        <div className="hero-trophy"><Trophy /></div>
        <h3>قاعة أبطال مملكة الجواهر</h3>
        <p className="hero-subtitle">تابع تقدمك، ونافس الأبطال على إكمال المستويات وجمع النقاط.</p>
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
            <button className="action green" onClick={() => { setLeaderState("loading"); kingdomApi({action:"leaderboard"}).then(data => { setLeaders(Array.isArray(data.players) ? data.players : []); setLeaderState("live"); }).catch(() => setLeaderState("offline")); }}>إعادة المحاولة</button>
          </>
        )}
        <h3>بطاقتك البطولية</h3>
        <div className="hero-player-card"><img src={p.face} alt="" /><div><b>{p.name || "بطل جديد"}</b><small>المستوى {p.level} من 103</small></div><Trophy /></div>
        <div className="hero-stats-grid"><div><b>{p.won.length}</b><small>مستوى مكتمل</small></div><div><b>{p.coins}</b><small>عملة</small></div><div><b>{Math.round(p.won.length/103*100)}%</b><small>نسبة الإنجاز</small></div></div>
        <div className="hero-progress"><span style={{width:Math.min(100,p.won.length/103*100)+"%"}} /></div>
      </>
    ),
  };
  return (
    <div
      className="app"
      data-theme={p.theme}
      style={{ ["--theme-a" as string]: themes[p.theme]?.colors[0] || "#783cc1", ["--theme-b" as string]: themes[p.theme]?.colors[1] || "#431889" } as React.CSSProperties} data-theme-animated={themes[p.theme]?.animated?"true":"false"}
      onClickCapture={(e) => {
        // لا تسمح لأي خطأ في مؤثر الصوت أو محدد CSS بإلغاء حدث الزر نفسه.
        try {
          const target = e.target instanceof Element ? e.target : null;
          if (p.sound && target?.closest("button") && !target.closest(".board button")) {
            try { sound(); } catch (error) { console.warn("Game sound unavailable", error); }
          }
        } catch (error) {
          console.warn("Button sound handler skipped", error);
        }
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
        className={`world world-${Math.floor(((level || p.level) - 1) / 10)}`}
        style={{
          filter: level ? `hue-rotate(${((level - 1) * 37) % 360}deg)` : "",
          ...(customLook && customLook.expiresAt>Date.now() ? { backgroundImage:`linear-gradient(180deg,#07051dcc,#09051d88 45%,#07051dcc),url(${customLook.image})`,backgroundSize:"cover",backgroundPosition:"center", backgroundRepeat:"no-repeat" } : level && p.photoTheme && p.photoThemeLevel === level && hasFeature("photoTheme", level) ? { backgroundImage: `linear-gradient(180deg,#07051dcc,#09051d88 45%,#07051dcc),url(${p.photoTheme})`, backgroundSize: "cover", backgroundPosition: "center", backgroundRepeat: "no-repeat" } : {}),
        }}
      />
      {!level ? (
        <main className="screen home">
          <header>
            <button className="playerButton" onClick={() => menu("profile")}>
              <img src={p.face} alt="" />
              <span>
                {p.name || "لاعب جديد"} {hasFeature("vipBadge") && <small className="vip-badge">VIP</small>}
                <small>المستوى {p.level}</small>
              </span>
            </button>
            <div className="tools" dir="ltr">
              <button className="orb notification-orb" aria-label="الإشعارات" onClick={() => menu("notifications")} title="الإشعارات والرسائل">
                <Bell />
                {unreadAnnouncements > 0 && <b className="notification-count">{unreadAnnouncements > 9 ? "9+" : unreadAnnouncements}</b>}
              </button>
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
              <button className="balance balance-premium" onClick={() => menu("shop")} aria-label={"رصيدك "+p.coins.toLocaleString("ar-SA")+" جوهرة — افتح المتجر"}>
                <Icon id={4} />
                <span className="balance-copy"><small>رصيد الجواهر</small><strong className="balance-amount">{p.coins.toLocaleString("ar-SA")}</strong></span>
                <b><Plus /></b>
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
            {side(4, "عجلة الحظ", "wheel", !wheelDone)}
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
              <button className="action violet" onClick={() => menu("weekly")}><Target /> تحدي الأسبوع</button>
              <button className="action violet" onClick={() => menu("cosmetics")}><Star /> متجر المظاهر</button>
              <button className="action violet" onClick={() => menu("friends")}><Users /> الأصدقاء</button>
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
          premiumLevel={purchasedLevels.includes(level)}
          returnLevel={p.level}
        />
      )}
      
      {showIntro && !level && (
        <section className="intro-screen" role="dialog" aria-modal="true" aria-label="مقدمة مملكة الجواهر">
          <div className="intro-sky" />
          <div className="intro-stars" aria-hidden="true">✦　✧　✦　✧　✦　✧　✦</div>
          <div className="intro-gem intro-gem-one" aria-hidden="true">💎</div>
          <div className="intro-gem intro-gem-two" aria-hidden="true">💠</div>
          <div className="intro-gem intro-gem-three" aria-hidden="true">💎</div>
          <div className="intro-crown" aria-hidden="true">👑</div>
          <div className="intro-content">
            <div className="intro-logo"><img src="/logo.webp" alt="مملكة الجواهر" /></div>
            <p className="intro-kicker">عالم من السحر والتحديات ينتظرك</p>
            <div className="intro-hero-gem" aria-hidden="true">💎</div>
            <button className="intro-enter" onClick={() => setShowIntro(false)}>
              <span>اضغط للدخول</span><Play fill="currentColor" />
            </button>
            <p className="intro-foot">اجمع الجواهر… واصنع أسطورتك</p>
          </div>
          <div className="intro-bottom-glow" />
        </section>
      )}
      {!!page && page !== "profile" && (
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
      <div
        className="veil"
        style={{ display: page === "profile" ? "grid" : "none" }}
        onClick={(e) => { if (e.target === e.currentTarget) back(); }}
      >
        <section role="dialog" aria-label={titles.profile} className="panel pop profile">
          <div className="heading">
            <button className="orb" aria-label="رجوع" onClick={back}><X /></button>
            <h2>{titles.profile}</h2>
          </div>
          <div className="inside">{content.profile}</div>
        </section>
      </div>
      {msg && (
        <div key={msg} className="toast pop">
          {msg}
        </div>
      )}
      {showNotificationSetup && !showIntro && !level && (
        <div className="veil notification-setup-veil">
          <section className="panel pop notification-setup" role="dialog" aria-modal="true" aria-label="إعداد الإشعارات">
            <div className="notification-setup-icon"><Bell /></div>
            <h2>ابقَ على اطلاع بمملكة الجواهر</h2>
            <p>هل ترغب في عرض أخبار المستويات والعوالم والمميزات الجديدة؟ يمكنك تشغيل أو إيقاف صوت التنبيه متى شئت من الإعدادات.</p>
            <button className="action green" onClick={() => saveNotificationChoice(true,true)}>تفعيل الإشعارات والصوت</button>
            <button className="row" onClick={() => saveNotificationChoice(true,false)}>عرض الإشعارات دون صوت</button>
            <button className="plain notification-later" onClick={() => saveNotificationChoice(false,false)}>لا أرغب في الإشعارات الآن</button>
          </section>
        </div>
      )}
      {activationNotice && (
        <div className="veil grant-veil">
          <section className="panel pop grant-card">
            <div className="demo"><Check /></div>
            <h2>مبروك! تم تفعيل مميزاتك</h2>
            <p>تم إضافة المميزات التالية إلى حسابك على هذا الجهاز:</p>
            <div className="row"><b>{activationNotice.detail}</b></div>
            <div className="row"><span>النطاق</span><b>{activationNotice.grant.level ? "المستوى " + activationNotice.grant.level : "جميع المستويات"}</b></div>
            <div className="row"><span>تاريخ الانتهاء</span><b>{activationNotice.until}</b></div>
            <div className="row"><span>مدة الصلاحية</span><b>{Math.max(1,Math.ceil((activationNotice.grant.expiresAt-activationNotice.grant.issuedAt)/86400000))} يوم</b></div>
            <button className="action green" onClick={() => setActivationNotice(null)}>رائع، لنبدأ!</button>
          </section>
        </div>
      )}
    </div>
  );
}
