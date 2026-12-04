/**
 * HAKAM MAFIA Rooms — Cloudflare Worker + Durable Objects
 * Deploy with: npx wrangler deploy
 * Room state is authoritative here; private role payloads are sent only to the matching seat.
 */
const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const ROLE_IDS = new Set(["cit","may","law","obs","doc","snp","inv","grd","hnt","jok","mf","mk","ms","mks"]);
const PHASES = new Set(["lobby","deal","night","day","vote","ended"]);
const MAX_PLAYERS = 20;
const ROOM_TTL = 4 * 60 * 60 * 1000;
const json = (data, status=200, headers={}) => new Response(JSON.stringify(data), {status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store",...headers}});
const randomToken = (bytes=32) => { const a=new Uint8Array(bytes); crypto.getRandomValues(a); return [...a].map(x=>x.toString(16).padStart(2,"0")).join(""); };
const makeCode = () => { const a=new Uint8Array(5); crypto.getRandomValues(a); return [...a].map(x=>CODE_ALPHABET[x%CODE_ALPHABET.length]).join(""); };
const cleanName = v => typeof v==="string" ? v.trim().normalize("NFKC").replace(/[<>\u0000-\u001f]/g,"").slice(0,16) : "";
const safeCode = v => typeof v==="string" && /^[2-9A-HJ-NP-Z]{5}$/.test(v);
const validOrigin = (request, env) => {
  const origin=request.headers.get("Origin");
  if(!origin) return true;
  if(!env.APP_ORIGIN) return false;
  return origin===env.APP_ORIGIN;
};
export default {
  async fetch(request, env) {
    if(!validOrigin(request,env)) return json({ok:false,error:"Origin not allowed"},403);
    const url=new URL(request.url), parts=url.pathname.split("/").filter(Boolean);
    if(request.method==="OPTIONS") return new Response(null,{status:204,headers:{"access-control-allow-origin":env.APP_ORIGIN||"null","access-control-allow-methods":"GET,POST,OPTIONS","access-control-allow-headers":"content-type","access-control-max-age":"86400","vary":"Origin"}});
    const cors={"access-control-allow-origin":env.APP_ORIGIN||"null","vary":"Origin"};
    if(parts[0]!=="api"||parts[1]!=="rooms") return json({ok:false,error:"Not found"},404,cors);
    if(parts.length===2 && request.method==="POST"){
      let body;try{body=await request.json()}catch{return json({ok:false,error:"Invalid JSON"},400,cors)}
      const hostName=cleanName(body?.hostName);
      if(!hostName)return json({ok:false,error:"Enter a valid host name"},400,cors);
      let code,stub;
      for(let i=0;i<5;i++){code=makeCode();stub=env.ROOMS.get(env.ROOMS.idFromName(code));const r=await stub.fetch("https://room.internal/init",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({hostName,hostToken:randomToken(),createdAt:Date.now()})});if(r.status!==409){const d=await r.json();return json(d,r.status,cors)}}
      return json({ok:false,error:"Could not allocate a room"},503,cors);
    }
    if(parts.length===3 && safeCode(parts[2])){
      const stub=env.ROOMS.get(env.ROOMS.idFromName(parts[2]));
      if(request.method==="POST" && parts[2] && url.pathname.endsWith("/join")){
        let body;try{body=await request.json()}catch{return json({ok:false,error:"Invalid JSON"},400,cors)}
        return stub.fetch("https://room.internal/join",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({name:cleanName(body?.name),token:randomToken()})}).then(async r=>json(await r.json(),r.status,cors));
      }
      if(request.method==="GET" && url.pathname.endsWith("/status")) return stub.fetch("https://room.internal/status").then(async r=>json(await r.json(),r.status,cors));
    }
    if(parts.length===4 && parts[1]==="rooms" && safeCode(parts[2]) && parts[3]==="ws" && request.headers.get("Upgrade")==="websocket"){
      const stub=env.ROOMS.get(env.ROOMS.idFromName(parts[2]));
      return stub.fetch("https://room.internal/ws"+url.search,{headers:request.headers});
    }
    return json({ok:false,error:"Not found"},404,cors);
  }
};
export class RoomDurableObject {
  constructor(state,env){this.state=state;this.env=env;this.sockets=new Map();}
  async fetch(request){
    const url=new URL(request.url),path=url.pathname;
    if(path==="/init"&&request.method==="POST"){
      const old=await this.state.storage.get("room");if(old)return json({ok:false,error:"Room code collision"},409);
      const b=await request.json();const room={hostName:b.hostName,hostToken:b.hostToken,createdAt:b.createdAt,players:[],phase:"lobby",round:1,announcement:"",alive:[],roles:[],votes:{},voteOpen:false};
      await this.state.storage.put("room",room);await this.state.storage.setAlarm(b.createdAt+ROOM_TTL);
      return json({ok:true,code:this.state.id.toString().slice(-5),hostToken:b.hostToken});
    }
    const room=await this.state.storage.get("room");
    if(!room||Date.now()-room.createdAt>ROOM_TTL)return json({ok:false,error:"Room expired"},410);
    if(path==="/join"&&request.method==="POST"){
      const b=await request.json();if(!b.name)return json({ok:false,error:"Enter your name"},400);
      if(room.players.length>=MAX_PLAYERS)return json({ok:false,error:"Room is full"},409);
      if(room.phase!=="lobby")return json({ok:false,error:"Game already started"},409);
      if(room.players.some(p=>p.name.toLocaleLowerCase()===b.name.toLocaleLowerCase()))return json({ok:false,error:"Name already in use"},409);
      const seat=room.players.length;room.players.push({seat,name:b.name,token:b.token,connected:false,seenRole:false,alive:true,vote:null});
      await this.state.storage.put("room",room);await this.broadcast(room);
      return json({ok:true,code:this.state.id.toString().slice(-5),token:b.token,seat});
    }
    if(path==="/status"&&request.method==="GET")return json({ok:true,phase:room.phase,players:room.players.map(p=>({seat:p.seat,name:p.name,connected:p.connected}))});
    if(path==="/ws"&&request.headers.get("Upgrade")==="websocket")return this.connect(request,room);
    return json({ok:false,error:"Not found"},404);
  }
  async connect(request,room){
    const token=new URL(request.url).searchParams.get("token")||"";
    const isHost=token===room.hostToken;
    const player=room.players.find(p=>p.token===token);
    if(!isHost&&!player)return json({ok:false,error:"Invalid room token"},401);
    const pair=new WebSocketPair(),client=pair[0],server=pair[1];
    server.accept();const meta={isHost,seat:player?.seat??-1};this.sockets.set(server,meta);
    server.addEventListener("message",e=>this.onMessage(server,e.data));
    server.addEventListener("close",()=>this.onClose(server));
    server.addEventListener("error",()=>this.onClose(server));
    if(player){player.connected=true;await this.state.storage.put("room",room)}
    this.send(server,{type:"ROOM_STATE",room:this.publicRoom(room),me:player?this.privatePlayer(room,player):null,host:isHost?this.hostSnapshot(room):null});
    await this.broadcast(room);
    return new Response(null,{status:101,webSocket:client});
  }
  async onMessage(socket,raw){
    const meta=this.sockets.get(socket);if(!meta)return;
    let msg;try{msg=JSON.parse(raw)}catch{return this.send(socket,{type:"ERROR",error:"Invalid message"})}
    if(!msg||typeof msg.type!=="string"||JSON.stringify(msg).length>12000)return this.send(socket,{type:"ERROR",error:"Invalid message"});
    const room=await this.state.storage.get("room");if(!room)return this.send(socket,{type:"ERROR",error:"Room expired"});
    const player=meta.isHost?null:room.players.find(p=>p.seat===meta.seat);
    if(msg.type==="PING")return this.send(socket,{type:"PONG",at:Date.now()});
    if(meta.isHost){
      if(msg.type==="HOST_START"){
        if(room.phase!=="lobby"||room.players.length<4||room.players.length>MAX_PLAYERS)return this.send(socket,{type:"ERROR",error:"Need 4–20 players in the lobby"});
        const assignments=msg.assignments;
        if(!Array.isArray(assignments)||assignments.length!==room.players.length||assignments.some((a,i)=>!a||a.seat!==i||!ROLE_IDS.has(a.role)))return this.send(socket,{type:"ERROR",error:"Invalid role distribution"});
        const mafia=assignments.filter(a=>["mf","mk","ms","mks"].includes(a.role)).length;
        if(!mafia||mafia>=room.players.length-mafia||!assignments.some(a=>["mk","mks"].includes(a.role)))return this.send(socket,{type:"ERROR",error:"Role balance is invalid"});
        room.roles=assignments.map(a=>a.role);room.alive=room.players.map(()=>true);room.phase="deal";room.round=1;room.announcement="تم توزيع الأدوار. افتح بطاقتك الخاصة.";
        room.players.forEach(p=>{p.seenRole=false;p.alive=true;p.vote=null});
        await this.state.storage.put("room",room);await this.sendPrivateRoles(room);await this.broadcast(room);
        return;
      }
      if(msg.type==="HOST_PHASE"){
        if(!PHASES.has(msg.phase))return this.send(socket,{type:"ERROR",error:"Invalid phase"});
        if(room.phase==="lobby"&&msg.phase!=="lobby"&&msg.phase!=="deal")return this.send(socket,{type:"ERROR",error:"Distribute roles first"});
        room.phase=msg.phase;room.round=Number.isInteger(msg.round)?Math.max(1,Math.min(99,msg.round)):room.round;
        room.announcement=cleanName(msg.announcement||"");
        room.voteOpen=msg.phase==="vote";room.votes={};room.players.forEach(p=>p.vote=null);
        await this.state.storage.put("room",room);await this.broadcast(room);return;
      }
      if(msg.type==="HOST_ALIVE"){
        const seat=msg.seat;if(!Number.isInteger(seat)||!room.players[seat])return this.send(socket,{type:"ERROR",error:"Invalid seat"});
        room.players[seat].alive=!!msg.alive;await this.state.storage.put("room",room);await this.broadcast(room);return;
      }
      if(msg.type==="HOST_ANNOUNCE"){room.announcement=cleanName(msg.text||"");await this.state.storage.put("room",room);await this.broadcast(room);return;}
      if(msg.type==="HOST_END"){room.phase="ended";room.voteOpen=false;room.announcement="انتهت الجولة.";await this.state.storage.put("room",room);await this.broadcast(room);return;}
      return this.send(socket,{type:"ERROR",error:"Host action not allowed"});
    }
    if(!player)return;
    if(msg.type==="ACK_ROLE"&&room.phase==="deal"){player.seenRole=true;await this.state.storage.put("room",room);await this.broadcast(room);return}
    if(msg.type==="CAST_VOTE"&&room.phase==="vote"&&room.voteOpen&&player.alive){
      const target=msg.target;if(!Number.isInteger(target)||target<-1||target>=room.players.length||target===player.seat||target>=0&&!room.players[target].alive)return this.send(socket,{type:"ERROR",error:"Invalid vote target"});
      player.vote=target;room.votes[player.seat]=target;await this.state.storage.put("room",room);await this.broadcast(room);return;
    }
    return this.send(socket,{type:"ERROR",error:"Action not allowed"});
  }
  async onClose(socket){
    const meta=this.sockets.get(socket);this.sockets.delete(socket);if(!meta||meta.isHost)return;
    const room=await this.state.storage.get("room");if(!room)return;
    const p=room.players.find(x=>x.seat===meta.seat);if(p)p.connected=false;
    await this.state.storage.put("room",room);await this.broadcast(room);
  }
  send(socket,data){try{socket.send(JSON.stringify(data))}catch{}}
  async broadcast(room){
    const pub={type:"ROOM_STATE",room:this.publicRoom(room)};
    for(const [socket,meta] of this.sockets){
      const p=meta.isHost?null:room.players.find(x=>x.seat===meta.seat);
      this.send(socket,{...pub,me:p?this.privatePlayer(room,p):null,host:meta.isHost?this.hostSnapshot(room):null});
    }
  }
  publicRoom(room){
    return {phase:room.phase,round:room.round,announcement:room.announcement,voteOpen:room.voteOpen,players:room.players.map(p=>({seat:p.seat,name:p.name,connected:p.connected,seenRole:p.seenRole,alive:p.alive})),votes:Object.keys(room.votes||{}).length};
  }
  privatePlayer(room,p){
    return {seat:p.seat,name:p.name,alive:p.alive,seenRole:p.seenRole,role:room.roles[p.seat]||null,mafiaMates:room.roles[p.seat]&&["mf","mk","ms","mks"].includes(room.roles[p.seat])?room.players.filter(x=>["mf","mk","ms","mks"].includes(room.roles[x.seat])&&x.seat!==p.seat).map(x=>x.name):[]};
  }
  hostSnapshot(room){
    return {hostName:room.hostName,phase:room.phase,round:room.round,players:room.players.map(p=>({...p,token:undefined})),roles:room.roles.slice(),votes:room.votes,announcement:room.announcement};
  }
  async sendPrivateRoles(room){
    for(const [socket,meta] of this.sockets){if(meta.isHost)continue;const p=room.players.find(x=>x.seat===meta.seat);if(p)this.send(socket,{type:"PRIVATE_ROLE",me:this.privatePlayer(room,p)})}
  }
  async alarm(){await this.state.storage.deleteAll();for(const s of this.sockets.keys())try{s.close(1000,"Room expired")}catch{}this.sockets.clear()}
}
