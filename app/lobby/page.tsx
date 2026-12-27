"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, DoorOpen, Gamepad2, Globe2, LoaderCircle, Plus, RefreshCw, Users } from "lucide-react";

type Locale="en"|"fa";
type Game={slug:string;name:string;description:string;minPlayers:number;maxPlayers:number};
type Room={id:string;code:string;name:string;visibility:"PUBLIC"|"FRIENDS"|"PRIVATE";maxPlayers:number;memberCount:number;game:{slug:string;name:string};host:{username:string;displayName:string}};
const words={
 en:{back:"Home",eyebrow:"FIND YOUR NEXT MATCH",title:"The game lobby",subtitle:"Find an open room or create a space for your crew.",create:"Create a room",roomName:"Room name",game:"Choose a game",visibility:"Who can join?",public:"Public",friends:"Friends only",private:"Invite only",capacity:"Player capacity",make:"Create room",open:"Join room",rooms:"Open rooms",empty:"No public rooms yet. Be the first to create one.",refresh:"Refresh",loading:"Loading rooms…",login:"Sign in to play",loginText:"Create an account or sign in to join the community.",signIn:"Sign in",register:"Create account",error:"Something went wrong. Please try again.",nameRequired:"Enter a room name.",createError:"Could not create the room.",language:"فارسی"},
 fa:{back:"خانه",eyebrow:"بازی بعدی‌ات را پیدا کن",title:"لابی بازی‌ها",subtitle:"وارد یک اتاق عمومی شو یا برای جمع خودت اتاق بساز.",create:"ساخت اتاق",roomName:"نام اتاق",game:"انتخاب بازی",visibility:"چه کسانی می‌توانند وارد شوند؟",public:"عمومی",friends:"فقط دوستان",private:"فقط با دعوت",capacity:"ظرفیت بازیکن",make:"ساخت اتاق",open:"ورود به اتاق",rooms:"اتاق‌های عمومی",empty:"هنوز اتاق عمومی ساخته نشده؛ اولین اتاق را تو بساز.",refresh:"به‌روزرسانی",loading:"در حال بارگذاری اتاق‌ها…",login:"برای بازی وارد حساب شو",loginText:"برای پیوستن به جامعه بازیکنان، وارد شو یا حساب بساز.",signIn:"ورود",register:"ساخت حساب",error:"مشکلی پیش آمد؛ دوباره تلاش کن.",nameRequired:"نام اتاق را وارد کن.",createError:"ساخت اتاق انجام نشد.",language:"English"}
};
export default function LobbyPage(){
 const router=useRouter();const [locale,setLocale]=useState<Locale>("en");const [games,setGames]=useState<Game[]>([]);const [rooms,setRooms]=useState<Room[]>([]);
 const [gameSlug,setGameSlug]=useState("");const [name,setName]=useState("");const [visibility,setVisibility]=useState<"PUBLIC"|"FRIENDS"|"PRIVATE">("PUBLIC");const [maxPlayers,setMaxPlayers]=useState(4);
 const [loading,setLoading]=useState(true);const [busy,setBusy]=useState(false);const [authRequired,setAuthRequired]=useState(false);const [error,setError]=useState("");
 const rtl=locale==="fa";const t=words[locale];
 useEffect(()=>{const saved=localStorage.getItem("stargate-locale");if(saved==="fa"||saved==="en")setLocale(saved);},[]);
 const load=useCallback(async()=>{setLoading(true);try{const [g,r]=await Promise.all([fetch("/api/games",{cache:"no-store"}),fetch("/api/rooms",{cache:"no-store"})]);if(g.status===401||r.status===401){setAuthRequired(true);return;}if(!g.ok||!r.ok)throw new Error();const [gd,rd]=await Promise.all([g.json(),r.json()]);setGames(gd.games||[]);setRooms(rd.rooms||[]);if(!gameSlug&&gd.games?.length){setGameSlug(gd.games[0].slug);setMaxPlayers(Math.min(4,gd.games[0].maxPlayers));}}catch{setError(t.error);}finally{setLoading(false);}},[t.error,gameSlug]);
 useEffect(()=>{void load();},[load]);
 function switchLocale(){const next=rtl?"en":"fa";setLocale(next);localStorage.setItem("stargate-locale",next);}
 async function createRoom(event:FormEvent<HTMLFormElement>){event.preventDefault();if(name.trim().length<2){setError(t.nameRequired);return;}setBusy(true);setError("");try{const response=await fetch("/api/rooms",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({gameSlug,name:name.trim(),visibility,maxPlayers})});const data=await response.json();if(!response.ok)throw new Error(data.error||"CREATE_FAILED");router.push(`/rooms/${data.room.code}`);}catch{setError(t.createError);}finally{setBusy(false);}}
 const selected=games.find(game=>game.slug===gameSlug);
 if(authRequired)return <main className="lobby-page" dir={rtl?"rtl":"ltr"}><header className="lobby-top"><Link href="/"><ArrowLeft size={16}/>{t.back}</Link><button onClick={switchLocale}><Globe2 size={16}/>{t.language}</button></header><section className="lobby-auth"><Gamepad2 size={34}/><h1>{t.login}</h1><p>{t.loginText}</p><div><Link className="lobby-primary" href="/login">{t.signIn}</Link><Link className="lobby-secondary" href="/register">{t.register}</Link></div></section></main>;
 return <main className="lobby-page" dir={rtl?"rtl":"ltr"} lang={locale}>
  <header className="lobby-top"><Link href="/"><ArrowLeft size={16}/>{t.back}</Link><div className="lobby-brand">STARGATE <b>DUO</b></div><button onClick={switchLocale}><Globe2 size={16}/>{t.language}</button></header>
  <div className="lobby-wrap"><div className="lobby-heading"><span className="lobby-eyebrow">{t.eyebrow}</span><h1>{t.title}</h1><p>{t.subtitle}</p></div>
   <div className="lobby-grid"><section className="lobby-create"><div className="lobby-section-title"><span><Plus size={17}/></span><h2>{t.create}</h2></div>
    <form onSubmit={createRoom}>
     <label>{t.roomName}<input value={name} onChange={e=>setName(e.target.value)} minLength={2} maxLength={64} required placeholder={rtl?"مثلاً دورهمی دوستانه":"e.g. Friday night crew"}/></label>
     <label>{t.game}<select value={gameSlug} onChange={e=>{setGameSlug(e.target.value);const g=games.find(x=>x.slug===e.target.value);if(g)setMaxPlayers(Math.min(maxPlayers,g.maxPlayers));}}>{games.map(game=><option key={game.slug} value={game.slug}>{game.name} · {game.minPlayers}–{game.maxPlayers}</option>)}</select></label>
     <label>{t.visibility}<select value={visibility} onChange={e=>setVisibility(e.target.value as typeof visibility)}><option value="PUBLIC">{t.public}</option><option value="FRIENDS">{t.friends}</option><option value="PRIVATE">{t.private}</option></select></label>
     <label>{t.capacity}<div className="lobby-capacity"><input type="range" min={2} max={selected?.maxPlayers||8} value={Math.min(maxPlayers,selected?.maxPlayers||8)} onChange={e=>setMaxPlayers(Number(e.target.value))}/><b>{maxPlayers}</b></div></label>
     {error&&<p className="lobby-error" role="alert">{error}</p>}
     <button className="lobby-primary lobby-submit" disabled={busy||!games.length}>{busy?<LoaderCircle className="lobby-spin" size={16}/>:<Plus size={16}/>} {t.make}</button>
    </form>
   </section>
   <section className="lobby-rooms"><div className="lobby-section-title"><span><Users size={17}/></span><h2>{t.rooms}</h2><button onClick={()=>void load()} aria-label={t.refresh}><RefreshCw size={15}/></button></div>
    {loading?<div className="lobby-empty"><LoaderCircle className="lobby-spin"/>{t.loading}</div>:rooms.length===0?<div className="lobby-empty"><div className="lobby-empty-icon"><DoorOpen size={24}/></div><p>{t.empty}</p></div>:<div className="lobby-room-list">{rooms.map(room=><article className="lobby-room" key={room.id}><div className="lobby-room-icon"><Gamepad2 size={18}/></div><div className="lobby-room-info"><b>{room.name}</b><span>{room.game.name} · @{room.host.username}</span></div><span className="lobby-room-count"><Users size={13}/>{room.memberCount}/{room.maxPlayers}</span><Link href={`/rooms/${room.code}`} className="lobby-open">{t.open}</Link></article>)}</div>}
   </section></div>
  </div>
 </main>;
}
