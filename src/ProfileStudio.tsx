import { useEffect, useMemo, useState } from "react";
import "./ProfileStudio.css";
import { Award, BadgeCheck, Crown, Gem, LockKeyhole, LogIn, LogOut, Share2, Trophy, UserRound } from "lucide-react";
import type { Player } from "./game";
import { cloudRequest, consumeAuthRedirect, currentSession, resetPassword, signIn, signOut, signUp, updatePassword, type CloudSession } from "./profileCloud";

type Category = "frame" | "background" | "name_frame" | "player_id" | "name_style";
type Cosmetic = { key: string; category: Category; name: string; price: number; hue: number; animated: boolean; sample: string; rarity: string; value?: string };
type Settings = { active_frame_key?: string | null; active_background_key?: string | null; active_name_frame_key?: string | null; active_name_color_key?: string | null; active_name_glow_key?: string | null; custom_player_id?: string | null; coin_balance?: number; stats_json?: any; player_state?: Partial<Player> };
const labels: Record<Category,string> = { frame:"إطارات الصور", background:"مظاهر وخلفيات", name_frame:"إطارات الاسم", player_id:"معرّفات مميزة", name_style:"ألوان وتوهج الاسم" };
const names = ["ملكي","أسطوري","الزمرد","الماس","الياقوت","النجوم","التنين","الفضاء","البرق","الكريستال","الشفق","العنقاء","العرش","الوهج","المجرة","اللؤلؤ"];
function makeCatalog(): Cosmetic[] {
  const items: Cosmetic[] = [];
  for (let i=0;i<80;i++) { const hue=(i*47+22)%360; items.push({key:"frame-"+String(i+1).padStart(2,"0"),category:"frame",name:"إطار "+names[i%names.length]+" "+(i+1),price:180+i*17,hue,animated:i%3!==1,sample:["✦","♛","❖","✧","✺"][i%5],rarity:i>65?"أسطوري":i>35?"ملحمي":"نادر"}); }
  for (let i=0;i<50;i++) { const hue=(i*59+12)%360; items.push({key:"background-"+String(i+1).padStart(2,"0"),category:"background",name:"خلفية "+names[i%names.length]+" "+(i+1),price:250+i*23,hue,animated:i%2===0,sample:["🌌","💎","🌠","🏰","🐉"][i%5],rarity:i>40?"أسطوري":i>20?"ملحمي":"نادر"}); }
  for (let i=0;i<40;i++) { const hue=(i*67+8)%360; items.push({key:"name-frame-"+String(i+1).padStart(2,"0"),category:"name_frame",name:"إطار اسم "+names[i%names.length]+" "+(i+1),price:120+i*15,hue,animated:i%2===0,sample:["♛","✧","❖","✦"][i%4],rarity:i>30?"أسطوري":"نادر"}); }
  for (let i=0;i<30;i++) { const id=["777","888","999","007","101","303","505","606","909","111"][i%10]+"-"+String(100+i*13).slice(-3); items.push({key:"player-id-"+String(i+1).padStart(2,"0"),category:"player_id",name:"معرّف "+id,price:900+i*90,hue:(i*43+28)%360,animated:i%4===0,sample:"ID",rarity:i>22?"أسطوري":"ملحمي",value:"KJ-"+id}); }
  for (let i=0;i<40;i++) { const hue=(i*41+5)%360; items.push({key:"name-style-"+String(i+1).padStart(2,"0"),category:"name_style",name:"هوية "+names[i%names.length]+" "+(i+1),price:150+i*19,hue,animated:i%2===0,sample:"Aa",rarity:i>30?"أسطوري":"نادر"}); }
  return items;
}
const catalog = makeCatalog();
type Milestone = {key:string;title:string;metric:"wins"|"level"|"score"|"played";at:number;tier:"silver"|"gold"|"legendary";description:string};
const milestones:Milestone[] = [
  {key:"first-win",title:"أول انتصار",metric:"wins",at:1,tier:"silver",description:"أكمل مستوى واحدًا"},
  {key:"five-wins",title:"صائد الجواهر",metric:"wins",at:5,tier:"silver",description:"أكمل 5 مستويات"},
  {key:"ten-wins",title:"مغامر نشيط",metric:"wins",at:10,tier:"silver",description:"أكمل 10 مستويات"},
  {key:"twenty-five-wins",title:"بطل المملكة",metric:"wins",at:25,tier:"gold",description:"أكمل 25 مستوى"},
  {key:"fifty-wins",title:"سيد العوالم",metric:"wins",at:50,tier:"gold",description:"أكمل 50 مستوى"},
  {key:"seventy-five-wins",title:"ملك الجواهر",metric:"wins",at:75,tier:"legendary",description:"أكمل 75 مستوى"},
  {key:"all-wins",title:"أسطورة الجواهر",metric:"wins",at:103,tier:"legendary",description:"أكمل المستويات الـ103"},
  {key:"level-25",title:"فاتح البوابات",metric:"level",at:25,tier:"silver",description:"بلغ المستوى 25"},
  {key:"level-60",title:"قاهر العوالم",metric:"level",at:60,tier:"gold",description:"بلغ المستوى 60"},
  {key:"level-103",title:"تاج الخلود",metric:"level",at:103,tier:"legendary",description:"بلغ المستوى الأسطوري 103"},
  {key:"score-100k",title:"جامع النقاط",metric:"score",at:100000,tier:"gold",description:"اجمع 100,000 نقطة"},
  {key:"games-100",title:"لاعب لا يهدأ",metric:"played",at:100,tier:"silver",description:"العب 100 جولة"}
];
function isMilestoneUnlocked(item:Milestone,stats:{bestLevel:number;wins:number;points:number;played:number}) {
  const value=item.metric==="wins"?stats.wins:item.metric==="level"?stats.bestLevel:item.metric==="score"?stats.points:stats.played;
  return value>=item.at;
}
function friendlyError(error: unknown) { return error instanceof Error ? error.message : "حدث خطأ غير متوقع."; }

export default function ProfileStudio({ player, playerId, onChange, toast }: { player: Player; playerId: string; onChange: (patch: Partial<Player>) => void; toast: (message: string) => void }) {
  const [session,setSession] = useState<CloudSession|null>(()=>currentSession());
  const [authMode,setAuthMode] = useState<"login"|"signup">("login");
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [busy,setBusy] = useState(false);
  const [authMessage,setAuthMessage] = useState("");
  const [recoveryMode,setRecoveryMode] = useState(()=>location.hash.includes("type=recovery"));
  const [newPassword,setNewPassword] = useState("");
  const [category,setCategory] = useState<Category>("frame");
  const [owned,setOwned] = useState<string[]>([]);
  const [ownedUntil,setOwnedUntil] = useState<Record<string,string|null>>({});
  const [purchaseItem,setPurchaseItem] = useState<Cosmetic|null>(null);
  const [durationUnit,setDurationUnit] = useState<"hour"|"day"|"month">("day");
  const [durationCount,setDurationCount] = useState(1);
  const [storeNow,setStoreNow] = useState(Date.now());
  const [settings,setSettings] = useState<Settings>({});
  const [history,setHistory] = useState<Array<{title:string;achieved_at:string}>>([]);
  const [cloudReady,setCloudReady] = useState(false);
  const [showAllHistory,setShowAllHistory] = useState(false);
  const [search,setSearch] = useState("");
  const [subtab,setSubtab] = useState<"store"|"achievements"|"account">("store");
  const playerStats = useMemo(()=>({bestLevel:Math.max(player.level,...player.won,1),gems:player.coins,points:player.totalScore||0,played:player.gamesPlayed||0,wins:player.won.length,streak:player.winStreak||0}),[player.level,player.won,player.coins,player.totalScore,player.gamesPlayed,player.winStreak]);
  useEffect(()=>{const timer=window.setInterval(()=>setStoreNow(Date.now()),30000);return()=>window.clearInterval(timer);},[]);
  const hasOwnedCosmetic=(key:string)=>owned.includes(key)&&(!ownedUntil[key]||new Date(ownedUntil[key]!).getTime()>storeNow);
  const selectedFrame = hasOwnedCosmetic(settings.active_frame_key||"") ? catalog.find(x=>x.key===settings.active_frame_key) : undefined;
  const selectedBackground = hasOwnedCosmetic(settings.active_background_key||"") ? catalog.find(x=>x.key===settings.active_background_key) : undefined;
  const selectedNameFrame = hasOwnedCosmetic(settings.active_name_frame_key||"") ? catalog.find(x=>x.key===settings.active_name_frame_key) : undefined;
  const selectedNameStyle = hasOwnedCosmetic(settings.active_name_color_key||"") ? catalog.find(x=>x.key===settings.active_name_color_key) : undefined;
  const selectedPlayerId = catalog.find(x=>x.category==="player_id"&&x.value===settings.custom_player_id);
  const currentId = selectedPlayerId&&hasOwnedCosmetic(selectedPlayerId.key) ? settings.custom_player_id! : playerId.slice(0,8).toUpperCase();

  async function loadCloud(active: CloudSession) {
    setCloudReady(false);
    try {
      await cloudRequest("/rest/v1/player_account_links?on_conflict=user_id", {method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify({user_id:active.user.id,player_id:playerId})});
      const results = await Promise.all([
        cloudRequest("/rest/v1/player_profile_cosmetics?select=cosmetic_key,category,price,acquired_at,expires_at&user_id=eq."+encodeURIComponent(active.user.id)+"&order=acquired_at.desc"),
        cloudRequest("/rest/v1/player_profile_settings?select=*&user_id=eq."+encodeURIComponent(active.user.id)+"&limit=1"),
        cloudRequest("/rest/v1/player_profile_achievements?select=title,achieved_at&user_id=eq."+encodeURIComponent(active.user.id)+"&order=achieved_at.desc&limit=30")
      ]);
      const items=results[0], profiles=results[1], achievements=results[2];
      const cosmeticRows=Array.isArray(items)?items:[];
      setOwned(cosmeticRows.filter((x:any)=>!x.expires_at||new Date(x.expires_at).getTime()>Date.now()).map((x:any)=>x.cosmetic_key));
      setOwnedUntil(Object.fromEntries(cosmeticRows.map((x:any)=>[x.cosmetic_key,x.expires_at||null])));
      const saved = Array.isArray(profiles)&&profiles[0] ? profiles[0] as Settings : null;
      if (saved) {
        setSettings(saved);
        if (saved.player_state && typeof saved.player_state === "object" && Object.keys(saved.player_state).length) onChange(saved.player_state);
        if (Number.isFinite(Number(saved.coin_balance))) onChange({coins:Number(saved.coin_balance)});
      } else {
        const initialSettings = {user_id:active.user.id,coin_balance:player.coins,stats_json:playerStats,player_state:player,updated_at:new Date().toISOString()};
        await cloudRequest("/rest/v1/player_profile_settings?on_conflict=user_id",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(initialSettings)});
        setSettings(initialSettings);
      }
      setHistory(Array.isArray(achievements)?achievements:[]);
      const unlocks = milestones.filter(x=>isMilestoneUnlocked(x,playerStats));
      if (unlocks.length) {
        await cloudRequest("/rest/v1/player_profile_achievements?on_conflict=user_id,achievement_key",{method:"POST",headers:{Prefer:"resolution=ignore-duplicates,return=minimal"},body:JSON.stringify(unlocks.map(x=>({user_id:active.user.id,achievement_key:x.key,title:x.title})))});
        const refreshed = await cloudRequest("/rest/v1/player_profile_achievements?select=title,achieved_at&user_id=eq."+encodeURIComponent(active.user.id)+"&order=achieved_at.desc&limit=30");
        setHistory(Array.isArray(refreshed)?refreshed:[]);
      }
      setCloudReady(true);
    } catch(error) { setCloudReady(false); toast("تعذر مزامنة الملف الشخصي: "+friendlyError(error)); }
  }
  useEffect(()=>{let active=true;consumeAuthRedirect().then(value=>{if(!active)return;setSession(value);if(value)void loadCloud(value);}).catch(e=>{if(active)setAuthMessage(friendlyError(e));});return()=>{active=false;};},[]);
  useEffect(()=>{
    if(!session||!cloudReady)return;
    const timer=window.setTimeout(()=>{void cloudRequest("/rest/v1/player_profile_settings?on_conflict=user_id",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify({user_id:session.user.id,coin_balance:player.coins,stats_json:playerStats,player_state:player,updated_at:new Date().toISOString()})}).catch(e=>toast("تعذر حفظ إحصائيات الحساب: "+friendlyError(e)));},500);
    return()=>window.clearTimeout(timer);
  },[session,cloudReady,player]);
  useEffect(()=>{
    if(!session||!cloudReady)return;
    const unlocks=milestones.filter(x=>isMilestoneUnlocked(x,playerStats));
    if(!unlocks.length)return;
    let active=true;
    void cloudRequest("/rest/v1/player_profile_achievements?on_conflict=user_id,achievement_key",{method:"POST",headers:{Prefer:"resolution=ignore-duplicates,return=minimal"},body:JSON.stringify(unlocks.map(x=>({user_id:session.user.id,achievement_key:x.key,title:x.title})))})
      .then(()=>cloudRequest("/rest/v1/player_profile_achievements?select=title,achieved_at&user_id=eq."+encodeURIComponent(session.user.id)+"&order=achieved_at.desc&limit=30"))
      .then(rows=>{if(active)setHistory(Array.isArray(rows)?rows:[]);})
      .catch(e=>toast("تعذر مزامنة سجل الإنجازات: "+friendlyError(e)));
    return()=>{active=false;};
  },[session,cloudReady,playerStats]);
  async function submitAuth() {
    if(!email.trim()||!password){setAuthMessage("أدخل البريد الإلكتروني وكلمة المرور.");return;}
    if(password.length<8){setAuthMessage("يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.");return;}
    setBusy(true);setAuthMessage("");
    try {
      if(authMode==="signup") {
        const result=await signUp(email.trim(),password);
        if(result.session){setSession(result.session);await loadCloud(result.session);setAuthMessage("تم إنشاء الحساب بنجاح.");}
        else setAuthMessage("تم إنشاء طلب الحساب. افتح رسالة تأكيد البريد ثم ارجع إلى اللعبة وسجّل الدخول.");
      } else {
        const next=await signIn(email.trim(),password);setSession(next);await loadCloud(next);setAuthMessage("تم تسجيل الدخول ومزامنة الملف الشخصي.");
      }
    } catch(e){setAuthMessage(friendlyError(e));}
    finally{setBusy(false);}
  }
  async function doReset(){if(!email.trim())return setAuthMessage("أدخل بريدك الإلكتروني أولًا.");setBusy(true);try{await resetPassword(email.trim());setAuthMessage("إذا كان البريد مسجلاً، سيصلك رابط استعادة كلمة المرور.");}catch(e){setAuthMessage(friendlyError(e));}finally{setBusy(false);}}
  async function saveNewPassword(){if(newPassword.length<8)return setAuthMessage("يجب أن تتكون كلمة المرور الجديدة من 8 أحرف على الأقل.");setBusy(true);try{await updatePassword(newPassword);setRecoveryMode(false);setNewPassword("");setAuthMessage("تم تحديث كلمة المرور بنجاح.");}catch(e){setAuthMessage(friendlyError(e));}finally{setBusy(false);}}
  async function updateSettings(patch: Partial<Settings>) {
    if(!session)return toast("سجّل الدخول لحفظ المظهر على حسابك.");
    const next={...settings,...patch,user_id:session.user.id,updated_at:new Date().toISOString()};
    const safeSettings={...next}; delete safeSettings.coin_balance;
    try {
      await cloudRequest("/rest/v1/player_profile_settings?on_conflict=user_id",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(safeSettings)});
      setSettings(next);toast("تم حفظ مظهر الملف الشخصي في حسابك.");
    } catch(e){toast("تعذر حفظ التغيير: "+friendlyError(e));}
  }
  function buy(item:Cosmetic): void {
    if(!session)return toast("أنشئ حسابًا بالبريد الإلكتروني أو سجّل الدخول أولًا لتتمكن من الشراء وحفظ المقتنيات.");
    setDurationUnit("day");
    setDurationCount(1);
    setPurchaseItem(item);
  }
  const durationUnitPrice = durationUnit==="hour" ? 1000 : durationUnit==="day" ? 50000 : 200000;
  const durationTotal = durationUnitPrice * durationCount;
  const durationLabel = durationUnit==="hour" ? "ساعة" : durationUnit==="day" ? "يوم" : "شهر";
  async function confirmCosmeticPurchase(): Promise<void> {
    if(!purchaseItem||!session)return;
    if(durationCount<1||!Number.isInteger(durationCount))return toast("اختر مدة صحيحة.");
    if(player.coins<durationTotal)return toast("رصيدك غير كافٍ. تحتاج "+durationTotal.toLocaleString("ar-SA")+" جوهرة.");
    setBusy(true);
    try {
      const result=await cloudRequest("/functions/v1/kingdom-api",{method:"POST",body:JSON.stringify({
        action:"cosmetic_purchase",
        player_id:playerId,
        cosmetic_key:purchaseItem.key,
        category:purchaseItem.category==="name_style"?"name_color":purchaseItem.category,
        duration_unit:durationUnit,
        duration_count:durationCount
      })});
      const balance=Number(result?.balance);
      const expiresAt=String(result?.expires_at||"");
      if(!Number.isFinite(balance)||!expiresAt)throw new Error("استجابة الشراء غير مكتملة.");
      setOwned(old=>old.includes(purchaseItem.key)?old:[...old,purchaseItem.key]);
      setOwnedUntil(old=>({...old,[purchaseItem.key]:expiresAt}));
      onChange({coins:balance});
      const item=purchaseItem;
      setPurchaseItem(null);
      const patch:Partial<Settings> = item.category==="frame"?{active_frame_key:item.key}:item.category==="background"?{active_background_key:item.key}:item.category==="name_frame"?{active_name_frame_key:item.key}:item.category==="player_id"?{custom_player_id:item.value}:{active_name_color_key:item.key,active_name_glow_key:item.key};
      await updateSettings(patch);
      toast("تم شراء "+item.name+" لمدة "+durationCount+" "+durationLabel+" بنجاح. ينتهي في "+new Date(expiresAt).toLocaleString("ar-SA"));
    } catch(e){toast("لم تكتمل عملية الشراء: "+friendlyError(e));}
    finally{setBusy(false);}
  }
  async function equip(item:Cosmetic): Promise<void> {
    if(!hasOwnedCosmetic(item.key))return buy(item);
    const patch:Partial<Settings> = item.category==="frame"?{active_frame_key:item.key}:item.category==="background"?{active_background_key:item.key}:item.category==="name_frame"?{active_name_frame_key:item.key}:item.category==="player_id"?{custom_player_id:item.value}:{active_name_color_key:item.key};
    await updateSettings(patch);
  }
  async function shareCard() {
    const text = "مملكة الجواهر 👑\n"+(player.name||"بطل جديد")+"\nالمعرّف: "+currentId+"\nالمستوى: "+playerStats.bestLevel+"\nالانتصارات: "+playerStats.wins+"\nالنقاط: "+playerStats.points.toLocaleString("ar-SA");
    try { if(navigator.share) await navigator.share({title:"بطاقة لاعب مملكة الجواهر",text}); else {await navigator.clipboard.writeText(text);toast("تم نسخ بطاقة اللاعب لمشاركتها.");} } catch {}
  }
  const filtered = catalog.filter(x=>x.category===category && (!search || x.name.includes(search) || x.key.includes(search)));
  const ownedCount = owned.filter(key=>hasOwnedCosmetic(key)).length;
  const previewStyle = selectedBackground ? {background:"radial-gradient(circle at 20% 15%,hsla("+selectedBackground.hue+",90%,75%,.45),transparent 42%),linear-gradient(135deg,hsl("+selectedBackground.hue+" 65% 28%),#160a35 85%)"} : {};
  const nameStyle = selectedNameStyle ? {color:"hsl("+selectedNameStyle.hue+" 95% 78%)",textShadow:"0 0 7px hsl("+selectedNameStyle.hue+" 100% 65%),0 0 18px hsl("+selectedNameStyle.hue+" 100% 50%)"} : {};
  const nameFrameStyle = selectedNameFrame ? {padding:"3px 9px",border:"1px solid hsl("+selectedNameFrame.hue+" 95% 75%)",borderRadius:"12px",background:"linear-gradient(135deg,hsl("+selectedNameFrame.hue+" 70% 30% / .8),#160a35)"} : {};
  const avatarStyle = selectedFrame ? {borderColor:"hsl("+selectedFrame.hue+" 95% 72%)",boxShadow:"0 0 0 3px hsl("+selectedFrame.hue+" 85% 45%),0 0 22px hsl("+selectedFrame.hue+" 100% 65%)"} : {};
  return <section className="profile-studio" dir="rtl">
    <div className="profile-showcase" style={previewStyle}>
      <div className="profile-showcase-top"><span className="profile-kicker"><Crown size={15}/> بطاقة البطل</span><span className="profile-level-chip">المستوى {playerStats.bestLevel} / 103</span></div>
      <div className="profile-hero-main">
        <div className={"profile-avatar-wrap "+(selectedFrame?.animated?"is-animated":"")} style={{"--cosmetic-hue":(selectedFrame?.hue||45)+"deg"} as React.CSSProperties & {"--cosmetic-hue": string}}>
          <img src={player.face} alt="صورة اللاعب" style={avatarStyle}/><span className="profile-avatar-crown">♛</span>
        </div>
        <div className="profile-hero-info">
          <div className={"profile-player-name "+(selectedNameFrame?.animated?"name-animated":"")} style={{...nameStyle,...nameFrameStyle,"--cosmetic-hue":(selectedNameFrame?.hue||selectedNameStyle?.hue||45)+"deg"} as React.CSSProperties & {"--cosmetic-hue": string}}>{player.name||"بطل المملكة"}</div>
          <div className="profile-id-line">ID: {currentId}</div>
          <div className="profile-title-line">{playerStats.wins>=103?"أسطورة الجواهر":playerStats.wins>=50?"سيد العوالم":playerStats.wins>=10?"بطل المملكة":"مغامر المملكة"}</div>
        </div>
      </div>
      <div className="profile-progress-caption"><span>تقدم إنجاز المستويات</span><b>{playerStats.wins.toLocaleString("ar-SA")} / 103</b></div>
      <div className="profile-level-progress" aria-label={"أكملت "+playerStats.wins+" من 103 مستويات"}><span style={{width:Math.min(100,playerStats.wins/103*100)+"%"}}/></div>
      <div className="profile-showcase-bottom"><span><Gem size={14}/> {player.coins.toLocaleString("ar-SA")} جوهرة</span><span><Trophy size={14}/> {playerStats.wins} انتصار</span><button type="button" onClick={()=>void shareCard()}><Share2 size={14}/> مشاركة البطاقة</button></div>
    </div>
    <div className="profile-stats-grid">
      {[[playerStats.bestLevel,"أعلى مستوى","🏆"],[playerStats.gems.toLocaleString("ar-SA"),"الجواهر","💎"],[playerStats.points.toLocaleString("ar-SA"),"مجموع النقاط","⭐"],[playerStats.played,"مرات اللعب","🎮"],[playerStats.wins,"الانتصارات","👑"],[playerStats.streak,"سلسلة الفوز","🔥"]].map(([value,label,icon])=><div className="profile-stat" key={String(label)}><span>{icon}</span><b>{value}</b><small>{label}</small></div>)}
    </div>
    <div className="profile-cloud-status">{session?<><BadgeCheck size={16}/> الحساب متصل · {session.user.email||"حساب اللاعب"} <button type="button" onClick={async()=>{await signOut();setSession(null);setCloudReady(false);setOwned([]);setOwnedUntil({});setSettings({});toast("تم تسجيل الخروج.");}}><LogOut size={14}/> خروج</button></>:<><LockKeyhole size={16}/> اربط حسابك لحفظ المشتريات والإحصائيات بين الأجهزة</>}</div>
    {!session&&<div className="profile-auth-card">
      <div className="profile-auth-title"><UserRound/><div><b>{authMode==="login"?"تسجيل الدخول إلى حسابك":"إنشاء حساب لاعب جديد"}</b><small>بياناتك ومقتنياتك تبقى معك عند تغيير الهاتف</small></div></div>
      {recoveryMode ? <>
        <p className="profile-auth-message">أدخل كلمة المرور الجديدة لحسابك.</p>
        <input type="password" autoComplete="new-password" placeholder="كلمة المرور الجديدة" value={newPassword} onChange={e=>setNewPassword(e.target.value)}/>
        <button className="action green" disabled={busy} onClick={()=>void saveNewPassword()}>{busy?"جارٍ الحفظ…":"حفظ كلمة المرور الجديدة"}</button>
      </> : <>
        <div className="profile-auth-actions">
          <button type="button" className="active">البريد الإلكتروني</button>
        </div>
        <input type="email" autoComplete="email" placeholder="البريد الإلكتروني" value={email} onChange={e=>setEmail(e.target.value)}/>
        <input type="password" autoComplete={authMode==="login"?"current-password":"new-password"} placeholder="كلمة المرور (8 أحرف على الأقل)" value={password} onChange={e=>setPassword(e.target.value)}/>
        <button className="action green" disabled={busy} onClick={()=>void submitAuth()}>{busy?"جارٍ التنفيذ…":authMode==="login"?"دخول ومزامنة الحساب":"إنشاء الحساب"}</button>
        <div className="profile-auth-actions"><button type="button" onClick={()=>{setAuthMode(v=>v==="login"?"signup":"login");setAuthMessage("");}}>{authMode==="login"?"إنشاء حساب جديد":"لدي حساب بالفعل"}</button><button type="button" onClick={()=>void doReset()}>نسيت كلمة المرور؟</button></div>
      </>}
      {authMessage&&<p className="profile-auth-message">{authMessage}</p>}
    </div>}
    <div className="profile-subnav">
      <button className={subtab==="store"?"active":""} onClick={()=>setSubtab("store")}><Gem size={15}/> متجر المظاهر</button>
      <button className={subtab==="achievements"?"active":""} onClick={()=>setSubtab("achievements")}><Award size={15}/> الإنجازات</button>
      <button className={subtab==="account"?"active":""} onClick={()=>setSubtab("account")}><UserRound size={15}/> الحساب</button>
    </div>
    {subtab==="store"&&<div className="profile-store">
      <div className="profile-store-head"><div><h3>متجر هوية اللاعب</h3><p>240 قطعة لتصميم ملفك كما تحب • مشترياتك مرتبطة بحسابك</p></div><strong className="profile-store-balance"><Gem size={18}/>{player.coins.toLocaleString("ar-SA")} <small>جوهرة</small></strong></div>
      <div className="profile-duration-prices"><span>⏱️ الساعة <b>1,000</b></span><span>📅 اليوم <b>50,000</b></span><span>👑 الشهر <b>200,000</b></span></div>
      {!session&&<div className="profile-store-login-note"><LockKeyhole/><div><b>الشراء متاح لأصحاب الحسابات</b><small>سجّل الدخول أو أنشئ حسابًا بالبريد الإلكتروني بالأعلى لتحفظ مشترياتك وتستخدمها على أي جهاز.</small></div></div>}
      <div className="profile-store-categories">{(Object.keys(labels) as Category[]).map(key=><button type="button" key={key} className={category===key?"active":""} onClick={()=>setCategory(key)}>{labels[key]} <small>{catalog.filter(x=>x.category===key).length}</small></button>)}</div>
      <input className="profile-search" placeholder="ابحث عن مظهر أو إطار…" value={search} onChange={e=>setSearch(e.target.value)}/>
      <div className="profile-cosmetic-grid">{filtered.map(item=>{const expires=ownedUntil[item.key];const isOwned=hasOwnedCosmetic(item.key);const isExpired=!!expires&&new Date(expires).getTime()<=storeNow;const activeKey=isOwned&&(item.category==="frame"?settings.active_frame_key===item.key:item.category==="background"?settings.active_background_key===item.key:item.category==="name_frame"?settings.active_name_frame_key===item.key:item.category==="player_id"?settings.custom_player_id===item.value:settings.active_name_color_key===item.key);return <article className={"profile-cosmetic-card "+(item.animated?"animated ":"")+(activeKey?"equipped":"")+(isExpired?" expired":"")} key={item.key} style={{"--cosmetic-hue":item.hue+"deg"} as React.CSSProperties & {"--cosmetic-hue": string}}><div className={"profile-cosmetic-preview art-"+item.category} aria-hidden="true">{item.category==="player_id"?<span className="mini-id">{item.value}</span>:item.category==="name_style"?<span className="mini-name">Aa</span>:item.category==="name_frame"?<span className="art-name-sample">Aa</span>:<span className="art-crystal">✦</span>}</div><b>{item.name}</b><small>{item.rarity}{item.animated?" · متحرك":""}</small>{isOwned?<small className="profile-cosmetic-expiry">{expires?"نشط حتى "+new Date(expires).toLocaleDateString("ar-SA"):"مملوك دائمًا"}</small>:isExpired?<small className="profile-cosmetic-expiry expired-label">انتهت الصلاحية • جدّد الآن</small>:<small className="profile-cosmetic-expiry">اختر مدة التفعيل</small>}{activeKey?<div className="profile-cosmetic-actions"><button type="button" disabled>مجهز حاليًا</button><button type="button" disabled={busy||!session} onClick={()=>buy(item)}>تمديد المدة</button></div>:isOwned?<div className="profile-cosmetic-actions"><button type="button" disabled={busy||!session} onClick={()=>void equip(item)}>تجهيز</button><button type="button" disabled={busy||!session} onClick={()=>buy(item)}>تمديد المدة</button></div>:<button type="button" disabled={busy||!session} onClick={()=>buy(item)}>{isExpired?"تجديد الميزة":"اختيار المدة والشراء"} <span><Gem size={12}/> من 1,000</span></button>}</article>;})}</div>
      <p className="profile-store-foot">المملوك النشط: {ownedCount} قطعة · تُحفظ المشتريات على حسابك ويمكن استعادتها بعد تسجيل الدخول من جهاز آخر.</p>
      {purchaseItem&&<div className="profile-purchase-backdrop" role="presentation" onClick={e=>{if(e.target===e.currentTarget&&!busy)setPurchaseItem(null);}}><section className="profile-purchase-modal" role="dialog" aria-modal="true" aria-label="اختيار مدة الشراء"><button type="button" className="profile-purchase-close" disabled={busy} onClick={()=>setPurchaseItem(null)}>×</button><div className="profile-purchase-emblem">{purchaseItem.sample}</div><span className="profile-purchase-kicker">متجر هوية اللاعب • تفعيل مؤقت</span><h3>{purchaseItem.name}</h3><p>اختر مدة الميزة. عند التجديد تُضاف المدة الجديدة إلى نهاية المدة الحالية.</p><div className="profile-duration-options"><button type="button" className={durationUnit==="hour"?"active":""} onClick={()=>setDurationUnit("hour")}>ساعة <b>1,000</b></button><button type="button" className={durationUnit==="day"?"active":""} onClick={()=>setDurationUnit("day")}>يوم <b>50,000</b></button><button type="button" className={durationUnit==="month"?"active":""} onClick={()=>setDurationUnit("month")}>شهر <b>200,000</b></button></div><div className="profile-duration-count"><button type="button" disabled={durationCount<=1} onClick={()=>setDurationCount(v=>Math.max(1,v-1))}>−</button><div><small>عدد {durationLabel}</small><b>{durationCount}</b></div><button type="button" disabled={durationCount>=(durationUnit==="hour"?720:durationUnit==="day"?365:24)} onClick={()=>setDurationCount(v=>Math.min(durationUnit==="hour"?720:durationUnit==="day"?365:24,v+1))}>+</button></div><div className="profile-duration-total"><span>الإجمالي</span><strong><Gem size={19}/>{durationTotal.toLocaleString("ar-SA")} جوهرة</strong></div><small className="profile-duration-balance">رصيدك الحالي: {player.coins.toLocaleString("ar-SA")} • المتبقي بعد الشراء: {Math.max(0,player.coins-durationTotal).toLocaleString("ar-SA")}</small><button type="button" className="profile-duration-confirm" disabled={busy||player.coins<durationTotal} onClick={()=>void confirmCosmeticPurchase()}>{busy?"جارٍ تنفيذ الشراء بأمان…":"تأكيد الشراء وتفعيل الميزة"}</button>{player.coins<durationTotal&&<small className="profile-duration-insufficient">رصيدك لا يكفي. اشحن رصيدك أولًا.</small>}</section></div>}
    </div>}
    {subtab==="achievements"&&<div className="profile-achievements"><h3>أوسمة المملكة وإنجازاتك</h3><p>تُفتح الأوسمة تلقائيًا عند تحقيق شروطها الفعلية في اللعب.</p><div className="profile-achievement-grid">{milestones.map(item=>{const done=isMilestoneUnlocked(item,playerStats);const current=item.metric==="wins"?playerStats.wins:item.metric==="level"?playerStats.bestLevel:item.metric==="score"?playerStats.points:playerStats.played;const metricLabel=item.metric==="wins"?"انتصار":item.metric==="level"?"مستوى":item.metric==="score"?"نقطة":"جولة";return <div className={"profile-achievement "+(done?"unlocked":"")+" tier-"+item.tier} key={item.key}><span>{done?(item.tier==="legendary"?"👑":item.tier==="gold"?"🏅":"🥈"):"🔒"}</span><div><b>{item.title}</b><small>{item.description} · {item.tier==="legendary"?"أسطوري":item.tier==="gold"?"ذهبي":"فضي"}</small></div><strong>{done?"مفتوح":current.toLocaleString("ar-SA")+" / "+item.at.toLocaleString("ar-SA")+" "+metricLabel}</strong></div>;})}</div><h3>سجل الإنجازات</h3>{history.length?<div className="profile-history">{history.slice(0,showAllHistory?30:5).map((x,i)=><div key={x.title+i}><Award size={15}/><span>{x.title}</span><time>{new Date(x.achieved_at).toLocaleDateString("ar-SA")}</time></div>)}</div>:<p className="profile-empty">سجّل الدخول وابدأ بتحقيق الانتصارات ليظهر سجل إنجازاتك.</p>}{history.length>5&&<button className="plain" onClick={()=>setShowAllHistory(v=>!v)}>{showAllHistory?"عرض أقل":"عرض السجل كاملًا"}</button>}</div>}
    {subtab==="account"&&<div className="profile-account-panel"><h3>حسابك ومزامنة المملكة</h3><div className="profile-account-row"><span>حالة الحساب</span><b>{session?"متصل":"ضيف على هذا الجهاز"}</b></div><div className="profile-account-row"><span>معرّف اللاعب الأساسي</span><b>{playerId.slice(0,12).toUpperCase()}</b></div><div className="profile-account-row"><span>المعرّف المميز</span><b>{currentId}</b></div><div className="profile-account-row"><span>المقتنيات المحفوظة</span><b>{ownedCount}</b></div><p>عند تسجيل الدخول بنفس البريد على جهاز آخر، يتم تحميل المظاهر والإطارات والإنجازات من قاعدة البيانات.</p>{!session&&<button className="action green" onClick={()=>setSubtab("store")}><LogIn size={16}/> سجّل الدخول للمتابعة</button>}</div>}
  </section>;
}
