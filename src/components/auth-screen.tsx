'use client';
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, ShieldCheck, Boxes } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase";

export default function AuthScreen(){
 const router=useRouter();const [mode,setMode]=useState<"login"|"register">("login");const [name,setName]=useState("");const [email,setEmail]=useState("");const [password,setPassword]=useState("");const [role,setRole]=useState<"admin"|"user">("user");const [show,setShow]=useState(false);const [error,setError]=useState("");const [message,setMessage]=useState("");const [busy,setBusy]=useState(false);
 const configured=Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setError("");setMessage("");setBusy(true);try{
  const supabase=getSupabaseClient();if(!supabase)throw new Error("Backend belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, lalu jalankan migrasi Supabase.");
  const mail=email.trim().toLowerCase();
  if(mode==="register"){
   if(name.trim().length<2)throw new Error("Nama minimal 2 karakter.");if(password.length<10)throw new Error("Kata sandi minimal 10 karakter.");
   const {data,error:signUpError}=await supabase.auth.signUp({email:mail,password,options:{data:{name:name.trim(),requested_role:role},emailRedirectTo:`${window.location.origin}/dashboard`}});
   if(signUpError)throw signUpError;
   if(data.session)router.push("/dashboard");
   else setMessage("Akun dibuat. Periksa email untuk konfirmasi sebelum masuk. Hak admin hanya diberikan jika email sudah dimasukkan ke admin allowlist Supabase.");
  }else{
   const {error:signInError}=await supabase.auth.signInWithPassword({email:mail,password});if(signInError)throw signInError;
   const {data:profile,error:profileError}=await supabase.rpc("get_my_profile");if(profileError)throw profileError;
   if(!profile)throw new Error("Profil akun tidak ditemukan. Pastikan migrasi database berhasil dijalankan.");
   if(!profile.active){await supabase.auth.signOut();throw new Error("Akun dinonaktifkan. Hubungi administrator.");}
   router.push("/dashboard");
  }
 }catch(err){setError(err instanceof Error?err.message:"Permintaan autentikasi gagal.");}finally{setBusy(false)}}
 return <main className="auth-page"><section className="auth-aside"><div className="brand-mark"><Boxes size={22}/></div><div className="aside-copy"><span className="eyebrow">BNI · REGIONAL WHOLESALE</span><h1>Kerja terhubung.<br/><em>Nilai bertumbuh.</em></h1><p>Ruang kerja digital untuk mengelola arsip, pekerjaan, dan alur kolaborasi rantai nilai regional.</p></div><div className="aside-bottom"><ShieldCheck size={16}/> Akun dan alur tugas memakai workspace bersama</div><div className="aside-grid" aria-hidden="true"/></section>
 <section className="auth-main"><div className="auth-top"><span className="brand-mini"><span className="mini-icon">RW</span> RWV <b>WorkHub</b></span><span>Regional Wholesale &amp; Value Chain Workspace</span></div><div className="auth-card"><div className="auth-welcome"><span className="eyebrow">AKSES WORKSPACE</span><h2>{mode==="login"?"Selamat datang kembali":"Buat akun workspace"}</h2><p>{mode==="login"?"Masuk untuk melanjutkan pekerjaan tim Anda.":"Daftarkan akun workspace bersama."}</p></div><form onSubmit={submit} className="auth-form">
 {mode==="register"&&<><label>Nama lengkap<input autoComplete="name" value={name} onChange={e=>setName(e.target.value)} placeholder="Nama Anda" required/></label><label>Peran awal<select value={role} onChange={e=>setRole(e.target.value as "admin"|"user")}><option value="user">User — anggota tim</option><option value="admin">Admin — administrator</option></select><small>Hak Admin hanya aktif untuk email yang sudah dimasukkan ke admin allowlist Supabase.</small></label></>}
 <label>Email<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="nama@perusahaan.co.id" required/></label><label>Kata sandi<div className="password-wrap"><input type={show?"text":"password"} autoComplete={mode==="login"?"current-password":"new-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Minimal 10 karakter" required minLength={mode==="register"?10:1}/><button type="button" className="eye-button" onClick={()=>setShow(!show)} aria-label={show?"Sembunyikan kata sandi":"Tampilkan kata sandi"}>{show?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>
 {!configured&&<div className="form-error" role="alert">Supabase belum disiapkan. Lengkapi environment variables dan jalankan migrasi database terlebih dahulu.</div>}
 {error&&<div className="form-error" role="alert">{error}</div>}{message&&<div className="form-success" role="status">{message}</div>}<button className="primary-button auth-submit" disabled={busy||!configured}>{busy?"Memproses…":mode==="login"?"Masuk ke workspace":"Buat akun"}<ArrowRight size={17}/></button></form><div className="auth-switch">{mode==="login"?"Belum memiliki akun? ":"Sudah memiliki akun? "}<button onClick={()=>{setMode(mode==="login"?"register":"login");setError("");setMessage("")}}>{mode==="login"?"Daftar akun":"Masuk"}</button></div><div className="demo-note"><span className="dot"/> Supabase workspace <span>•</span> data dibagikan antar akun terdaftar</div></div><footer className="auth-footer">RWV WorkHub <span>·</span> Workspace kolaborasi</footer></section></main>
}
