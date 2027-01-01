import { NextRequest, NextResponse } from "next/server";
export async function POST(req:NextRequest) {
  const key=process.env.GEMINI_API_KEY;
  if(!key) return NextResponse.json({error:"Asisten AI belum aktif. Tambahkan GEMINI_API_KEY di Vercel Environment Variables."},{status:503});
  try {
    const body=await req.json();
    const question=String(body.question||"").slice(0,2500);
    const context=JSON.stringify(body.context||{}).slice(0,18000);
    if(!question.trim()) return NextResponse.json({error:"Tulis pertanyaan terlebih dahulu."},{status:400});
    const prompt=`Anda adalah DaffaFX US Macro Intelligence, analis makroekonomi Amerika Serikat. Jawab dalam Bahasa Indonesia yang jelas dan profesional. Gunakan hanya data dalam konteks; jangan mengarang angka, tanggal rilis, atau probabilitas. Bedakan FAKTA DATA, INTERPRETASI, dan RISIKO. Jika data kosong atau tertunda, katakan demikian. Jangan memberi kepastian arah harga atau instruksi investasi personal. Jelaskan transmisi dampak ke USD, yield Treasury, dan XAUUSD secara kondisional. Pertanyaan: ${question}\nKONTEKS DATA TERMINAL: ${context}`;
    const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key="+key,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.25,maxOutputTokens:900}})});
    const data=await r.json();
    if(!r.ok) return NextResponse.json({error:data.error?.message||"Penyedia AI sedang tidak tersedia."},{status:502});
    const answer=data.candidates?.[0]?.content?.parts?.map((p:any)=>p.text||"").join("\n")||"AI tidak menghasilkan jawaban.";
    return NextResponse.json({answer,model:"Gemini 3.5 Flash-Lite",updatedAt:new Date().toISOString()});
  } catch { return NextResponse.json({error:"Permintaan analisis gagal diproses."},{status:500}); }
}