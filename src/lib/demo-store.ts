export type Role = "admin" | "user";
export type User = { id: string; name: string; email: string; role: Role; active: boolean; createdAt: string };
export type Doc = { id: string; title: string; description: string; category: string; kind: string; date: string; ownerId: string; ownerName: string; fileName: string; fileSize: number; externalUrl: string; pinned: boolean; deleted: boolean; createdAt: string };
export type TaskStatus = "Berjalan" | "Menunggu Review" | "Revisi" | "Disetujui" | "Ditolak";
export type TaskFile = { id: string; fileName: string; fileSize: number; submittedAt: string; uploaderId: string; uploaderName: string; storagePath?: string };
export type TaskSubmission = { id: string; note: string; files: TaskFile[]; submittedAt: string; submittedById: string; submittedByName: string };
export type Task = { id: string; title: string; description: string; deadline: string; priority: string; status: TaskStatus; creatorId: string; assigneeId: string; assigneeName: string; createdAt: string; submissionNote: string; submissions: TaskSubmission[]; comments: { id: string; author: string; authorId?: string; text: string; at: string }[]; history: { status: TaskStatus; at: string; note: string }[] };
export type Notification = { id: string; recipientId: string; actorId: string; actorName: string; taskId: string; message: string; type: "assigned" | "submitted" | "comment" | "revision" | "approved" | "rejected" | "status"; createdAt: string; read: boolean };
export type Activity = { id: string; actor: string; action: string; detail: string; at: string };
export type DB = { users: User[]; docs: Doc[]; tasks: Task[]; notifications: Notification[]; activities: Activity[] };
const KEY = "rwv-workhub-demo-v1";
const now = new Date().toISOString();
const seed: DB = {
 users: [], notifications: [],
 docs: [
  { id:"d-demo-1", title:"Dashboard Pemantauan Komoditas", description:"Tautan pemantauan harga dan ketersediaan komoditas regional.", category:"Monitoring Links", kind:"Tautan", date:new Date().toISOString().slice(0,10), ownerId:"demo", ownerName:"Contoh Workspace", fileName:"", fileSize:0, externalUrl:"https://example.com", pinned:true, deleted:false, createdAt:now },
  { id:"d-demo-2", title:"Template Rekap Rantai Pasok", description:"Contoh arsip untuk pratinjau alur kerja WorkHub.", category:"Excel", kind:"Spreadsheet", date:new Date().toISOString().slice(0,10), ownerId:"demo", ownerName:"Contoh Workspace", fileName:"", fileSize:0, externalUrl:"", pinned:false, deleted:false, createdAt:now },
  { id:"d-demo-3", title:"Paparan Koordinasi Regional", description:"Contoh dokumen presentasi; bukan arsip BNI.", category:"PowerPoint", kind:"Presentasi", date:new Date().toISOString().slice(0,10), ownerId:"demo", ownerName:"Contoh Workspace", fileName:"", fileSize:0, externalUrl:"", pinned:false, deleted:false, createdAt:now }
 ],
 tasks: [
  { id:"t-demo-1", title:"Perbarui ringkasan monitoring wilayah", description:"Kumpulkan pembaruan terbaru dan unggah ringkasan untuk ditinjau.", deadline:new Date(Date.now()+3*86400000).toISOString().slice(0,10), priority:"Tinggi", status:"Berjalan", creatorId:"demo", assigneeId:"demo", assigneeName:"Contoh Workspace", createdAt:now, submissionNote:"", submissions:[], comments:[], history:[{status:"Berjalan",at:now,note:"Contoh tugas"}] },
  { id:"t-demo-2", title:"Kompilasi data mitra value chain", description:"Contoh alur pengumpulan dan persetujuan tugas.", deadline:new Date(Date.now()+6*86400000).toISOString().slice(0,10), priority:"Normal", status:"Menunggu Review", creatorId:"demo", assigneeId:"demo", assigneeName:"Contoh Workspace", createdAt:now, submissionNote:"Ringkasan contoh sudah disiapkan.", submissions:[], comments:[], history:[{status:"Menunggu Review",at:now,note:"Contoh tugas"}] }
 ], activities: []
};
export function loadDB(): DB {
 if (typeof window === "undefined") return seed;
 try {
  const raw=localStorage.getItem(KEY);
  if(!raw)return seed;
  const parsed=JSON.parse(raw) as Partial<DB>;
  return {...seed,...parsed,users:parsed.users||[],docs:parsed.docs||seed.docs,tasks:(parsed.tasks||seed.tasks).map(t=>({...t,submissions:t.submissions||[],comments:t.comments||[],history:t.history||[]})),notifications:parsed.notifications||[],activities:parsed.activities||[]} as DB;
 } catch { return seed; }
}
export function saveDB(db: DB) { localStorage.setItem(KEY, JSON.stringify(db)); }
export function makeId() { return crypto.randomUUID(); }
export function logActivity(db: DB, actor: string, action: string, detail: string): DB {
 return { ...db, activities:[{id:makeId(),actor,action,detail,at:new Date().toISOString()},...db.activities].slice(0,250) };
}
/** Merge a state update over the freshest localStorage snapshot to avoid one tab erasing unrelated changes from another. */
export function mergeDB(base:DB,next:DB,latest:DB):DB {
 const mergeList=<T extends {id:string}>(before:T[],after:T[],current:T[]):T[]=>{
  const hasIds=(items:unknown[]):items is {id:string}[]=>items.every(item=>typeof item==="object"&&item!==null&&"id" in item&&typeof item.id==="string");
  let result=[...current];
  for(const old of before){const changed=after.find(item=>item.id===old.id);if(!changed){result=result.filter(item=>item.id!==old.id);continue}if(JSON.stringify(old)!==JSON.stringify(changed)){const live=result.find(item=>item.id===old.id);if(!live){result.push(changed);continue}const merged={...live} as T;for(const key of Object.keys(changed) as (keyof T)[]){if(JSON.stringify(old[key])===JSON.stringify(changed[key]))continue;const prior=old[key],value=changed[key],currentValue=live[key];if(Array.isArray(prior)&&Array.isArray(value)&&Array.isArray(currentValue)&&hasIds(prior)&&hasIds(value)&&hasIds(currentValue)){const removed=new Set(prior.filter(item=>!value.some(candidate=>candidate.id===item.id)).map(item=>item.id));const added=value.filter(item=>!prior.some(candidate=>candidate.id===item.id));Object.assign(merged,{[key]:[...currentValue.filter(item=>!removed.has(item.id)),...added.filter(item=>!currentValue.some(candidate=>candidate.id===item.id))]});}else Object.assign(merged,{[key]:value});}result=result.map(item=>item.id===old.id?merged:item);}}
  for(const item of after)if(!before.some(old=>old.id===item.id)&&!result.some(existing=>existing.id===item.id))result.push(item);
  return result;
 };
 return {users:mergeList(base.users,next.users,latest.users),docs:mergeList(base.docs,next.docs,latest.docs),tasks:mergeList(base.tasks,next.tasks,latest.tasks),notifications:mergeList(base.notifications,next.notifications,latest.notifications),activities:mergeList(base.activities,next.activities,latest.activities)};
}
export function logActivitySafe(db:DB,actor:string,action:string,detail:string):DB{return logActivity(db,actor,action,detail)}
export function saveBlob(id: string, blob: Blob): Promise<void> {
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open("rwv-workhub-files",1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains("files"))req.result.createObjectStore("files")};
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{ const db=req.result;const tx=db.transaction("files","readwrite");tx.objectStore("files").put(blob,id);tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>{db.close();reject(tx.error)}; };
 });
}
export function getBlob(id: string): Promise<Blob | undefined> {
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open("rwv-workhub-files",1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains("files"))req.result.createObjectStore("files")};
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{ const database=req.result; const get=database.transaction("files","readonly").objectStore("files").get(id); get.onsuccess=()=>{database.close();resolve(get.result as Blob|undefined);}; get.onerror=()=>{database.close();reject(get.error)}; };
 });
}
export const categories=["Monitoring Links","PowerPoint","Excel","Surat","Lampiran Surat","Dokumen Lainnya"];
export const statusColor: Record<TaskStatus,string>={Berjalan:"blue", "Menunggu Review":"amber", Revisi:"orange", Disetujui:"green", Ditolak:"red"};
export const dateShort=(d:string)=>new Intl.DateTimeFormat("id-ID",{day:"2-digit",month:"short",year:"numeric",timeZone:"Asia/Jakarta"}).format(new Date(d));