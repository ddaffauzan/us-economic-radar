import { NextResponse } from "next/server";
export const revalidate = 1800;
const SERIES = [
  {id:"FEDFUNDS",name:"Fed Funds Rate",group:"MONETARY",unit:"%",frequency:"Monthly"},
  {id:"CPIAUCSL",name:"CPI Index",group:"INFLATION",unit:"Index",frequency:"Monthly"},
  {id:"CPILFESL",name:"Core CPI Index",group:"INFLATION",unit:"Index",frequency:"Monthly"},
  {id:"PCEPI",name:"PCE Price Index",group:"INFLATION",unit:"Index",frequency:"Monthly"},
  {id:"PCEPILFE",name:"Core PCE Price Index",group:"INFLATION",unit:"Index",frequency:"Monthly"},
  {id:"UNRATE",name:"Unemployment Rate",group:"LABOR",unit:"%",frequency:"Monthly"},
  {id:"PAYEMS",name:"Nonfarm Payrolls",group:"LABOR",unit:"Thousands",frequency:"Monthly"},
  {id:"GDP",name:"Gross Domestic Product",group:"GROWTH",unit:"Billions USD",frequency:"Quarterly"},
  {id:"DGS10",name:"10Y Treasury Yield",group:"BONDS",unit:"%",frequency:"Daily"},
  {id:"DGS2",name:"2Y Treasury Yield",group:"BONDS",unit:"%",frequency:"Daily"},
  {id:"T10Y2Y",name:"10Y–2Y Yield Spread",group:"BONDS",unit:"%",frequency:"Daily"},
  {id:"DTWEXBGS",name:"Trade Weighted US Dollar",group:"USD",unit:"Index",frequency:"Daily"},
  {id:"VIXCLS",name:"VIX Volatility Index",group:"MARKET",unit:"Index",frequency:"Daily"},
  {id:"INDPRO",name:"Industrial Production",group:"GROWTH",unit:"Index",frequency:"Monthly"},
  {id:"RSAFS",name:"Retail Sales",group:"CONSUMER",unit:"Millions USD",frequency:"Monthly"},
  {id:"HOUST",name:"Housing Starts",group:"HOUSING",unit:"Thousands",frequency:"Monthly"},
  {id:"UMCSENT",name:"Consumer Sentiment",group:"CONSUMER",unit:"Index",frequency:"Monthly"}
];
export async function GET() {
  const key=process.env.FRED_API_KEY;
  if(!key) return NextResponse.json({ok:false,configured:false,error:"FRED_API_KEY belum dipasang di Vercel.",source:"Federal Reserve Bank of St. Louis — FRED",series:[]},{status:200});
  try {
    const results=await Promise.all(SERIES.map(async s=>{
      const url=new URL("https://api.stlouisfed.org/fred/series/observations");
      url.searchParams.set("series_id",s.id); url.searchParams.set("api_key",key);
      url.searchParams.set("file_type","json"); url.searchParams.set("sort_order","desc"); url.searchParams.set("limit","36");
      const r=await fetch(url.toString(),{next:{revalidate:1800}});
      if(!r.ok) throw new Error(s.id+" returned "+r.status);
      const j=await r.json();
      const obs=(j.observations||[]).filter((x:any)=>x.value!=="." && Number.isFinite(Number(x.value))).reverse();
      const latest=obs.at(-1), previous=obs.at(-2);
      return {...s,latest:latest?Number(latest.value):null,previous:previous?Number(previous.value):null,date:latest?.date??null,observations:obs.map((x:any)=>({date:x.date,value:Number(x.value)})),status:latest?"live":"no-data"};
    }));
    return NextResponse.json({ok:true,configured:true,updatedAt:new Date().toISOString(),source:"FRED — Federal Reserve Bank of St. Louis; original sources vary by series.",series:results});
  } catch(e) {
    return NextResponse.json({ok:false,configured:true,error:e instanceof Error?e.message:"Unable to load FRED data",source:"FRED",series:[]},{status:502});
  }
}