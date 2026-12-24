import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const PUBLIC_KEY = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || SERVICE_KEY;
const FEATURES = new Set([
  "photoTheme","voiceTexts","music","doubleCoins","bonusCoins","extraTime15","extraTime30",
  "doubleScore","tripleScore","autoHint","instantHint","freeRetry","freeSkip","startingBoosts",
  "doublePower","discountShop","themeEmerald","themeIce","themeRuby","themeGold","themeSpace",
  "victoryEffects","extraDailyGift","doubleTaskRewards","vipBadge","profileFrame","avatarPack",
  "customTheme","unlockAllWorlds","challengeMode","hardMode","relaxedMode","extraLives","comboBoost","coinMagnet"
]);

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-admin-key",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store"
};

function reply(status: number, data: unknown) {
  return new Response(JSON.stringify(data), { status, headers: cors });
}
async function digest(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes)).map(v => v.toString(16).padStart(2, "0")).join("");
}
function makeCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  return "KJ-" + Array.from(bytes).map(v => v.toString(16).padStart(2, "0")).join("").toUpperCase();
}
async function db(path: string, init: RequestInit = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SERVICE_KEY,
      authorization: `Bearer ${SERVICE_KEY}`,
      "content-type": "application/json",
      ...(init.headers || {})
    }
  });
  const raw = await response.text();
  if (!response.ok) throw new Error(`db_${response.status}:${raw.slice(0, 300)}`);
  return raw ? JSON.parse(raw) : null;
}
async function findPlayerByPublicId(searchId:string) {
  if(!/^[a-zA-Z0-9_-]{6,80}$/.test(searchId))return {playerId:"",customId:"",error:"invalid"};
  const customRows=await db(`player_profile_settings?select=user_id,custom_player_id&custom_player_id=ilike.${encodeURIComponent(searchId)}&limit=2`);
  if(Array.isArray(customRows)&&customRows.length>1)return {playerId:"",customId:"",error:"ambiguous"};
  if(Array.isArray(customRows)&&customRows[0]){
    const links=await db(`player_account_links?select=player_id&user_id=eq.${encodeURIComponent(customRows[0].user_id)}&limit=1`);
    return {playerId:Array.isArray(links)&&links[0]?String(links[0].player_id):"",customId:String(customRows[0].custom_player_id||""),error:""};
  }
  const matches=await db(`kingdom_leaderboard?select=player_id&player_id=ilike.${encodeURIComponent(searchId)}%&limit=2`);
  if(Array.isArray(matches)&&matches.length>1)return {playerId:"",customId:"",error:"ambiguous"};
  return {playerId:Array.isArray(matches)&&matches[0]?String(matches[0].player_id):"",customId:"",error:""};
}
async function getPublicPlayerProfile(playerId:string, customId?:string) {
  const rows=await db(`kingdom_leaderboard?select=player_id,display_name,avatar_url,best_level,total_score&player_id=eq.${encodeURIComponent(playerId)}&limit=1`);
  if(!Array.isArray(rows)||!rows[0])return null;
  const links=await db(`player_account_links?select=user_id&player_id=eq.${encodeURIComponent(playerId)}&limit=1`);
  let settings:any=null;
  if(Array.isArray(links)&&links[0]?.user_id){
    const saved=await db(`player_profile_settings?select=custom_player_id,active_frame_key,active_background_key,active_name_frame_key,stats_json,player_state&user_id=eq.${encodeURIComponent(links[0].user_id)}&limit=1`);
    settings=Array.isArray(saved)?saved[0]:null;
  }
  const stats=settings?.stats_json&&typeof settings.stats_json==="object"?settings.stats_json:{};
  const state=settings?.player_state&&typeof settings.player_state==="object"?settings.player_state:{};
  return {
    display_id:customId||settings?.custom_player_id||String(rows[0].player_id).slice(0,8).toUpperCase(),
    display_name:rows[0].display_name,
    avatar_url:rows[0].avatar_url,
    best_level:Number(rows[0].best_level||1),
    total_score:Number(rows[0].total_score||0),
    wins:Number(stats.wins??(Array.isArray(state.won)?state.won.length:0)),
    games_played:Number(stats.played??state.gamesPlayed??0),
    active_frame_key:settings?.active_frame_key||null,
    active_background_key:settings?.active_background_key||null,
    active_name_frame_key:settings?.active_name_frame_key||null
  };
}
async function requireAdmin(req: Request, purpose: "coin" | "feature" | "settings" = "settings") {
  const key = req.headers.get("x-admin-key") || "";
  if (key.length < 6) return false;
  const rows = await db("game_admin_config?select=admin_key_hash,coin_admin_key_hash,feature_admin_key_hash&id=eq.true");
  if (!Array.isArray(rows) || rows.length !== 1) return false;
  const row = rows[0];
  const hash = await digest(key);
  if (purpose === "coin") return row.coin_admin_key_hash === hash;
  if (purpose === "feature") return row.feature_admin_key_hash === hash;
  return row.admin_key_hash === hash || row.coin_admin_key_hash === hash || row.feature_admin_key_hash === hash;
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const data = req.method === "GET" ? Object.fromEntries(new URL(req.url).searchParams) : await req.json();
    const action = String(data.action || "");
    if (action === "leaderboard") {
      const rows = await db("kingdom_leaderboard?select=display_name,avatar_url,best_level,total_score&order=best_level.desc,total_score.desc&limit=50");
      return reply(200, { players: rows || [] });
    }
    if (action === "player_search") {
      const searchId=String(data.player_id||"").trim();
      const found=await findPlayerByPublicId(searchId);
      if(found.error==="invalid")return reply(400,{error:"invalid_player_id",message:"أدخل معرّفًا صحيحًا مكوّنًا من 6 أحرف على الأقل."});
      if(found.error==="ambiguous")return reply(409,{error:"ambiguous_player",message:"المعرّف غير فريد. أدخل المعرّف كاملًا."});
      if(!found.playerId)return reply(404,{error:"player_not_found",message:"لم نعثر على لاعب بهذا المعرّف. تأكد من ID وأن اللاعب سجّل اسمه في اللعبة."});
      const profile=await getPublicPlayerProfile(found.playerId,found.customId||undefined);
      if(!profile)return reply(404,{error:"player_not_found",message:"لم يتم العثور على ملف اللاعب."});
      return reply(200,{profile});
    }
    if (action === "friends_list") {
      const playerId=String(data.player_id||"");
      if(!/^[a-zA-Z0-9_-]{8,80}$/.test(playerId))return reply(400,{error:"invalid_player"});
      const links=await db(`kingdom_player_friends?select=friend_player_id,created_at&player_id=eq.${encodeURIComponent(playerId)}&order=created_at.desc&limit=100`);
      const ids=Array.isArray(links)?links.map((x:any)=>String(x.friend_player_id)):[];
      const friends=(await Promise.all(ids.map(id=>getPublicPlayerProfile(id)))).filter(Boolean);
      return reply(200,{friends});
    }
    if (action === "friends_add") {
      const playerId=String(data.player_id||""),friendDisplayId=String(data.friend_display_id||"").trim();
      const displayName=String(data.display_name||"").trim().slice(0,24);
      const bestLevel=Number(data.best_level),totalScore=Number(data.total_score);
      const avatarUrl=["/a0.webp","/a1.webp","/a2.webp","/a3.webp"].includes(String(data.avatar_url||""))?String(data.avatar_url):null;
      if(!/^[a-zA-Z0-9_-]{8,80}$/.test(playerId)||!/^[a-zA-Z0-9_-]{6,80}$/.test(friendDisplayId))return reply(400,{error:"invalid_friend",message:"لا يمكن إضافة هذا المعرّف."});
      if(displayName.length<2||!Number.isInteger(bestLevel)||bestLevel<1||bestLevel>103||!Number.isSafeInteger(totalScore)||totalScore<0||totalScore>1000000000)return reply(400,{error:"invalid_profile",message:"أكمل اسمك وبيانات ملفك أولًا."});
      const found=await findPlayerByPublicId(friendDisplayId);
      if(found.error==="ambiguous")return reply(409,{error:"ambiguous_player",message:"المعرّف غير فريد. أدخل المعرّف كاملًا."});
      const friendId=found.playerId;
      if(!friendId||friendId===playerId)return reply(400,{error:"invalid_friend",message:"لا يمكن إضافة هذا اللاعب."});
      const target=await getPublicPlayerProfile(friendId,found.customId||undefined);
      if(!target)return reply(404,{error:"friend_not_found",message:"لم يعد ملف اللاعب متاحًا."});
      const existing=await db(`kingdom_leaderboard?select=best_level,total_score&player_id=eq.${encodeURIComponent(playerId)}&limit=1`);
      const old=Array.isArray(existing)?existing[0]:null;
      const own={player_id:playerId,display_name:displayName,avatar_url:avatarUrl,best_level:Math.max(bestLevel,Number(old?.best_level||1)),total_score:Math.max(totalScore,Number(old?.total_score||0)),updated_at:new Date().toISOString()};
      await db("kingdom_leaderboard?on_conflict=player_id",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(own)});
      await db("kingdom_player_friends?on_conflict=player_id,friend_player_id",{method:"POST",headers:{Prefer:"resolution=ignore-duplicates,return=minimal"},body:JSON.stringify([{player_id:playerId,friend_player_id:friendId},{player_id:friendId,friend_player_id:playerId}])});
      return reply(200,{ok:true});
    }
    if (action === "friends_remove") {
      const playerId=String(data.player_id||""),friendDisplayId=String(data.friend_display_id||"").trim();
      if(!/^[a-zA-Z0-9_-]{8,80}$/.test(playerId)||!/^[a-zA-Z0-9_-]{6,80}$/.test(friendDisplayId))return reply(400,{error:"invalid_friend"});
      const found=await findPlayerByPublicId(friendDisplayId);
      if(!found.playerId)return reply(404,{error:"friend_not_found",message:"لم يتم العثور على هذا الصديق."});
      const friendId=found.playerId;
      await db(`kingdom_player_friends?player_id=eq.${encodeURIComponent(playerId)}&friend_player_id=eq.${encodeURIComponent(friendId)}`,{method:"DELETE",headers:{Prefer:"return=minimal"}});
      await db(`kingdom_player_friends?player_id=eq.${encodeURIComponent(friendId)}&friend_player_id=eq.${encodeURIComponent(playerId)}`,{method:"DELETE",headers:{Prefer:"return=minimal"}});
      return reply(200,{ok:true});
    }
    if (action === "leaderboard_submit") {
      const playerId = String(data.player_id || "");
      const displayName = String(data.display_name || "").trim().slice(0, 24);
      const avatarUrl = ["/a0.webp", "/a1.webp", "/a2.webp", "/a3.webp"].includes(String(data.avatar_url || "")) ? String(data.avatar_url) : null;
      const bestLevel = Number(data.best_level);
      const totalScore = Number(data.total_score);
      if (!/^[a-zA-Z0-9_-]{8,80}$/.test(playerId) || displayName.length < 2 || !Number.isInteger(bestLevel) || bestLevel < 1 || bestLevel > 103 || !Number.isSafeInteger(totalScore) || totalScore < 0 || totalScore > 1000000000) {
        return reply(400, { error: "invalid_leaderboard_entry", message: "بيانات سجل الأبطال غير صالحة." });
      }
      const existing = await db(`kingdom_leaderboard?select=best_level,total_score&player_id=eq.${encodeURIComponent(playerId)}`);
      const old = Array.isArray(existing) ? existing[0] : null;
      const record = {
        player_id: playerId,
        display_name: displayName,
        avatar_url: avatarUrl,
        best_level: Math.max(bestLevel, Number(old?.best_level || 1)),
        total_score: Math.max(totalScore, Number(old?.total_score || 0)),
        updated_at: new Date().toISOString()
      };
      await db("kingdom_leaderboard?on_conflict=player_id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify(record)
      });
      return reply(200, { ok: true, best_level: record.best_level, total_score: record.total_score });
    }
    if (action === "config") {
      const rows = await db("game_settings?select=game_open,shop_open,levels_open,worlds_open,max_unlocked_level,locked_levels,locked_worlds,maintenance_message&id=eq.true");
      return reply(200, { settings: rows?.[0] || null });
    }
    if (action === "player") {
      const playerId = String(data.player_id || "");
      if (playerId.length < 8 || playerId.length > 80) return reply(400, { error: "invalid_player" });
      const [wallets, grants] = await Promise.all([
        db(`player_wallets?select=balance&player_id=eq.${encodeURIComponent(playerId)}`),
        db(`player_entitlements?select=feature_key,level,expires_at&player_id=eq.${encodeURIComponent(playerId)}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}`)
      ]);
      return reply(200, { balance: wallets?.[0]?.balance ?? 0, grants: grants || [] });
    }
    if (action === "cosmetic_purchase") {
      const authorization = req.headers.get("authorization") || "";
      const accessToken = authorization.replace(/^Bearer\s+/i, "").trim();
      if (!accessToken) return reply(401, { error: "auth_required", message: "سجّل الدخول بحساب البريد الإلكتروني قبل الشراء." });
      const authResponse = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
        headers: { apikey: PUBLIC_KEY, authorization: `Bearer ${accessToken}` }
      });
      if (!authResponse.ok) return reply(401, { error: "invalid_session", message: "انتهت جلسة الحساب. سجّل الدخول مرة أخرى." });
      const user = await authResponse.json();
      const playerId = String(data.player_id || "");
      if (!/^[a-zA-Z0-9_-]{8,80}$/.test(playerId)) return reply(400, { error: "invalid_player", message: "معرّف اللاعب غير صالح." });
      const links = await db(`player_account_links?select=player_id&user_id=eq.${encodeURIComponent(user.id)}`);
      if (!Array.isArray(links) || links.length !== 1 || links[0].player_id !== playerId) {
        return reply(403, { error: "player_link_mismatch", message: "هذا الحساب غير مرتبط بهوية اللاعب الحالية. افتح الملف الشخصي وسجّل الدخول أولًا." });
      }
      const cosmeticKey = String(data.cosmetic_key || "");
      const category = String(data.category || "");
      const durationUnit = String(data.duration_unit || "");
      const durationCount = Number(data.duration_count);
      if (!/^[a-zA-Z0-9_-]{3,100}$/.test(cosmeticKey) || !["frame","background","name_frame","player_id","name_color","name_glow"].includes(category) || !Number.isInteger(durationCount)) {
        return reply(400, { error: "invalid_purchase", message: "بيانات الميزة أو مدة الشراء غير صحيحة." });
      }
      const result = await db("rpc/purchase_player_cosmetic", {
        method: "POST",
        body: JSON.stringify({
          p_user_id: user.id,
          p_cosmetic_key: cosmeticKey,
          p_category: category,
          p_duration_unit: durationUnit,
          p_duration_count: durationCount
        })
      });
      return reply(200, result);
    }
    if (action === "redeem") {
      const code = String(data.code || "").trim().toUpperCase();
      const playerId = String(data.player_id || "");
      if (code.length < 12 || code.length > 100 || playerId.length < 8 || playerId.length > 80) return reply(400, { error: "invalid_input", message: "تحقق من الرمز ومعرّف اللاعب." });
      const result = await db("rpc/redeem_kingdom_code", { method: "POST", body: JSON.stringify({ p_code_hash: await digest(code), p_player_id: playerId }) });
      return reply(200, result);
    }
    if (action.startsWith("admin_")) {
      const purpose = action === "admin_create_code"
        ? (String(data.code_type || "") === "coin_topup" ? "coin" : "feature")
        : "settings";
      if (!await requireAdmin(req, purpose)) return reply(403, { error: "admin_forbidden", message: "مفتاح هذا القسم غير صحيح." });
    }
    if (action === "admin_create_code") {
      const type = String(data.code_type || "");
      const days = Number(data.duration_days || 30);
      const level = Number(data.level || 0);
      if (!Number.isInteger(days) || days < 1 || days > 3650 || !Number.isInteger(level) || level < 0 || level > 103) return reply(400, { error: "invalid_grant" });
      const code = makeCode();
      const record: Record<string, unknown> = {
        code_hash: await digest(code),
        code_type: type,
        expires_at: null
      };
      if (type === "coin_topup") {
        const amount = Number(data.coin_amount);
        if (!Number.isInteger(amount) || amount < 1 || amount > 10000000) return reply(400, { error: "invalid_coin_amount", message: "عدد العملات يجب أن يكون بين 1 و10,000,000." });
        record.coin_amount = amount;
      } else if (type === "feature_bundle") {
        const features = Array.isArray(data.features) ? [...new Set(data.features.map(String))] : [];
        if (!features.length || features.length > 35 || features.some(f => !FEATURES.has(f))) return reply(400, { error: "invalid_features", message: "اختر مميزات صحيحة." });
        record.features = features;
        record.level = level;
        record.duration_days = days;
      } else return reply(400, { error: "invalid_code_type" });
      await db("promo_codes", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(record) });
      return reply(201, { ok: true, code, code_type: type, coin_amount: record.coin_amount || 0, features: record.features || [], level, duration_days: days });
    }
    if (action === "admin_settings") {
      const allowed = ["game_open","shop_open","levels_open","worlds_open","max_unlocked_level","locked_levels","locked_worlds","maintenance_message"];
      const patch: Record<string, unknown> = {};
      for (const key of allowed) if (Object.prototype.hasOwnProperty.call(data, key)) patch[key] = data[key];
      if (patch.max_unlocked_level !== undefined && (!Number.isInteger(patch.max_unlocked_level) || Number(patch.max_unlocked_level) < 1 || Number(patch.max_unlocked_level) > 100)) return reply(400, { error: "invalid_max_level" });
      for (const key of ["locked_levels","locked_worlds"]) {
        if (patch[key] !== undefined && (!Array.isArray(patch[key]) || patch[key].some((n: unknown) => !Number.isInteger(n) || Number(n) < 1 || Number(n) > (key === "locked_levels" ? 103 : 10)))) return reply(400, { error: "invalid_lock_list" });
      }
      if (patch.maintenance_message !== undefined) patch.maintenance_message = String(patch.maintenance_message).slice(0, 180);
      patch.updated_at = new Date().toISOString();
      await db("game_settings?id=eq.true", { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify(patch) });
      return reply(200, { ok: true });
    }
    if (action === "admin_change_key") {
      const newKey = String(data.new_admin_key || "");
      if (newKey.length < 32 || newKey.length > 120) return reply(400, { error: "weak_admin_key" });
      await db("game_admin_config?id=eq.true", { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ admin_key_hash: await digest(newKey), updated_at: new Date().toISOString() }) });
      return reply(200, { ok: true });
    }
    return reply(404, { error: "not_found" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "server_error";
    if (message.includes("invalid_code")) return reply(404, { error: "invalid_code", message: "الرمز غير صحيح." });
    if (message.includes("already_redeemed")) return reply(409, { error: "already_redeemed", message: "تم استخدام هذا الرمز من قبل." });
    if (message.includes("expired_code")) return reply(410, { error: "expired_code", message: "انتهت صلاحية الرمز." });
    if (message.includes("insufficient_coins")) return reply(409, { error: "insufficient_coins", message: "رصيد الجواهر غير كافٍ لإتمام الشراء." });
    if (message.includes("profile_wallet_missing")) return reply(409, { error: "profile_wallet_missing", message: "تعذر العثور على محفظة الحساب. افتح الملف الشخصي لمزامنة حسابك أولًا." });
    if (message.includes("duration_too_long") || message.includes("invalid_duration")) return reply(400, { error: "invalid_duration", message: "مدة الشراء المختارة غير صالحة." });
    console.error(message);
    return reply(500, { error: "server_error", message: "حدث خطأ في الخادم." });
  }
});