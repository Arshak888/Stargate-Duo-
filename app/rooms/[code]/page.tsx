"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Check, Copy, Crown, DoorOpen, Gamepad2, Globe2, LoaderCircle, RefreshCw, ShieldCheck, Users, X, Send } from "lucide-react";

type Locale = "en" | "fa";
type Member = { id: string; userId: string; role: "HOST" | "PLAYER" | "SPECTATOR"; isReady: boolean; user: { id: string; username: string; displayName: string; avatarUrl: string | null; status: string; level: number } };
type RoomMessage = { id: string; body: string; createdAt: string; sender: { id: string; username: string; displayName: string } };
type Room = { id: string; code: string; name: string; visibility: "PUBLIC" | "FRIENDS" | "PRIVATE"; status: string; maxPlayers: number; hostId: string; game: { slug: string; name: string; minPlayers: number; maxPlayers: number }; host: { id: string; username: string; displayName: string }; members: Member[] };

const copy = {
 en: { back:"Back to lobby", loading:"Loading room…", title:"Game room", waiting:"Waiting for players", playing:"Game in progress", closed:"This room is closed", players:"Players", ready:"I'm ready", unready:"Not ready", host:"Host", joined:"Joined", join:"Join room", leave:"Leave room", invite:"Create invite link", copied:"Invite link copied", copy:"Copy link", private:"Private", friends:"Friends", public:"Public", full:"This room is full", login:"Sign in to enter this room", loginText:"Your account is required to join a game.", signIn:"Sign in", error:"Something went wrong. Please retry.", notFound:"Room not found or you don't have access.", inviteBad:"This invitation is invalid or expired.", inviteRequired:"You need an invitation to enter this private room.", friendsOnly:"This room is only available to the host's friends.", online:"Online", offline:"Offline", level:"Level", waitingForHost:"Waiting for the host to start the game.", start:"Start game", notEnough:"Not enough players", notReady:"Everyone must be ready", hostOnly:"Only the host can start", minimum:"players required", refresh:"Refresh", chat:"Room chat", chatPlaceholder:"Write a message…", send:"Send", noMessages:"No messages yet. Say hello!", chatLocked:"Join the room to chat with players.", copiedError:"Could not copy the link." },
 fa: { back:"بازگشت به لابی", loading:"در حال بارگذاری اتاق…", title:"اتاق بازی", waiting:"در انتظار بازیکنان", playing:"بازی در حال اجراست", closed:"این اتاق بسته شده است", players:"بازیکنان", ready:"آماده‌ام", unready:"آماده نیستم", host:"میزبان", joined:"عضو اتاق", join:"ورود به اتاق", leave:"خروج از اتاق", invite:"ساخت لینک دعوت", copied:"لینک دعوت کپی شد", copy:"کپی لینک", private:"خصوصی", friends:"فقط دوستان", public:"عمومی", full:"ظرفیت اتاق تکمیل است", login:"برای ورود به اتاق وارد حساب شو", loginText:"برای پیوستن به بازی به حساب کاربری نیاز داری.", signIn:"ورود", error:"مشکلی پیش آمد؛ دوباره تلاش کن.", notFound:"اتاق پیدا نشد یا اجازه دسترسی نداری.", inviteBad:"این دعوت‌نامه نامعتبر یا منقضی شده است.", inviteRequired:"برای ورود به این اتاق خصوصی به دعوت‌نامه نیاز داری.", friendsOnly:"این اتاق فقط برای دوستان میزبان است.", online:"آنلاین", offline:"آفلاین", level:"سطح", waitingForHost:"منتظر شروع بازی توسط میزبان باشید.", start:"شروع بازی", notEnough:"تعداد بازیکنان کافی نیست", notReady:"همه بازیکنان باید آماده باشند", hostOnly:"فقط میزبان می‌تواند بازی را شروع کند", minimum:"بازیکن لازم است", refresh:"به‌روزرسانی", chat:"گفت‌وگوی اتاق", chatPlaceholder:"پیامت را بنویس…", send:"ارسال", noMessages:"هنوز پیامی نیست؛ اولین سلام را تو بفرست!", chatLocked:"برای گفت‌وگو با بازیکنان وارد اتاق شو.", copiedError:"کپی لینک انجام نشد." }
};

export default function RoomPage() {
 const params=useParams<{code:string}>(); const router=useRouter();
 const code=(params.code||"").toUpperCase(); const [inviteToken,setInviteToken]=useState("");
 const [locale,setLocale]=useState<Locale>("en"); const [room,setRoom]=useState<Room|null>(null);
 const [isMember,setIsMember]=useState(false); const [userId,setUserId]=useState("");
 const [loading,setLoading]=useState(true); const [busy,setBusy]=useState(false);
 const [error,setError]=useState(""); const [notice,setNotice]=useState(""); const [inviteUrl,setInviteUrl]=useState("");
 const [messages,setMessages]=useState<RoomMessage[]>([]); const [messageBody,setMessageBody]=useState(""); const [chatBusy,setChatBusy]=useState(false);
 const rtl=locale==="fa"; const t=copy[locale];

 useEffect(()=>{const saved=localStorage.getItem("stargate-locale");if(saved==="fa"||saved==="en")setLocale(saved);setInviteToken(new URLSearchParams(window.location.search).get("invite")||"");},[]);
 const load=useCallback(async()=>{
  try {
   const [roomResponse,meResponse]=await Promise.all([fetch(`/api/rooms/${encodeURIComponent(code)}`,{cache:"no-store"}),fetch("/api/auth/me",{cache:"no-store"})]);
   if(roomResponse.status===401||meResponse.status===401){setError("UNAUTHORIZED");return;}
   if(!roomResponse.ok){const data=await roomResponse.json().catch(()=>({}));setError(data.error||"NOT_FOUND");return;}
   const data=await roomResponse.json();const me=await meResponse.json();
   setRoom(data.room);setIsMember(Boolean(data.isMember));setUserId(me.user?.id||"");setError("");
   if(data.isMember){const messageResponse=await fetch(`/api/rooms/${encodeURIComponent(code)}/messages`,{cache:"no-store"});if(messageResponse.ok){const messageData=await messageResponse.json();setMessages(messageData.messages||[]);}}else{setMessages([]);}
  }catch{setError("NETWORK");}finally{setLoading(false);}
 },[code]);
 useEffect(()=>{void load();const timer=setInterval(()=>void load(),5000);return()=>clearInterval(timer);},[load]);
 useEffect(()=>{
  if(!inviteToken||isMember||busy||loading)return;
  let cancelled=false;
  (async()=>{setBusy(true);try{const r=await fetch(`/api/rooms/${encodeURIComponent(code)}/join`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({inviteToken})});if(!r.ok){const d=await r.json().catch(()=>({}));if(!cancelled)setError(d.error||"INVITE_INVALID");}else{if(!cancelled){router.replace(`/rooms/${code}`);await load();}}}catch{if(!cancelled)setError("NETWORK");}finally{if(!cancelled)setBusy(false);}})();
  return()=>{cancelled=true;};
 },[inviteToken,isMember,busy,loading,code,router,load]);

 async function sendMessage(event:FormEvent<HTMLFormElement>){event.preventDefault();const body=messageBody.trim();if(!body)return;setChatBusy(true);try{const r=await fetch(`/api/rooms/${encodeURIComponent(code)}/messages`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({body})});if(!r.ok)throw new Error("CHAT_FAILED");setMessageBody("");const data=await r.json();setMessages(current=>[...current,data.message].slice(-50));}catch{setError("NETWORK");}finally{setChatBusy(false);}}
 async function join(){setBusy(true);setError("");try{const r=await fetch(`/api/rooms/${encodeURIComponent(code)}/join`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({})});const d=await r.json();if(!r.ok)throw new Error(d.error||"ERROR");await load();}catch(e){setError(e instanceof Error?e.message:"ERROR");}finally{setBusy(false);}}
 async function toggleReady(member:Member){setBusy(true);try{const r=await fetch(`/api/rooms/${encodeURIComponent(code)}/ready`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({isReady:!member.isReady})});if(!r.ok)throw new Error("ERROR");await load();}catch{setError("NETWORK");}finally{setBusy(false);}}
 async function startGame(){setBusy(true);setError("");try{const r=await fetch(`/api/rooms/${encodeURIComponent(code)}/start`,{method:"POST"});const d=await r.json();if(!r.ok)throw new Error(d.error||"ERROR");await load();}catch(e){setError(e instanceof Error?e.message:"ERROR");}finally{setBusy(false);}}
 async function leave(){setBusy(true);try{const r=await fetch(`/api/rooms/${encodeURIComponent(code)}/leave`,{method:"POST"});if(!r.ok)throw new Error("ERROR");router.push("/");}catch{setError("NETWORK");}finally{setBusy(false);}}
 async function createInvite(){setBusy(true);setError("");try{const r=await fetch(`/api/rooms/${encodeURIComponent(code)}/invite`,{method:"POST"});const d=await r.json();if(!r.ok)throw new Error(d.error||"ERROR");setInviteUrl(d.url);try{await navigator.clipboard.writeText(d.url);setNotice(t.copied);}catch{setNotice(t.copy);}}catch{setError("NETWORK");}finally{setBusy(false);}}
 function switchLocale(){const next=rtl?"en":"fa";setLocale(next);localStorage.setItem("stargate-locale",next);}
 const currentMember=room?.members.find(m=>m.userId===userId);
 const host=room?.hostId===userId;

 if(loading)return <main className="room-page" dir={rtl?"rtl":"ltr"}><div className="room-loading"><LoaderCircle className="room-spin"/>{t.loading}</div></main>;
 if(error==="UNAUTHORIZED")return <main className="room-page" dir={rtl?"rtl":"ltr"}><header className="room-top"><Link href="/lobby">{t.back}</Link><button onClick={switchLocale}><Globe2 size={16}/>{rtl?"English":"فارسی"}</button></header><section className="room-state"><ShieldCheck size={34}/><h1>{t.login}</h1><p>{t.loginText}</p><Link className="room-primary" href="/login">{t.signIn}</Link></section></main>;
 if(!room)return <main className="room-page" dir={rtl?"rtl":"ltr"}><header className="room-top"><Link href="/lobby">{t.back}</Link><button onClick={switchLocale}><Globe2 size={16}/>{rtl?"English":"فارسی"}</button></header><section className="room-state"><X size={34}/><h1>{t.notFound}</h1><Link className="room-primary" href="/lobby">{t.back}</Link></section></main>;

 return <main className="room-page" dir={rtl?"rtl":"ltr"} lang={locale}>
  <header className="room-top"><Link href="/lobby"><ArrowLeft size={16}/>{t.back}</Link><div><span className="room-brand">STARGATE <b>DUO</b></span><button onClick={switchLocale}><Globe2 size={16}/>{rtl?"English":"فارسی"}</button></div></header>
  <div className="room-wrap">
   <div className="room-heading"><div><span className="room-eyebrow">{t.title} · {room.code}</span><h1>{room.name}</h1><p><Gamepad2 size={14}/>{room.game.name}<span>·</span>{room.visibility==="PRIVATE"?t.private:room.visibility==="FRIENDS"?t.friends:t.public}</p></div><span className={"room-status "+(room.status==="WAITING"?"is-waiting":"")}>{room.status==="WAITING"?t.waiting:room.status==="PLAYING"?t.playing:t.closed}</span></div>
   {error&&<div className="room-alert" role="alert">{error==="ROOM_FULL"?t.full:error==="INVITE_REQUIRED"?t.inviteRequired:error==="INVITE_INVALID"?t.inviteBad:error==="FRIENDS_ONLY"?t.friendsOnly:error==="NOT_ENOUGH_PLAYERS"?t.notEnough:error==="PLAYERS_NOT_READY"?t.notReady:error==="HOST_ONLY"?t.hostOnly:t.error}</div>}
   {notice&&<div className="room-notice" role="status">{notice}</div>}
   <section className="room-card">
    <div className="room-card-head"><div><span className="room-eyebrow">{t.players}</span><h2><Users size={18}/>{room.members.length}<small> / {room.maxPlayers}</small></h2></div><button className="room-refresh" onClick={()=>void load()} aria-label={t.refresh}><RefreshCw size={16}/></button></div>
    <div className="room-members">{room.members.map(member=><article className="room-member" key={member.id}><div className="room-avatar">{member.user.avatarUrl?<img src={member.user.avatarUrl} alt=""/>:member.user.displayName.slice(0,1).toUpperCase()}<i className={member.user.status==="ONLINE"?"online":""}/></div><div className="room-person"><b>{member.user.displayName}</b><span>@{member.user.username} · {t.level} {member.user.level}</span></div><div className="room-member-state">{member.role==="HOST"?<span className="room-host"><Crown size={13}/>{t.host}</span>:<span className={member.isReady?"room-ready":"room-not-ready"}>{member.isReady?<Check size={13}/>:<X size={13}/>} {member.isReady?t.ready:t.unready}</span>}</div></article>)}</div>
    <div className="room-footer"><span>{room.members.length<room.game.minPlayers?room.game.minPlayers-room.members.length+" "+t.minimum:t.waitingForHost}</span>{isMember&&room.status==="WAITING"&&currentMember&&currentMember.role!=="HOST"&&<button className={currentMember.isReady?"room-secondary":"room-primary"} disabled={busy} onClick={()=>void toggleReady(currentMember)}>{currentMember.isReady?<X size={15}/>:<Check size={15}/>} {currentMember.isReady?t.unready:t.ready}</button>}</div>
   </section>
   <section className="room-chat"><div className="room-chat-head"><div><span className="room-eyebrow">{t.chat}</span><p>{isMember?room.members.length+" "+t.players:t.chatLocked}</p></div><span className="room-chat-live"><i/> {rtl?"گفت‌وگو":"CHAT"}</span></div>{isMember?<><div className="room-chat-messages">{messages.length===0?<p className="room-chat-empty">{t.noMessages}</p>:messages.map(message=><article className={message.sender.id===userId?"room-chat-message own":"room-chat-message"} key={message.id}><div><b>{message.sender.displayName}</b><time>{new Date(message.createdAt).toLocaleTimeString(rtl?"fa-IR":"en-US",{hour:"2-digit",minute:"2-digit"})}</time></div><p>{message.body}</p></article>)}</div><form className="room-chat-form" onSubmit={sendMessage}><input value={messageBody} onChange={e=>setMessageBody(e.target.value)} maxLength={2000} placeholder={t.chatPlaceholder} aria-label={t.chatPlaceholder}/><button className="room-primary" disabled={chatBusy||!messageBody.trim()}><Send size={15}/>{t.send}</button></form></>:<div className="room-chat-locked"><Users size={20}/>{t.chatLocked}</div>}</section>
   {inviteUrl&&<section className="room-invite-url"><span>{inviteUrl}</span><button onClick={()=>void navigator.clipboard.writeText(inviteUrl)}><Copy size={15}/>{t.copy}</button></section>}
   <div className="room-actions">
    {!isMember&&room.status==="WAITING"&&<button className="room-primary" disabled={busy||room.members.length>=room.maxPlayers} onClick={()=>void join()}>{busy?<LoaderCircle className="room-spin"/>:<DoorOpen size={16}/>} {room.members.length>=room.maxPlayers?t.full:t.join}</button>}
    {isMember&&<>{host&&room.status==="WAITING"&&<button className="room-primary" disabled={busy||room.members.length<room.game.minPlayers||room.members.some(m=>!m.isReady)} onClick={()=>void startGame()}><Gamepad2 size={16}/>{t.start}</button>}<button className="room-secondary" disabled={busy||room.status!=="WAITING"} onClick={()=>void createInvite()}><Copy size={16}/>{t.invite}</button><button className="room-danger" disabled={busy} onClick={()=>void leave()}><DoorOpen size={16}/>{t.leave}</button></>}
   </div>
  </div>
 </main>;
}
