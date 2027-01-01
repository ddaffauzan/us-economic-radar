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
async function getSeries(s:{id:string;name:string;group:string;unit:string;frequency:string},key?:string){
 let observations:any[]=[];
 if(key){
  const u=new URL("https://api.stlouisfed.org/fred/series/observations");
  u.searchParams.set("series_id",s.id);u.searchParams.set("api_key",key);u.searchParams.set("file_type","json");u.searchParams.set("sort_order","desc");u.searchParams.set("limit","36");
  const r=await fetch(u.toString(),{next:{revalidate:1800}});if(!r.ok)throw new Error(s.id+" FRED API "+r.status);
  const j=await r.json();observations=(j.observations||[]).filter((x:any)=>x.value!=="."&&Number.isFinite(Number(x.value))).reverse().map((x:any)=>({date:x.date,value:Number(x.value)}));
 }else{
  const r=await fetch("https://fred.stlouisfed.org/graph/fredgraph.csv?id="+s.id,{next:{revalidate:1800}});if(!r.ok)throw new Error(s.id+" FRED CSV "+r.status);
  const csv=await r.text();observations=csv.trim().split(/\\r?\\n/).slice(1).map(line=>{const [date,raw]=line.split(",");return {date,value:Number(raw)}}).filter(x=>x.date&&Number.isFinite(x.value)).slice(-36);
 }
 const latest=observations.at(-1),previous=observations.at(-2);
 return {...s,latest:latest?.value??null,previous:previous?.value??null,date:latest?.date??null,observations,status:latest?"available":"no-data"};
}
export async function GET(){
 try{
  const key=process.env.FRED_API_KEY;
  const settled=await Promise.allSettled(SERIES.map(s=>getSeries(s,key)));
  const series=settled.filter((x):x is PromiseFulfilledResult<any>=>x.status==="fulfilled").map(x=>x.value);
  const failed=settled.filter(x=>x.status==="rejected").length;
  return NextResponse.json({ok:series.length>0,configured:true,updatedAt:new Date().toISOString(),source:"Federal Reserve Bank of St. Louis — FRED. Original source agencies vary by series.",mode:key?"FRED API":"FRED public graph CSV",error:series.length===0?"FRED data is temporarily unreachable.":failed?failed+" series temporarily unavailable.":"",series});
 }catch(e){return NextResponse.json({ok:false,configured:false,error:e instanceof Error?e.message:"Unable to load FRED",series:[]},{status:502});}
}
