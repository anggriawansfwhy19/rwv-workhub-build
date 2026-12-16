import { NextResponse } from "next/server";

const MAX_BYTES=50*1024*1024;
const ALLOWED=new Set(["pdf","doc","docx","xls","xlsx","csv","ppt","pptx","txt","png","jpg","jpeg","webp","zip"]);
const BLOCKED=new Set(["exe","bat","cmd","sh","js","msi","ps1","vbs"]);

export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){
 try{
  const {id}=await params;
  if(!/^[0-9a-f-]{36}$/i.test(id))return NextResponse.json({error:"ID berkas tidak valid."},{status:400});
  const form=await request.formData();const file=form.get("file");
  if(!(file instanceof File))return NextResponse.json({error:"Berkas wajib dipilih."},{status:400});
  const ext=file.name.split(".").pop()?.toLowerCase()||"";
  if(BLOCKED.has(ext)||!ALLOWED.has(ext))return NextResponse.json({error:"Tipe berkas tidak diizinkan."},{status:415});
  if(file.size>MAX_BYTES)return NextResponse.json({error:"Ukuran maksimum 50 MB."},{status:413});
  return NextResponse.json({ok:true,message:"Validasi berkas lolos. Penyimpanan demonstrasi dilakukan di browser."},{status:200});
 }catch{return NextResponse.json({error:"Permintaan berkas tidak dapat diproses."},{status:400});}
}
