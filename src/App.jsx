import { useState, useEffect, useCallback } from "react";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import {
  LayoutDashboard, Users, Wrench, DollarSign, Phone, Home,
  Settings, Plus, Building2, ChevronRight, Star, Mail, Calendar,
  Search, AlertTriangle, CheckCircle, Zap, Bell, Download,
  X, Edit2, Trash2, ArrowLeft, User, Pencil, Check,
  ClipboardList, Wifi, WifiOff, Loader, CreditCard, Lock, ExternalLink
} from "lucide-react";

/* ================================================================
   ██████╗ ██████╗ ███╗   ██╗███████╗██╗ ██████╗
  ██╔════╝██╔═══██╗████╗  ██║██╔════╝██║██╔════╝
  ██║     ██║   ██║██╔██╗ ██║█████╗  ██║██║  ███╗
  ██║     ██║   ██║██║╚██╗██║██╔══╝  ██║██║   ██║
  ╚██████╗╚██████╔╝██║ ╚████║██║     ██║╚██████╔╝
   ╚═════╝ ╚═════╝ ╚═╝  ╚═══╝╚═╝     ╚═╝ ╚═════╝

  ┌─────────────────────────────────────────────────────────┐
  │  STEP 1: Paste your Supabase Project URL below          │
  │  STEP 2: Paste your Supabase Anon Key below             │
  │                                                         │
  │  Find both at: app.supabase.com → Settings → API       │
  └─────────────────────────────────────────────────────────┘
================================================================ */

const SB_URL = "https://vaahhnxghsnqhdlbtmnu.supabase.co";
const SB_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZhYWhobnhnaHNucWhkbGJ0bW51Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgyOTIwMzgsImV4cCI6MjA5Mzg2ODAzOH0.qoOY1LyvKXZ3np7ikWT2Avxp24Q1n0utqXvCvJl0y6w";

/* ── Live check — do not edit ── */
const LIVE = SB_URL !== "YOUR_SUPABASE_URL" && SB_KEY !== "YOUR_SUPABASE_ANON_KEY";

/* ================================================================
   SUPABASE REST CLIENT
   Calls Supabase's PostgREST API using fetch().
   No SDK needed — works in any JavaScript environment.
================================================================ */
const SB = {
  h: {
    "apikey": SB_KEY,
    "Authorization": `Bearer ${SB_KEY}`,
    "Content-Type": "application/json",
    "Prefer": "return=representation",
  },
  async get(table, qs = "") {
    const r = await fetch(`${SB_URL}/rest/v1/${table}${qs}`, { headers: this.h });
    if (!r.ok) throw new Error(`GET ${table} failed: ${await r.text()}`);
    return r.json();
  },
  async post(table, body) {
    const r = await fetch(`${SB_URL}/rest/v1/${table}`, { method: "POST", headers: this.h, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(`POST ${table} failed: ${await r.text()}`);
    return r.json();
  },
  async patch(table, id, body) {
    const r = await fetch(`${SB_URL}/rest/v1/${table}?id=eq.${id}`, { method: "PATCH", headers: this.h, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(`PATCH ${table} failed: ${await r.text()}`);
    return r.json();
  },
  async del(table, id) {
    const r = await fetch(`${SB_URL}/rest/v1/${table}?id=eq.${id}`, { method: "DELETE", headers: this.h });
    if (!r.ok) throw new Error(`DELETE ${table} failed: ${await r.text()}`);
  },
};

/* ── Map DB rows → app shape ── */
const fromDbTenant    = t => ({ ...t, pid: t.property_id, type: t.type, sqft: t.sqft, ini: ini(t.name) });
const fromDbMaint     = m => ({ ...m, pid: m.property_id, cat: m.category, desc: m.description, date: m.submitted_date, tenant: m.tenant_name });
const fromDbVendor    = v => ({ ...v, contact: v.contact_name });
const fromDbProperty  = p => ({ ...p, totalUnits: p.total_units });

/* ── Map app shape → DB rows ── */
const toDbTenant   = t => ({ property_id: t.pid, name: t.name, unit: t.unit, floor: t.floor || 1, type: t.type, sqft: t.sqft, rent: Number(t.rent) || 0, paid: !!t.paid, phone: t.phone, email: t.email, lease_start: t.leaseStart, lease_end: t.leaseEnd, move_in: t.moveIn, status: t.status, notes: t.notes });
const toDbMaint    = m => ({ property_id: m.pid, unit: m.unit, tenant_name: m.tenant, title: m.title, category: m.cat, priority: m.priority, status: m.status || "open", submitted_date: m.date, description: m.desc, vendor: m.vendor || null });
const toDbVendor   = v => ({ name: v.name, category: v.cat, contact_name: v.contact, phone: v.phone, email: v.email, rating: Number(v.rating) || 5, notes: v.notes });
const toDbProperty = p => ({ name: p.name, address: p.address, city: p.city, state: p.state, zip: p.zip, photo: p.photo, type: p.type, notes: p.notes, total_units: Number(p.totalUnits) || 0 });

/* ── Seed data (used when not connected to Supabase) ── */
const TERRA_PALM = { id: "seed-1", name: "Terra Palm", address: "3050 NW 68th St", city: "Fort Lauderdale", state: "FL", zip: "33309", photo: "https://images1.apartments.com/i2/KS4cuoKXLN99sWqa8C73nUSahj23sbCXCoprPAa9gbs/116/terra-palm-fort-lauderdale-fl-primary-photo.jpg", type: "Apartment Complex", notes: "Contemporary design. Quartz countertops, stainless appliances, hurricane-impact windows, in-unit W/D, wood-style flooring. Pet-friendly up to 70 lbs.", totalUnits: 22 };
const SEED_TENANTS = [
  {id:"t1", pid:"seed-1",name:"Marcus Webb",    ini:"MW",unit:"101",floor:1,type:"1BR",  sqft:"898",  rent:1750,paid:true, phone:"954-555-0142",email:"m.webb@email.com",    leaseStart:"Jan 15, 2024",leaseEnd:"Dec 31, 2025",moveIn:"Jan 15, 2024",status:"current",notes:""},
  {id:"t2", pid:"seed-1",name:"Anaya Torres",   ini:"AT",unit:"102",floor:1,type:"1BR",  sqft:"898",  rent:1750,paid:true, phone:"954-555-0261",email:"a.torres@email.com",  leaseStart:"Sep 1, 2023", leaseEnd:"Aug 31, 2025",moveIn:"Sep 1, 2023", status:"current",notes:""},
  {id:"t3", pid:"seed-1",name:"Devon Castillo", ini:"DC",unit:"103",floor:1,type:"1BR",  sqft:"898",  rent:1800,paid:false,phone:"954-555-0389",email:"d.castillo@email.com",leaseStart:"Jul 1, 2023", leaseEnd:"Jun 30, 2025",moveIn:"Jul 1, 2023", status:"late",   notes:"AC issue open"},
  {id:"t4", pid:"seed-1",name:"Priya Nair",     ini:"PN",unit:"104",floor:1,type:"1BR",  sqft:"898",  rent:1750,paid:true, phone:"954-555-0417",email:"p.nair@email.com",    leaseStart:"Dec 1, 2023", leaseEnd:"Nov 30, 2025",moveIn:"Dec 1, 2023", status:"current",notes:""},
  {id:"t5", pid:"seed-1",name:"Khalil Freeman", ini:"KF",unit:"105",floor:1,type:"2BR",  sqft:"1,180",rent:2150,paid:false,phone:"954-555-0503",email:"k.freeman@email.com", leaseStart:"Apr 1, 2024", leaseEnd:"Mar 31, 2026",moveIn:"Apr 1, 2024", status:"late",   notes:""},
  {id:"t6", pid:"seed-1",name:"Sofia Reyes",    ini:"SR",unit:"106",floor:1,type:"1BR",  sqft:"898",  rent:1750,paid:true, phone:"954-555-0672",email:"s.reyes@email.com",   leaseStart:"Nov 1, 2023", leaseEnd:"Oct 31, 2025",moveIn:"Nov 1, 2023", status:"current",notes:""},
  {id:"t7", pid:"seed-1",name:"James Holloway", ini:"JH",unit:"107",floor:1,type:"2BR",  sqft:"1,180",rent:2100,paid:true, phone:"954-555-0724",email:"j.holloway@email.com",leaseStart:"Feb 1, 2024", leaseEnd:"Jan 31, 2026",moveIn:"Feb 1, 2024", status:"current",notes:""},
  {id:"t8", pid:"seed-1",name:"Lena Park",      ini:"LP",unit:"108",floor:1,type:"1BR",  sqft:"898",  rent:1800,paid:false,phone:"954-555-0851",email:"l.park@email.com",    leaseStart:"Aug 1, 2023", leaseEnd:"Jul 31, 2025",moveIn:"Aug 1, 2023", status:"notice", notes:"Vacating Jul 31"},
  {id:"t9", pid:"seed-1",name:"Omar Diallo",    ini:"OD",unit:"201",floor:2,type:"2BR",  sqft:"1,180",rent:2200,paid:true, phone:"954-555-0936",email:"o.diallo@email.com",  leaseStart:"Oct 1, 2023", leaseEnd:"Sep 30, 2025",moveIn:"Oct 1, 2023", status:"current",notes:""},
  {id:"t10",pid:"seed-1",name:"Carmen Vega",    ini:"CV",unit:"202",floor:2,type:"2BR",  sqft:"1,180",rent:2250,paid:true, phone:"954-555-1001",email:"c.vega@email.com",    leaseStart:"Mar 1, 2024", leaseEnd:"Feb 28, 2026",moveIn:"Mar 1, 2024", status:"current",notes:""},
  {id:"t11",pid:"seed-1",name:"Tasha Monroe",   ini:"TM",unit:"203",floor:2,type:"1BR",  sqft:"898",  rent:1900,paid:true, phone:"954-555-1234",email:"t.monroe@email.com",  leaseStart:"Dec 1, 2023", leaseEnd:"Nov 30, 2025",moveIn:"Dec 1, 2023", status:"current",notes:""},
  {id:"t12",pid:"seed-1",name:"Jared Kim",      ini:"JK",unit:"204",floor:2,type:"2BR",  sqft:"1,180",rent:2200,paid:false,phone:"954-555-2345",email:"j.kim@email.com",     leaseStart:"May 1, 2024", leaseEnd:"Apr 30, 2026",moveIn:"May 1, 2024", status:"late",   notes:""},
  {id:"t13",pid:"seed-1",name:"Fatima Hassan",  ini:"FH",unit:"205",floor:2,type:"2BR",  sqft:"1,180",rent:2300,paid:true, phone:"954-555-3456",email:"f.hassan@email.com",  leaseStart:"Sep 1, 2023", leaseEnd:"Aug 31, 2025",moveIn:"Sep 1, 2023", status:"current",notes:""},
  {id:"t14",pid:"seed-1",name:"Elijah Cross",   ini:"EC",unit:"206",floor:2,type:"2BR",  sqft:"1,180",rent:2250,paid:true, phone:"954-555-4567",email:"e.cross@email.com",   leaseStart:"Jan 1, 2024", leaseEnd:"Dec 31, 2025",moveIn:"Jan 1, 2024", status:"current",notes:""},
  {id:"t15",pid:"seed-1",name:"Naomi Okafor",   ini:"NO",unit:"207",floor:2,type:"1BR",  sqft:"898",  rent:1900,paid:false,phone:"954-555-5678",email:"n.okafor@email.com",  leaseStart:"Aug 1, 2023", leaseEnd:"Jul 31, 2025",moveIn:"Aug 1, 2023", status:"late",   notes:""},
  {id:"t16",pid:"seed-1",name:"Ricky Salazar",  ini:"RS",unit:"208",floor:2,type:"2BR",  sqft:"1,180",rent:2400,paid:true, phone:"954-555-6789",email:"r.salazar@email.com", leaseStart:"Feb 1, 2024", leaseEnd:"Jan 31, 2026",moveIn:"Feb 1, 2024", status:"current",notes:""},
  {id:"t17",pid:"seed-1",name:"Diane Fletcher", ini:"DF",unit:"301",floor:3,type:"Loft", sqft:"1,180",rent:2500,paid:true, phone:"954-555-7890",email:"d.fletcher@email.com",leaseStart:"Nov 1, 2023", leaseEnd:"Oct 31, 2025",moveIn:"Nov 1, 2023", status:"current",notes:""},
  {id:"t18",pid:"seed-1",name:"Andre Williams", ini:"AW",unit:"302",floor:3,type:"Loft", sqft:"1,180",rent:2400,paid:true, phone:"954-555-8901",email:"a.williams@email.com",leaseStart:"Apr 1, 2024", leaseEnd:"Mar 31, 2026",moveIn:"Apr 1, 2024", status:"current",notes:""},
  {id:"t19",pid:"seed-1",name:"Yuki Tanaka",    ini:"YT",unit:"303",floor:3,type:"Loft", sqft:"1,180",rent:2500,paid:false,phone:"954-555-9012",email:"y.tanaka@email.com",  leaseStart:"Oct 1, 2023", leaseEnd:"Sep 30, 2025",moveIn:"Oct 1, 2023", status:"late",   notes:""},
  {id:"t20",pid:"seed-1",name:"Brianna Cole",   ini:"BC",unit:"304",floor:3,type:"Loft", sqft:"1,180",rent:2400,paid:true, phone:"954-555-0123",email:"b.cole@email.com",    leaseStart:"Jul 1, 2024", leaseEnd:"Jun 30, 2026",moveIn:"Jul 1, 2024", status:"current",notes:""},
  {id:"t21",pid:"seed-1",name:"Samuel Pierce",  ini:"SP",unit:"305",floor:3,type:"Loft", sqft:"1,180",rent:2500,paid:true, phone:"954-555-1230",email:"s.pierce@email.com",  leaseStart:"Jan 1, 2024", leaseEnd:"Dec 31, 2025",moveIn:"Jan 1, 2024", status:"current",notes:""},
  {id:"t22",pid:"seed-1",name:"Zoe Osei",       ini:"ZO",unit:"306",floor:3,type:"Loft", sqft:"1,180",rent:2800,paid:false,phone:"954-555-2301",email:"z.osei@email.com",    leaseStart:"Jun 1, 2023", leaseEnd:"May 31, 2025",moveIn:"Jun 1, 2023", status:"late",   notes:""},
];
const SEED_MAINT = [
  {id:"m1",pid:"seed-1",unit:"103",tenant:"Devon Castillo", title:"AC unit not cooling",       cat:"HVAC",      priority:"urgent",status:"open",        date:"May 6",desc:"Running all day — temp won't drop below 82°F.",vendor:null},
  {id:"m2",pid:"seed-1",unit:"105",tenant:"Khalil Freeman", title:"Water heater leaking",      cat:"Plumbing",  priority:"high",  status:"in-progress", date:"May 5",desc:"Drip from pressure relief valve, worsening.",  vendor:"Mike's Plumbing"},
  {id:"m3",pid:"seed-1",unit:"207",tenant:"Naomi Okafor",   title:"Ceiling fan non-functional",cat:"Electrical",priority:"medium",status:"in-progress", date:"May 4",desc:"Fan makes grinding noise, won't spin.",        vendor:"ProElectric LLC"},
  {id:"m4",pid:"seed-1",unit:"303",tenant:"Yuki Tanaka",    title:"Dishwasher not draining",   cat:"Appliance", priority:"medium",status:"open",        date:"May 3",desc:"Water pools at the bottom after every cycle.", vendor:null},
  {id:"m5",pid:"seed-1",unit:"108",tenant:"Lena Park",      title:"Carpet replacement needed", cat:"Flooring",  priority:"low",   status:"open",        date:"May 2",desc:"Heavy wear and stain — tenant gave notice.",   vendor:null},
];
const SEED_VENDORS = [
  {id:"v1",name:"Mike's Plumbing",   cat:"Plumbing",  contact:"Mike Russo",   phone:"954-555-1200",email:"mike@mikesplumbing.com", rating:5,notes:"24/7 emergency response, 2 years in, never missed a call."},
  {id:"v2",name:"ProElectric LLC",   cat:"Electrical",contact:"Sandra Torres",phone:"954-555-3344",email:"info@proelectric.com",   rating:4,notes:"Licensed & insured. Excellent on panel and fixture work."},
  {id:"v3",name:"CoolAir HVAC",      cat:"HVAC",      contact:"David Kim",    phone:"954-555-5567",email:"david@coolair.com",      rating:5,notes:"Fast response, fair pricing. Essential for FL summers."},
  {id:"v4",name:"Pristine Carpets",  cat:"Flooring",  contact:"Jay Williams", phone:"954-555-7789",email:"jay@pristinecarpets.com",rating:4,notes:"Stain removal and full replacement. Quick unit turnovers."},
  {id:"v5",name:"Handyman Pro",      cat:"General",   contact:"Robert Chen",  phone:"954-555-9900",email:"rob@handymanpro.com",    rating:4,notes:"Reliable for small-to-medium jobs. Doors, locks, fixtures."},
  {id:"v6",name:"AllPaint Solutions",cat:"Painting",  contact:"Maria Lopez",  phone:"954-555-1122",email:"maria@allpaint.com",     rating:5,notes:"Full unit turnover paint. Excellent finish, 2-day turnaround."},
];

/* ── Branding ── */
const LOGO    = "https://cdn.prod.website-files.com/691115821a026cc99483f73b/6911292c0fcfc7c8195a3123_Doginal%20Dogs%20LOGO%20White.png";
const DOG_GIF = "https://cdn.prod.website-files.com/691115821a026cc99483f73b/6912468176260b6e2ba1c5fa_king.gif";

/* ── Theme ── */
const C = {
  bg:"#060606",panel:"#0B0B0B",card:"#101010",
  border:"#1E1E1E",borderHi:"#303030",
  accent:"#D4A520",accentHi:"#F0BE30",accentDim:"#8A6A10",accentBg:"#171000",
  text:"#F2F2F2",sub:"#ABABAB",muted:"#666666",dim:"#323232",
  success:"#22C55E",successBg:"#030D06",
  danger:"#F04545",dangerBg:"#110303",
  warning:"#F59E0B",warningBg:"#120900",
  info:"#60A5FA",infoBg:"#030C1C",
  overlay:"rgba(0,0,0,0.75)",
};

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap');
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  ::-webkit-scrollbar{width:3px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:#2a2a2a;border-radius:2px}
  input,select,textarea{color-scheme:dark}button{cursor:pointer}
  button:focus,input:focus,select:focus,textarea:focus{outline:none}
  .dotbg{background-color:#060606;background-image:radial-gradient(rgba(212,165,32,.05) 1px,transparent 1px);background-size:22px 22px}
  @keyframes spin{to{transform:rotate(360deg)}}
`;

/* ── Utils ── */
const ini   = n => (n||"").trim().split(" ").map(w=>w[0]||"").join("").toUpperCase().slice(0,2)||"??";
const fmt$  = n => `$${Number(n||0).toLocaleString()}`;
const uid   = () => typeof crypto!=="undefined"&&crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2,9)}`;
const INP   = {width:"100%",background:"#0A0A0A",border:"1px solid #1E1E1E",borderRadius:7,padding:"9px 12px",color:"#F2F2F2",fontSize:13,fontFamily:"inherit"};

/* ================================================================
   SHARED UI COMPONENTS
================================================================ */
function Bdg({children,type="default"}){
  const m={current:{bg:C.successBg,color:C.success,b:C.success+"40"},late:{bg:C.dangerBg,color:C.danger,b:C.danger+"50"},notice:{bg:C.warningBg,color:C.warning,b:C.warning+"50"},urgent:{bg:C.dangerBg,color:C.danger,b:C.danger+"60"},high:{bg:"#120800",color:"#E07820",b:"#E0782050"},medium:{bg:C.infoBg,color:C.info,b:C.info+"40"},low:{bg:"#111",color:C.muted,b:C.dim},open:{bg:C.dangerBg,color:C.danger,b:C.danger+"40"},"in-progress":{bg:C.warningBg,color:C.warning,b:C.warning+"40"},resolved:{bg:C.successBg,color:C.success,b:C.success+"40"},paid:{bg:C.successBg,color:C.success,b:C.success+"40"},overdue:{bg:C.dangerBg,color:C.danger,b:C.danger+"40"},default:{bg:C.card,color:C.muted,b:C.border}};
  const s=m[type]||m.default;
  return <span style={{display:"inline-block",background:s.bg,color:s.color,border:`1px solid ${s.b}`,borderRadius:4,padding:"2px 8px",fontSize:10,fontWeight:700,letterSpacing:"0.07em",textTransform:"uppercase",whiteSpace:"nowrap"}}>{children}</span>;
}
function Stat({label,value,sub,gold}){
  return <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:10,padding:"15px 18px",borderTop:`2px solid ${gold?C.accent:C.border}`}}><div style={{color:C.muted,fontSize:10,fontWeight:700,letterSpacing:"0.1em",textTransform:"uppercase",marginBottom:9}}>{label}</div><div style={{color:gold?C.accent:C.text,fontSize:24,fontWeight:800,letterSpacing:"-0.02em",lineHeight:1}}>{value}</div>{sub&&<div style={{color:C.muted,fontSize:11,marginTop:5}}>{sub}</div>}</div>;
}
function Alrt({type,title,sub}){
  const s={urgent:{bg:C.dangerBg,b:C.danger+"55",icon:<AlertTriangle size={14} color={C.danger}/>,color:C.danger},warning:{bg:C.warningBg,b:C.warning+"55",icon:<Zap size={14} color={C.warning}/>,color:C.warning},info:{bg:C.infoBg,b:C.info+"45",icon:<Bell size={14} color={C.info}/>,color:C.info}}[type]||{};
  return <div style={{background:s.bg,border:`1px solid ${s.b}`,borderRadius:8,padding:"10px 14px",display:"flex",gap:10,alignItems:"flex-start"}}><span style={{marginTop:2,flexShrink:0}}>{s.icon}</span><div><div style={{color:s.color,fontWeight:600,fontSize:13}}>{title}</div>{sub&&<div style={{color:C.sub,fontSize:12,marginTop:2}}>{sub}</div>}</div></div>;
}
function Modal({title,onClose,children,wide=false}){
  return <div style={{position:"fixed",inset:0,background:C.overlay,zIndex:200,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}><div style={{background:C.panel,border:`1px solid ${C.borderHi}`,borderRadius:14,width:wide?680:460,maxWidth:"100%",maxHeight:"90vh",overflowY:"auto"}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"16px 22px",borderBottom:`1px solid ${C.border}`,position:"sticky",top:0,background:C.panel,zIndex:1}}><div style={{color:C.text,fontWeight:700,fontSize:15}}>{title}</div><button onClick={onClose} style={{background:"none",border:"none",color:C.muted,padding:4,borderRadius:4}}><X size={17}/></button></div><div style={{padding:"20px 22px"}}>{children}</div></div></div>;
}
function FRow({children}){return <div style={{display:"flex",gap:12,flexWrap:"wrap"}}>{children}</div>;}
function Field({label,half,children}){return <div style={{marginBottom:13,flex:half?"0 0 calc(50% - 6px)":"1 1 100%"}}><div style={{color:C.muted,fontSize:10,fontWeight:700,letterSpacing:"0.06em",textTransform:"uppercase",marginBottom:5}}>{label}</div>{children}</div>;}
function ABtn({children,onClick,variant="primary",small=false,disabled=false}){
  const bg=variant==="primary"?C.accent:variant==="danger"?C.dangerBg:C.card;
  const col=variant==="primary"?"#060606":variant==="danger"?C.danger:C.muted;
  const bdr=variant==="danger"?`1px solid ${C.danger}40`:variant==="ghost"?`1px solid ${C.border}`:"1px solid transparent";
  return <button onClick={onClick} disabled={disabled} style={{display:"inline-flex",alignItems:"center",gap:6,background:bg,color:col,border:bdr,borderRadius:7,padding:small?"6px 12px":"9px 18px",fontSize:small?11:13,fontWeight:700,flexShrink:0,fontFamily:"inherit",opacity:disabled?0.5:1}}>{children}</button>;
}
function Spinner(){return <div style={{width:18,height:18,border:"2px solid #333",borderTop:`2px solid ${C.accent}`,borderRadius:"50%",animation:"spin 0.7s linear infinite"}}/>;}

/* ── Status banner ── */
function StatusBanner(){
  if(LIVE) return(
    <div style={{background:C.successBg,border:`1px solid ${C.success}40`,borderRadius:8,padding:"8px 14px",display:"flex",alignItems:"center",gap:8,marginBottom:16}}>
      <Wifi size={13} color={C.success}/>
      <span style={{color:C.success,fontSize:12,fontWeight:600}}>Connected to Supabase — data saves automatically</span>
    </div>
  );
  return(
    <div style={{background:"#120D00",border:`1px solid ${C.warning}50`,borderRadius:8,padding:"10px 14px",marginBottom:16}}>
      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
        <WifiOff size={13} color={C.warning}/>
        <span style={{color:C.warning,fontSize:12,fontWeight:700}}>Demo mode — not connected to Supabase</span>
      </div>
      <div style={{color:C.muted,fontSize:11}}>Open the .jsx file and replace <code style={{color:C.accent,background:"#1A1200",padding:"1px 5px",borderRadius:3}}>YOUR_SUPABASE_URL</code> and <code style={{color:C.accent,background:"#1A1200",padding:"1px 5px",borderRadius:3}}>YOUR_SUPABASE_ANON_KEY</code> at the top of the file. Find these at app.supabase.com → Settings → API.</div>
    </div>
  );
}

/* ================================================================
   FORMS — Tenant, Maintenance Request, Vendor, Property
================================================================ */
function TenantForm({pid,tenant,onSave,onClose,saving}){
  const blank={name:"",unit:"",floor:"1",type:"1BR",sqft:"",rent:"",paid:false,phone:"",email:"",leaseStart:"",leaseEnd:"",moveIn:"",status:"current",notes:""};
  const [f,setF]=useState(tenant?{...tenant,rent:String(tenant.rent||"")}:blank);
  const u=k=>e=>setF({...f,[k]:e.target.value});
  const save=()=>{if(!f.name.trim()||!f.unit.trim()||!f.rent)return;onSave({...f,pid,id:tenant?tenant.id:uid(),rent:parseFloat(f.rent)||0,floor:parseInt(f.floor)||1,ini:ini(f.name)});};
  return(
    <Modal title={tenant?"Edit Tenant":"Add New Tenant"} onClose={onClose} wide>
      <Field label="Full Name *"><input value={f.name} onChange={u("name")} placeholder="First Last" style={INP} autoFocus/></Field>
      <FRow><Field label="Unit *" half><input value={f.unit} onChange={u("unit")} placeholder="101" style={INP}/></Field><Field label="Floor" half><input value={f.floor} onChange={u("floor")} type="number" style={INP}/></Field></FRow>
      <FRow><Field label="Unit Type" half><select value={f.type} onChange={u("type")} style={INP}>{["Studio","1BR","2BR","3BR","Loft","Townhome","Other"].map(t=><option key={t}>{t}</option>)}</select></Field><Field label="Sq Footage" half><input value={f.sqft} onChange={u("sqft")} placeholder="898" style={INP}/></Field></FRow>
      <FRow><Field label="Monthly Rent ($) *" half><input value={f.rent} onChange={u("rent")} type="number" placeholder="1750" style={INP}/></Field><Field label="Status" half><select value={f.status} onChange={u("status")} style={INP}>{["current","late","notice"].map(s=><option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}</select></Field></FRow>
      <FRow><Field label="Phone" half><input value={f.phone} onChange={u("phone")} placeholder="954-555-0000" style={INP}/></Field><Field label="Email" half><input value={f.email} onChange={u("email")} placeholder="tenant@email.com" style={INP}/></Field></FRow>
      <FRow><Field label="Lease Start" half><input value={f.leaseStart} onChange={u("leaseStart")} placeholder="Jan 1, 2024" style={INP}/></Field><Field label="Lease End" half><input value={f.leaseEnd} onChange={u("leaseEnd")} placeholder="Dec 31, 2025" style={INP}/></Field></FRow>
      <Field label="Move-in Date"><input value={f.moveIn} onChange={u("moveIn")} placeholder="Jan 1, 2024" style={INP}/></Field>
      <Field label="Internal Notes"><textarea value={f.notes} onChange={u("notes")} placeholder="Background check status, special agreements..." rows={2} style={{...INP,resize:"vertical"}}/></Field>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}><label style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer",color:C.sub,fontSize:13}}><input type="checkbox" checked={f.paid} onChange={e=>setF({...f,paid:e.target.checked})} style={{width:16,height:16,accentColor:C.accent}}/>Mark current month as paid</label></div>
      <div style={{display:"flex",gap:10}}><ABtn onClick={save} variant="primary" disabled={saving}>{saving?<Spinner/>:<Check size={14}/>} {tenant?"Save Changes":"Add Tenant"}</ABtn><ABtn onClick={onClose} variant="ghost">Cancel</ABtn></div>
    </Modal>
  );
}
function RequestForm({pid,tenants,onSave,onClose,saving}){
  const [f,setF]=useState({unit:"",tenant:"",title:"",cat:"Plumbing",priority:"medium",desc:"",vendor:""});
  const u=k=>e=>setF({...f,[k]:e.target.value});
  const save=()=>{if(!f.title.trim()||!f.unit.trim())return;onSave({...f,id:uid(),pid,status:"open",date:new Date().toLocaleDateString("en-US",{month:"short",day:"numeric"})});};
  return(
    <Modal title="New Maintenance Request" onClose={onClose} wide>
      <FRow><Field label="Unit *" half><input value={f.unit} onChange={u("unit")} placeholder="103" style={INP} autoFocus/></Field><Field label="Tenant" half><select value={f.tenant} onChange={u("tenant")} style={INP}><option value="">Select...</option>{tenants.map(t=><option key={t.id} value={t.name}>{t.name} ({t.unit})</option>)}</select></Field></FRow>
      <Field label="Issue Title *"><input value={f.title} onChange={u("title")} placeholder="e.g. Kitchen sink leaking" style={INP}/></Field>
      <FRow><Field label="Category" half><select value={f.cat} onChange={u("cat")} style={INP}>{["Plumbing","Electrical","HVAC","Appliance","Flooring","General","Structural","Pest Control"].map(c=><option key={c}>{c}</option>)}</select></Field><Field label="Priority" half><select value={f.priority} onChange={u("priority")} style={INP}>{["low","medium","high","urgent"].map(p=><option key={p} value={p}>{p.charAt(0).toUpperCase()+p.slice(1)}</option>)}</select></Field></FRow>
      <Field label="Description"><textarea value={f.desc} onChange={u("desc")} placeholder="Describe the issue in detail..." rows={3} style={{...INP,resize:"vertical"}}/></Field>
      <Field label="Assigned Vendor (optional)"><input value={f.vendor} onChange={u("vendor")} placeholder="e.g. Mike's Plumbing" style={INP}/></Field>
      <div style={{display:"flex",gap:10,marginTop:4}}><ABtn onClick={save} variant="primary" disabled={saving}>{saving?<Spinner/>:<Plus size={14}/>} Submit</ABtn><ABtn onClick={onClose} variant="ghost">Cancel</ABtn></div>
    </Modal>
  );
}
function VendorForm({vendor,onSave,onClose,saving}){
  const [f,setF]=useState(vendor||{name:"",cat:"Plumbing",contact:"",phone:"",email:"",rating:5,notes:""});
  const u=k=>e=>setF({...f,[k]:e.target.value});
  const save=()=>{if(!f.name.trim())return;onSave({...f,id:vendor?vendor.id:uid(),rating:parseInt(f.rating)||5});};
  return(
    <Modal title={vendor?"Edit Vendor":"Add Vendor"} onClose={onClose}>
      <Field label="Company Name *"><input value={f.name} onChange={u("name")} placeholder="Mike's Plumbing" style={INP} autoFocus/></Field>
      <FRow><Field label="Category" half><select value={f.cat} onChange={u("cat")} style={INP}>{["Plumbing","Electrical","HVAC","Flooring","Painting","General","Roofing","Landscaping","Pest Control","Other"].map(c=><option key={c}>{c}</option>)}</select></Field><Field label="Contact Name" half><input value={f.contact} onChange={u("contact")} placeholder="Mike Russo" style={INP}/></Field></FRow>
      <FRow><Field label="Phone" half><input value={f.phone} onChange={u("phone")} placeholder="954-555-0000" style={INP}/></Field><Field label="Email" half><input value={f.email} onChange={u("email")} placeholder="vendor@email.com" style={INP}/></Field></FRow>
      <FRow><Field label="Rating (1–5)" half><input value={f.rating} onChange={u("rating")} type="number" min="1" max="5" style={INP}/></Field></FRow>
      <Field label="Notes"><textarea value={f.notes} onChange={u("notes")} placeholder="Availability, specialties..." rows={2} style={{...INP,resize:"vertical"}}/></Field>
      <div style={{display:"flex",gap:10,marginTop:8}}><ABtn onClick={save} variant="primary" disabled={saving}>{saving?<Spinner/>:<Check size={14}/>} {vendor?"Save":"Add Vendor"}</ABtn><ABtn onClick={onClose} variant="ghost">Cancel</ABtn></div>
    </Modal>
  );
}
function CreateProperty({onSave,onClose,saving}){
  const [f,setF]=useState({name:"",address:"",city:"",state:"FL",zip:"",photo:"",type:"Apartment Complex",totalUnits:"",notes:""});
  const u=k=>e=>setF({...f,[k]:e.target.value});
  const save=()=>{if(!f.name.trim()||!f.address.trim()||!f.city.trim())return;onSave({...f,id:uid(),totalUnits:parseInt(f.totalUnits)||0});};
  return(
    <Modal title="Add New Property" onClose={onClose} wide>
      <Field label="Property Name *"><input value={f.name} onChange={u("name")} placeholder="Sunrise Villas" style={INP} autoFocus/></Field>
      <Field label="Street Address *"><input value={f.address} onChange={u("address")} placeholder="3050 NW 68th St" style={INP}/></Field>
      <FRow><Field label="City *" half><input value={f.city} onChange={u("city")} placeholder="Fort Lauderdale" style={INP}/></Field><Field label="State" half><input value={f.state} onChange={u("state")} placeholder="FL" style={INP}/></Field></FRow>
      <FRow><Field label="ZIP" half><input value={f.zip} onChange={u("zip")} placeholder="33309" style={INP}/></Field><Field label="Total Units" half><input value={f.totalUnits} onChange={u("totalUnits")} type="number" min="1" style={INP}/></Field></FRow>
      <Field label="Property Type"><select value={f.type} onChange={u("type")} style={INP}>{["Apartment Complex","Single Family","Duplex","Condo","Townhome","Mixed Use","Commercial"].map(t=><option key={t}>{t}</option>)}</select></Field>
      <Field label="Photo URL (optional)"><input value={f.photo} onChange={u("photo")} placeholder="https://..." style={INP}/></Field>
      <Field label="Notes / Description"><textarea value={f.notes} onChange={u("notes")} placeholder="Key features, amenities, policies..." rows={3} style={{...INP,resize:"vertical"}}/></Field>
      <div style={{display:"flex",gap:10,marginTop:4}}><ABtn onClick={save} variant="primary" disabled={saving}>{saving?<Spinner/>:<Plus size={14}/>} Create Property</ABtn><ABtn onClick={onClose} variant="ghost">Cancel</ABtn></div>
    </Modal>
  );
}
function PMSetup({pm,setPm,onClose}){
  const [f,setF]=useState({...pm});
  const save=()=>{if(f.name.trim()){setPm({...f,name:f.name.trim()});onClose();}};
  return(
    <div style={{position:"fixed",inset:0,background:C.overlay,zIndex:300,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div style={{background:C.panel,border:`1px solid ${C.accent}40`,borderRadius:16,width:440,padding:32}}>
        <div style={{textAlign:"center",marginBottom:24}}>
          <img src={LOGO} alt="Doginal Dogs" style={{height:28,objectFit:"contain",marginBottom:14}} onError={e=>e.target.style.display="none"}/>
          <div style={{color:C.accent,fontSize:10,fontWeight:800,letterSpacing:"0.14em",textTransform:"uppercase",marginBottom:6}}>Welcome to the Platform</div>
          <h2 style={{color:C.text,fontSize:20,fontWeight:800}}>Set Up Your Profile</h2>
          <p style={{color:C.muted,fontSize:13,marginTop:6}}>This appears on your dashboard and keeps everything official.</p>
        </div>
        <StatusBanner/>
        <Field label="Full Name *"><input value={f.name} onChange={e=>setF({...f,name:e.target.value})} onKeyDown={e=>e.key==="Enter"&&save()} placeholder="e.g. Rose Johnson" style={INP} autoFocus/></Field>
        <Field label="Title"><input value={f.title} onChange={e=>setF({...f,title:e.target.value})} placeholder="Property Manager" style={INP}/></Field>
        <FRow><Field label="Phone" half><input value={f.phone} onChange={e=>setF({...f,phone:e.target.value})} placeholder="954-555-0000" style={INP}/></Field><Field label="Email" half><input value={f.email} onChange={e=>setF({...f,email:e.target.value})} placeholder="you@email.com" style={INP}/></Field></FRow>
        <div style={{display:"flex",gap:10,marginTop:8}}><ABtn onClick={save} variant="primary"><Check size={14}/> Save Profile</ABtn>{pm.name&&<ABtn onClick={onClose} variant="ghost">Cancel</ABtn>}</div>
      </div>
    </div>
  );
}

/* ================================================================
   PROPERTIES OVERVIEW
================================================================ */
function Overview({properties,tenants,onEnter,onAdd,pm,onSetupPM,loading}){
  return(
    <div style={{padding:"30px 32px"}}>
      <StatusBanner/>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:28}}>
        <div>
          <div style={{color:C.accent,fontSize:10,fontWeight:800,letterSpacing:"0.14em",textTransform:"uppercase",marginBottom:5}}>Doginal Dogs Real Estate</div>
          <h1 style={{color:C.text,fontSize:22,fontWeight:800}}>{pm.name?`Welcome back, ${pm.name.split(" ")[0]} 👋`:"Your Properties"}</h1>
          <div style={{color:C.muted,fontSize:13,marginTop:4}}>{properties.length} {properties.length===1?"property":"properties"} · {tenants.length} total residents</div>
        </div>
        <div style={{display:"flex",gap:10}}>
          {!pm.name&&<ABtn onClick={onSetupPM} variant="ghost"><User size={13}/> Set Up Profile</ABtn>}
          <ABtn onClick={onAdd} variant="primary"><Plus size={13}/> Add Property</ABtn>
        </div>
      </div>
      {loading?<div style={{textAlign:"center",padding:"60px 0"}}><Spinner/></div>:
      properties.length===0?(
        <div style={{textAlign:"center",padding:"80px 0"}}>
          <Building2 size={48} color={C.dim} style={{marginBottom:16}}/>
          <div style={{color:C.text,fontWeight:700,fontSize:16,marginBottom:8}}>No properties yet</div>
          <div style={{color:C.muted,fontSize:13,marginBottom:20}}>Add your first property to get started.</div>
          <ABtn onClick={onAdd} variant="primary"><Plus size={13}/> Add Your First Property</ABtn>
        </div>
      ):(
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))",gap:16}}>
          {properties.map(p=>{
            const pt=tenants.filter(t=>t.pid===p.id);
            const col=pt.filter(t=>t.paid).reduce((s,t)=>s+t.rent,0);
            const occ=p.totalUnits>0?Math.round(pt.length/p.totalUnits*100):0;
            return(
              <div key={p.id} onClick={()=>onEnter(p.id)} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:13,overflow:"hidden",cursor:"pointer"}}
                onMouseEnter={e=>e.currentTarget.style.borderColor=C.accentDim}
                onMouseLeave={e=>e.currentTarget.style.borderColor=C.border}
              >
                <div style={{height:130,overflow:"hidden",position:"relative",background:C.panel}}>
                  {p.photo?<img src={p.photo} alt={p.name} style={{width:"100%",height:"100%",objectFit:"cover",objectPosition:"center 60%"}} onError={e=>e.target.style.display="none"}/>:<div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100%"}}><Building2 size={40} color={C.dim}/></div>}
                  <div style={{position:"absolute",inset:0,background:"linear-gradient(to bottom,transparent 40%,rgba(6,6,6,0.8))"}}/>
                  <div style={{position:"absolute",bottom:10,left:14}}>
                    <div style={{color:"#fff",fontWeight:800,fontSize:15,textShadow:"0 1px 4px rgba(0,0,0,0.8)"}}>{p.name}</div>
                    <div style={{color:"rgba(255,255,255,0.65)",fontSize:11,marginTop:1}}>{p.address} · {p.city}, {p.state}</div>
                  </div>
                </div>
                <div style={{padding:"14px 16px"}}>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,marginBottom:12}}>
                    {[["Tenants",`${pt.length}/${p.totalUnits}`],["Occupancy",`${occ}%`],["Collected",fmt$(col)]].map(([l,v])=>(
                      <div key={l} style={{background:C.panel,borderRadius:6,padding:"8px 10px"}}>
                        <div style={{color:C.muted,fontSize:9,fontWeight:700,letterSpacing:"0.06em",textTransform:"uppercase"}}>{l}</div>
                        <div style={{color:C.text,fontWeight:700,fontSize:13,marginTop:3}}>{v}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <span style={{color:C.muted,fontSize:11}}>{p.type}</span>
                    <span style={{display:"flex",alignItems:"center",gap:5,color:C.accent,fontSize:11,fontWeight:600}}>Enter <ChevronRight size={12}/></span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ================================================================
   PROPERTY DASHBOARD
================================================================ */
function Dashboard({property,tenants,maintenance,pm}){
  const [editName,setEditName]=useState(false);
  const [pName,setPName]=useState(property.name);
  const collected=tenants.filter(t=>t.paid).reduce((s,t)=>s+t.rent,0);
  const expected=tenants.reduce((s,t)=>s+t.rent,0);
  const overdue=tenants.filter(t=>!t.paid);
  const active=maintenance.filter(m=>m.status!=="resolved");
  const urgent=maintenance.filter(m=>m.priority==="urgent"&&m.status!=="resolved");
  return(
    <div>
      <div style={{position:"relative",height:150,overflow:"hidden",background:C.panel}}>
        {property.photo&&<img src={property.photo} alt={property.name} style={{width:"100%",height:"100%",objectFit:"cover",objectPosition:"center 60%"}} onError={e=>e.target.style.display="none"}/>}
        <div style={{position:"absolute",inset:0,background:"linear-gradient(to bottom,rgba(6,6,6,0.2),rgba(6,6,6,0.88))"}}/>
        <div style={{position:"absolute",bottom:0,left:0,right:0,padding:"14px 28px 16px",display:"flex",justifyContent:"space-between",alignItems:"flex-end"}}>
          <div>
            {editName?(
              <div style={{display:"flex",alignItems:"center",gap:8}}><input value={pName} onChange={e=>setPName(e.target.value)} onBlur={()=>setEditName(false)} onKeyDown={e=>{if(e.key==="Enter")setEditName(false);}} autoFocus style={{background:"none",border:"none",borderBottom:`2px solid ${C.accent}`,color:"#fff",fontSize:22,fontWeight:800,fontFamily:"inherit",padding:"0 0 2px"}}/><button onClick={()=>setEditName(false)} style={{background:C.accentBg,border:`1px solid ${C.accent}50`,borderRadius:5,padding:"4px 6px",color:C.accent}}><Check size={13}/></button></div>
            ):(
              <div style={{display:"flex",alignItems:"center",gap:9}}>
                <h1 style={{color:"#fff",fontSize:22,fontWeight:800,textShadow:"0 1px 6px rgba(0,0,0,0.7)"}}>{pName}</h1>
                <button onClick={()=>setEditName(true)} style={{background:"rgba(0,0,0,0.35)",border:"1px solid rgba(255,255,255,0.2)",borderRadius:4,padding:"3px 5px",color:"rgba(255,255,255,0.6)"}} onMouseEnter={e=>e.currentTarget.style.color=C.accent} onMouseLeave={e=>e.currentTarget.style.color="rgba(255,255,255,0.6)"}><Pencil size={12}/></button>
              </div>
            )}
            <div style={{color:"rgba(255,255,255,0.6)",fontSize:12,marginTop:2}}>{property.address} · {property.city}, {property.state} {property.zip}</div>
          </div>
          <img src={DOG_GIF} alt="mascot" style={{width:52,height:52,imageRendering:"pixelated",opacity:.9}} onError={e=>e.target.style.display="none"}/>
        </div>
      </div>
      <div style={{padding:"20px 28px"}}>
        <StatusBanner/>
        {(overdue.length>0||urgent.length>0)&&<div style={{display:"flex",flexDirection:"column",gap:7,marginBottom:22}}>
          {urgent.length>0&&<Alrt type="urgent" title={`${urgent.length} urgent maintenance — ${urgent.map(m=>`Unit ${m.unit}`).join(", ")}`} sub={urgent.map(m=>m.title).join(" · ")}/>}
          {overdue.length>0&&<Alrt type="warning" title={`${overdue.length} rent payments overdue — ${fmt$(overdue.reduce((s,t)=>s+t.rent,0))} outstanding`} sub={overdue.map(t=>`${t.name} (${t.unit})`).join(" · ")}/>}
          {tenants.filter(t=>t.status==="notice").map(t=><Alrt key={t.id} type="info" title={`${t.name} (${t.unit}) gave notice`} sub={`Lease ends ${t.leaseEnd}. Begin turnover planning.`}/>)}
        </div>}
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:22}}>
          <Stat label="May Collected" value={fmt$(collected)} sub={`of ${fmt$(expected)} expected`} gold/>
          <Stat label="Occupancy" value={`${tenants.length}/${property.totalUnits}`} sub={`${property.totalUnits>0?Math.round(tenants.length/property.totalUnits*100):0}% occupied`}/>
          <Stat label="Open Requests" value={active.length} sub={`${urgent.length} urgent`}/>
          <Stat label="Monthly Max" value={fmt$(expected)} sub="at full collection"/>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:18}}>
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:18}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:13}}>
              <div style={{color:C.text,fontWeight:700,fontSize:13}}>Overdue Payments</div>
              {overdue.length>0?<Bdg type="overdue">{overdue.length} overdue</Bdg>:<Bdg type="paid">All clear</Bdg>}
            </div>
            {overdue.length===0?<div style={{textAlign:"center",padding:"20px 0",color:C.muted,fontSize:13}}>All rents collected 🎉</div>:overdue.map(t=>(
              <div key={t.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"7px 10px",background:C.panel,borderRadius:7,marginBottom:6}}>
                <div style={{display:"flex",gap:9,alignItems:"center"}}>
                  <div style={{width:28,height:28,borderRadius:4,background:C.dangerBg,border:`1px solid ${C.danger}30`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,color:C.danger,fontWeight:900,flexShrink:0}}>{t.ini||ini(t.name)}</div>
                  <div><div style={{color:C.text,fontSize:12,fontWeight:600}}>{t.name}</div><div style={{color:C.muted,fontSize:11}}>Unit {t.unit}</div></div>
                </div>
                <span style={{color:C.danger,fontWeight:800,fontSize:14}}>{fmt$(t.rent)}</span>
              </div>
            ))}
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:14}}>
            <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:18}}>
              <div style={{color:C.text,fontWeight:700,fontSize:13,marginBottom:12}}>Active Maintenance</div>
              {active.length===0?<div style={{textAlign:"center",padding:"14px 0",color:C.muted,fontSize:13}}>No open requests ✓</div>:active.slice(0,4).map((m,i)=>(
                <div key={m.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderBottom:i<Math.min(active.length,4)-1?`1px solid ${C.border}`:"none"}}>
                  <div><div style={{display:"flex",gap:6,alignItems:"center",marginBottom:3}}><Bdg type={m.priority}>{m.priority}</Bdg><span style={{color:C.text,fontSize:12,fontWeight:500}}>{m.title}</span></div><div style={{color:C.dim,fontSize:11}}>Unit {m.unit} · {m.cat}</div></div>
                  <Bdg type={m.status}>{m.status==="in-progress"?"Active":m.status}</Bdg>
                </div>
              ))}
            </div>
            {pm.name&&<div style={{background:C.card,border:`1px solid ${C.accent}25`,borderRadius:12,padding:18}}>
              <div style={{color:C.accent,fontSize:9,fontWeight:800,letterSpacing:"0.1em",textTransform:"uppercase",marginBottom:10}}>Property Manager</div>
              <div style={{display:"flex",gap:12,alignItems:"center"}}>
                <div style={{width:40,height:40,borderRadius:6,background:C.accentBg,border:`2px solid ${C.accent}50`,display:"flex",alignItems:"center",justifyContent:"center",color:C.accent,fontWeight:900,fontSize:13,flexShrink:0}}>{ini(pm.name)}</div>
                <div><div style={{color:C.text,fontWeight:700,fontSize:14}}>{pm.name}</div><div style={{color:C.muted,fontSize:12}}>{pm.title}</div>{pm.phone&&<div style={{color:C.dim,fontSize:11,marginTop:2}}>{pm.phone}</div>}</div>
              </div>
            </div>}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================================================================
   TENANTS VIEW
================================================================ */
function TenantsView({property,tenants,saveTenant,deleteTenant,togglePaid,saving}){
  const [search,setSearch]=useState("");
  const [floorF,setFloorF]=useState(0);
  const [statusF,setStatusF]=useState("all");
  const [sel,setSel]=useState(null);
  const [showForm,setShowForm]=useState(false);
  const [editT,setEditT]=useState(null);
  const [confirmDel,setConfirmDel]=useState(null);
  const visible=tenants.filter(t=>{
    const q=t.name.toLowerCase().includes(search.toLowerCase())||t.unit.includes(search);
    const f=floorF===0||t.floor===floorF;
    const s=statusF==="all"||t.status===statusF||(statusF==="paid"&&t.paid)||(statusF==="overdue"&&!t.paid);
    return q&&f&&s;
  });
  if(sel){
    const t=tenants.find(x=>x.id===sel);
    if(!t){setSel(null);return null;}
    return(
      <div style={{padding:"24px 28px"}}>
        {editT&&<TenantForm pid={property.id} tenant={editT} onSave={async(updated)=>{await saveTenant(updated);setEditT(null);}} onClose={()=>setEditT(null)} saving={saving}/>}
        {confirmDel&&<Modal title="Remove Tenant" onClose={()=>setConfirmDel(null)}><p style={{color:C.sub,fontSize:14,marginBottom:20}}>Remove <strong style={{color:C.text}}>{t.name}</strong>? This cannot be undone.</p><div style={{display:"flex",gap:10}}><ABtn onClick={async()=>{await deleteTenant(t.id);setConfirmDel(null);setSel(null);}} variant="danger" disabled={saving}>{saving?<Spinner/>:<Trash2 size={13}/>} Remove</ABtn><ABtn onClick={()=>setConfirmDel(null)} variant="ghost">Cancel</ABtn></div></Modal>}
        <button onClick={()=>setSel(null)} style={{display:"flex",alignItems:"center",gap:6,color:C.muted,background:"none",border:"none",fontSize:12,marginBottom:22}}><ArrowLeft size={13}/> Back</button>
        <div style={{display:"grid",gridTemplateColumns:"290px 1fr",gap:18}}>
          <div style={{display:"flex",flexDirection:"column",gap:14}}>
            <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:20}}>
              <div style={{display:"flex",gap:13,alignItems:"center",marginBottom:18}}>
                <div style={{width:50,height:50,borderRadius:6,background:C.accentBg,border:`2px solid ${C.accent}50`,display:"flex",alignItems:"center",justifyContent:"center",color:C.accent,fontWeight:900,fontSize:15,flexShrink:0}}>{t.ini||ini(t.name)}</div>
                <div><div style={{color:C.text,fontSize:16,fontWeight:800}}>{t.name}</div><div style={{color:C.muted,fontSize:11,marginTop:2}}>Unit {t.unit} · {t.type} · {t.sqft} sq ft</div><div style={{marginTop:6}}><Bdg type={t.status}>{t.status}</Bdg></div></div>
              </div>
              {[["Email",<Mail size={12}/>,t.email],["Phone",<Phone size={12}/>,t.phone],["Move In",<Calendar size={12}/>,t.moveIn],["Lease Start",<Calendar size={12}/>,t.leaseStart],["Lease End",<Calendar size={12}/>,t.leaseEnd]].filter(r=>r[2]).map(([l,ic,v])=>(
                <div key={l} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"7px 0",borderTop:`1px solid ${C.border}`}}><div style={{display:"flex",gap:7,alignItems:"center",color:C.muted,fontSize:12}}>{ic}{l}</div><div style={{color:C.text,fontSize:12}}>{v}</div></div>
              ))}
            </div>
            <div style={{background:C.card,border:`1px solid ${C.border}`,borderTop:`2px solid ${C.accent}`,borderRadius:12,padding:18}}>
              <div style={{color:C.text,fontWeight:700,fontSize:13,marginBottom:12}}>Rent</div>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:10}}><span style={{color:C.muted,fontSize:12}}>Monthly</span><span style={{color:C.accent,fontSize:20,fontWeight:800}}>{fmt$(t.rent)}</span></div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}><span style={{color:C.muted,fontSize:12}}>May Status</span><Bdg type={t.paid?"paid":"overdue"}>{t.paid?"Paid":"Overdue"}</Bdg></div>
              <button onClick={()=>togglePaid(t.id)} style={{width:"100%",padding:"8px",background:t.paid?C.dangerBg:C.successBg,border:`1px solid ${t.paid?C.danger+"40":C.success+"40"}`,color:t.paid?C.danger:C.success,borderRadius:7,fontSize:12,fontWeight:700}}>{t.paid?"Mark as Unpaid":"Mark as Paid"}</button>
            </div>
            {t.notes&&<div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:10,padding:14}}><div style={{color:C.muted,fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:6}}>Notes</div><div style={{color:C.sub,fontSize:12}}>{t.notes}</div></div>}
            <div style={{display:"flex",gap:8}}><ABtn onClick={()=>setEditT(t)} variant="ghost" small><Edit2 size={12}/> Edit</ABtn><ABtn onClick={()=>setConfirmDel(t.id)} variant="danger" small><Trash2 size={12}/> Remove</ABtn></div>
          </div>
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:20}}>
            <div style={{color:C.text,fontWeight:700,fontSize:14,marginBottom:4}}>Unit {t.unit} — {property.name}</div>
            <div style={{color:C.muted,fontSize:12,marginBottom:16}}>{property.address}, {property.city}</div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10}}>
              {[["Type",t.type||"—"],["Size",t.sqft?`${t.sqft} sq ft`:"—"],["Floor",t.floor||"—"],["Lease Start",t.leaseStart||"—"],["Lease End",t.leaseEnd||"—"],["Move-In",t.moveIn||"—"]].map(([l,v])=>(
                <div key={l} style={{background:C.panel,borderRadius:7,padding:"10px 12px"}}><div style={{color:C.muted,fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.07em",marginBottom:4}}>{l}</div><div style={{color:C.text,fontWeight:600,fontSize:13}}>{v}</div></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }
  return(
    <div style={{padding:"24px 28px"}}>
      {(showForm||editT)&&<TenantForm pid={property.id} tenant={editT} onSave={async t=>{await saveTenant(t);setShowForm(false);setEditT(null);}} onClose={()=>{setShowForm(false);setEditT(null);}} saving={saving}/>}
      {confirmDel&&<Modal title="Remove Tenant" onClose={()=>setConfirmDel(null)}><p style={{color:C.sub,fontSize:14,marginBottom:20}}>Remove this tenant? Cannot be undone.</p><div style={{display:"flex",gap:10}}><ABtn onClick={async()=>{await deleteTenant(confirmDel);setConfirmDel(null);}} variant="danger" disabled={saving}>{saving?<Spinner/>:<Trash2 size={13}/>} Remove</ABtn><ABtn onClick={()=>setConfirmDel(null)} variant="ghost">Cancel</ABtn></div></Modal>}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
        <div><div style={{color:C.accent,fontSize:10,fontWeight:800,letterSpacing:"0.14em",textTransform:"uppercase",marginBottom:3}}>Tenant Management</div><h2 style={{color:C.text,fontSize:20,fontWeight:800}}>{tenants.length} Residents</h2></div>
        <ABtn onClick={()=>setShowForm(true)} variant="primary"><Plus size={13}/> Add Tenant</ABtn>
      </div>
      <div style={{display:"flex",gap:9,marginBottom:14,flexWrap:"wrap"}}>
        <div style={{flex:1,minWidth:180,display:"flex",alignItems:"center",gap:9,background:C.card,border:`1px solid ${C.border}`,borderRadius:7,padding:"7px 12px"}}><Search size={13} color={C.muted}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name or unit..." style={{background:"none",border:"none",color:C.text,fontSize:13,width:"100%"}}/></div>
        <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
          {[["All",0],["F1",1],["F2",2],["F3",3]].map(([l,f])=><button key={f} onClick={()=>setFloorF(f)} style={{padding:"7px 11px",borderRadius:6,border:`1px solid ${floorF===f?C.accent:C.border}`,background:floorF===f?C.accentBg:C.card,color:floorF===f?C.accent:C.muted,fontSize:11,fontWeight:600}}>{l}</button>)}
          {["all","current","late","notice","paid","overdue"].map(s=><button key={s} onClick={()=>setStatusF(s)} style={{padding:"7px 11px",borderRadius:6,border:`1px solid ${statusF===s?C.accent:C.border}`,background:statusF===s?C.accentBg:C.card,color:statusF===s?C.accent:C.muted,fontSize:11,fontWeight:600,textTransform:"capitalize"}}>{s}</button>)}
        </div>
      </div>
      {tenants.length===0?(
        <div style={{textAlign:"center",padding:"60px 0"}}><Users size={40} color={C.dim} style={{marginBottom:14}}/><div style={{color:C.text,fontWeight:700,fontSize:15,marginBottom:6}}>No tenants yet</div><div style={{color:C.muted,fontSize:13,marginBottom:18}}>Add your first resident to get started.</div><ABtn onClick={()=>setShowForm(true)} variant="primary"><Plus size={13}/> Add First Tenant</ABtn></div>
      ):(
        <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:9}}>
          {visible.map(t=>(
            <div key={t.id} onClick={()=>setSel(t.id)} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:10,padding:14,cursor:"pointer"}}
              onMouseEnter={e=>e.currentTarget.style.borderColor=C.accentDim}
              onMouseLeave={e=>e.currentTarget.style.borderColor=C.border}
            >
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div style={{display:"flex",gap:10,alignItems:"center"}}>
                  <div style={{width:34,height:34,borderRadius:4,background:C.panel,border:`1px solid ${C.border}`,display:"flex",alignItems:"center",justifyContent:"center",color:C.accent,fontWeight:900,fontSize:11,flexShrink:0}}>{t.ini||ini(t.name)}</div>
                  <div><div style={{color:C.text,fontWeight:700,fontSize:13}}>{t.name}</div><div style={{color:C.muted,fontSize:11,marginTop:1}}>Unit {t.unit} · {t.type} · {t.sqft} sq ft</div></div>
                </div>
                <div style={{display:"flex",gap:6,alignItems:"center"}}>
                  <Bdg type={t.status}>{t.status}</Bdg>
                  <button onClick={e=>{e.stopPropagation();setEditT(t);}} style={{background:"none",border:"none",color:C.dim,padding:2}} onMouseEnter={e=>e.currentTarget.style.color=C.accent} onMouseLeave={e=>e.currentTarget.style.color=C.dim}><Edit2 size={12}/></button>
                  <button onClick={e=>{e.stopPropagation();setConfirmDel(t.id);}} style={{background:"none",border:"none",color:C.dim,padding:2}} onMouseEnter={e=>e.currentTarget.style.color=C.danger} onMouseLeave={e=>e.currentTarget.style.color=C.dim}><Trash2 size={12}/></button>
                </div>
              </div>
              <div style={{display:"flex",justifyContent:"space-between",marginTop:11,paddingTop:11,borderTop:`1px solid ${C.border}`}}>
                <div><div style={{color:C.muted,fontSize:10}}>Rent</div><div style={{color:C.accent,fontWeight:800,fontSize:14,marginTop:2}}>{fmt$(t.rent)}</div></div>
                <div style={{textAlign:"center"}}><div style={{color:C.muted,fontSize:10}}>Lease End</div><div style={{color:C.text,fontSize:11,marginTop:2}}>{t.leaseEnd||"—"}</div></div>
                <div style={{textAlign:"right"}}><div style={{color:C.muted,fontSize:10}}>May</div><div style={{marginTop:3}}><Bdg type={t.paid?"paid":"overdue"}>{t.paid?"Paid":"Due"}</Bdg></div></div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ================================================================
   MAINTENANCE VIEW
================================================================ */
function MaintenanceView({property,tenants,maintenance,saveRequest,resolveRequest,deleteRequest,setView,saving}){
  const [tab,setTab]=useState("active");
  const [filter,setFilter]=useState("all");
  const [showForm,setShowForm]=useState(false);
  const active=maintenance.filter(m=>m.status!=="resolved");
  const resolved=maintenance.filter(m=>m.status==="resolved");
  const pool=tab==="active"?active:resolved;
  const cats=["all","urgent","high","medium","low","HVAC","Plumbing","Electrical","Flooring","Appliance","General"];
  const showing=filter==="all"?pool:pool.filter(m=>m.priority===filter||m.cat===filter);
  return(
    <div style={{padding:"24px 28px"}}>
      {showForm&&<RequestForm pid={property.id} tenants={tenants} onSave={async r=>{await saveRequest(r);setShowForm(false);}} onClose={()=>setShowForm(false)} saving={saving}/>}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
        <div><div style={{color:C.accent,fontSize:10,fontWeight:800,letterSpacing:"0.14em",textTransform:"uppercase",marginBottom:3}}>Maintenance Tracker</div><h2 style={{color:C.text,fontSize:20,fontWeight:800}}>Service Requests</h2></div>
        <ABtn onClick={()=>setShowForm(true)} variant="primary"><Plus size={13}/> New Request</ABtn>
      </div>
      <div style={{display:"flex",gap:0,borderBottom:`1px solid ${C.border}`,marginBottom:16}}>
        {[["active",`Active (${active.length})`],["resolved",`Resolved (${resolved.length})`]].map(([k,l])=><button key={k} onClick={()=>setTab(k)} style={{padding:"8px 18px",background:"none",border:"none",borderBottom:`2px solid ${tab===k?C.accent:"transparent"}`,color:tab===k?C.accent:C.muted,fontSize:13,fontWeight:tab===k?700:400,marginBottom:-1}}>{l}</button>)}
      </div>
      <div style={{display:"flex",gap:7,flexWrap:"wrap",marginBottom:16}}>
        {cats.map(c=><button key={c} onClick={()=>setFilter(c)} style={{padding:"5px 11px",borderRadius:5,border:`1px solid ${filter===c?C.accent:C.border}`,background:filter===c?C.accentBg:C.card,color:filter===c?C.accent:C.muted,fontSize:10,fontWeight:600,textTransform:"capitalize"}}>{c}</button>)}
      </div>
      {showing.length===0?<div style={{textAlign:"center",padding:"50px 0"}}><ClipboardList size={36} color={C.dim} style={{marginBottom:12}}/><div style={{color:C.muted,fontSize:13}}>No requests</div></div>:showing.map(m=>(
        <div key={m.id} style={{background:C.card,border:`1px solid ${m.priority==="urgent"?C.danger+"60":C.border}`,borderLeft:`3px solid ${m.priority==="urgent"?C.danger:m.priority==="high"?"#E07820":C.dim}`,borderRadius:10,padding:16,marginBottom:9}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
            <div style={{flex:1}}>
              <div style={{display:"flex",gap:7,alignItems:"center",marginBottom:8,flexWrap:"wrap"}}><Bdg type={m.priority}>{m.priority}</Bdg><Bdg type={m.status}>{m.status==="in-progress"?"In Progress":m.status}</Bdg><span style={{color:C.muted,fontSize:11}}>{m.cat}</span></div>
              <div style={{color:C.text,fontWeight:700,fontSize:13}}>{m.title}</div>
              <div style={{color:C.sub,fontSize:12,marginTop:4}}>{m.desc}</div>
              <div style={{color:C.dim,fontSize:11,marginTop:7}}>Unit {m.unit}{m.tenant?` · ${m.tenant}`:""} · {m.date}{m.vendor&&<span style={{color:C.info,marginLeft:8}}>→ {m.vendor}</span>}</div>
            </div>
            <div style={{display:"flex",gap:7,marginLeft:14,flexShrink:0}}>
              {m.status==="open"&&!m.vendor&&<ABtn onClick={()=>setView("vendors")} variant="ghost" small>Assign Vendor</ABtn>}
              {m.status!=="resolved"&&<ABtn onClick={()=>resolveRequest(m.id)} variant="ghost" small disabled={saving}><CheckCircle size={11}/> Resolve</ABtn>}
              <button onClick={()=>deleteRequest(m.id)} style={{background:"none",border:"none",color:C.dim,padding:3}} onMouseEnter={e=>e.currentTarget.style.color=C.danger} onMouseLeave={e=>e.currentTarget.style.color=C.dim}><Trash2 size={13}/></button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ================================================================
   FINANCIALS VIEW
================================================================ */
function FinancialsView({property,tenants}){
  const collected=tenants.filter(t=>t.paid).reduce((s,t)=>s+t.rent,0);
  const expected=tenants.reduce((s,t)=>s+t.rent,0);
  const isTerra=property.id==="seed-1";
  const monthly=isTerra?[{month:"Jan",income:45600,expenses:8200,net:37400},{month:"Feb",income:47350,expenses:5400,net:41950},{month:"Mar",income:47350,expenses:11200,net:36150},{month:"Apr",income:46200,expenses:6800,net:39400},{month:"May",income:collected,expenses:4100,net:collected-4100}]:[{month:"Jan",income:0,expenses:0,net:0},{month:"Feb",income:0,expenses:0,net:0},{month:"Mar",income:0,expenses:0,net:0},{month:"Apr",income:0,expenses:0,net:0},{month:"May",income:collected,expenses:0,net:collected}];
  return(
    <div style={{padding:"24px 28px"}}>
      <div style={{marginBottom:20}}><div style={{color:C.accent,fontSize:10,fontWeight:800,letterSpacing:"0.14em",textTransform:"uppercase",marginBottom:3}}>Financial Records</div><h2 style={{color:C.text,fontSize:20,fontWeight:800}}>Revenue & Expenses</h2></div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:20}}>
        <Stat label="May Collected" value={fmt$(collected)} sub={`of ${fmt$(expected)} expected`} gold/>
        <Stat label="Outstanding" value={fmt$(expected-collected)} sub={`${tenants.filter(t=>!t.paid).length} payments pending`}/>
        <Stat label="Monthly Max" value={fmt$(expected)} sub="at full collection"/>
        <Stat label="Units" value={`${tenants.length}/${property.totalUnits}`} sub={`${property.totalUnits>0?Math.round(tenants.length/property.totalUnits*100):0}% occupied`}/>
      </div>
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:20,marginBottom:16}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <div><div style={{color:C.text,fontWeight:700,fontSize:14}}>Monthly Revenue</div><div style={{color:C.muted,fontSize:12,marginTop:1}}>{property.name} · 2025</div></div>
          <div style={{display:"flex",gap:14}}>{[["Income",C.accent],["Expenses",C.danger],["Net",C.success]].map(([l,col])=><span key={l} style={{display:"flex",gap:5,alignItems:"center",fontSize:11,color:C.muted}}><span style={{width:9,height:9,borderRadius:2,background:col}}></span>{l}</span>)}</div>
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={monthly} margin={{top:0,right:0,bottom:0,left:-8}} barGap={4} barSize={18}>
            <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false}/>
            <XAxis dataKey="month" tick={{fill:C.muted,fontSize:11}} axisLine={false} tickLine={false}/>
            <YAxis tick={{fill:C.muted,fontSize:11}} axisLine={false} tickLine={false} tickFormatter={v=>`$${(v/1000).toFixed(0)}k`}/>
            <Tooltip contentStyle={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:8,color:C.text,fontSize:12}} formatter={v=>[fmt$(v),""]}/>
            <Bar dataKey="income" fill={C.accent} opacity={.9} radius={[3,3,0,0]} name="Income"/>
            <Bar dataKey="expenses" fill={C.danger} opacity={.75} radius={[3,3,0,0]} name="Expenses"/>
            <Bar dataKey="net" fill={C.success} opacity={.75} radius={[3,3,0,0]} name="Net"/>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:20}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}><div style={{color:C.text,fontWeight:700,fontSize:14}}>Payment Records — All Units</div><ABtn variant="ghost" small><Download size={11}/> CSV</ABtn></div>
        {tenants.length===0?<div style={{textAlign:"center",padding:"30px 0",color:C.muted,fontSize:13}}>Add tenants to see payment records.</div>:(
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:7}}>
            {tenants.map(t=>(
              <div key={t.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",background:C.panel,borderRadius:6,padding:"8px 11px",border:`1px solid ${t.paid?C.border:C.danger+"30"}`}}>
                <div><div style={{color:C.text,fontSize:11,fontWeight:600}}>{t.name}</div><div style={{color:C.muted,fontSize:10}}>Unit {t.unit}</div></div>
                <div style={{textAlign:"right"}}><div style={{color:t.paid?C.accent:C.danger,fontWeight:800,fontSize:12}}>{fmt$(t.rent)}</div><Bdg type={t.paid?"paid":"overdue"}>{t.paid?"✓":"Due"}</Bdg></div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ================================================================
   VENDORS VIEW
================================================================ */
function VendorsView({vendors,saveVendor,deleteVendor,saving}){
  const [filter,setFilter]=useState("All");
  const [showForm,setShowForm]=useState(false);
  const [editV,setEditV]=useState(null);
  const cats=["All","Plumbing","Electrical","HVAC","Flooring","General","Painting","Roofing","Landscaping","Pest Control"];
  const showing=filter==="All"?vendors:vendors.filter(v=>v.cat===filter);
  return(
    <div style={{padding:"24px 28px"}}>
      {(showForm||editV)&&<VendorForm vendor={editV} onSave={async v=>{await saveVendor(v);setShowForm(false);setEditV(null);}} onClose={()=>{setShowForm(false);setEditV(null);}} saving={saving}/>}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
        <div><div style={{color:C.accent,fontSize:10,fontWeight:800,letterSpacing:"0.14em",textTransform:"uppercase",marginBottom:3}}>Service Providers</div><h2 style={{color:C.text,fontSize:20,fontWeight:800}}>Vendor Directory</h2></div>
        <ABtn onClick={()=>setShowForm(true)} variant="primary"><Plus size={13}/> Add Vendor</ABtn>
      </div>
      <div style={{display:"flex",gap:7,flexWrap:"wrap",marginBottom:20}}>
        {cats.map(c=><button key={c} onClick={()=>setFilter(c)} style={{padding:"7px 14px",borderRadius:6,border:`1px solid ${filter===c?C.accent:C.border}`,background:filter===c?C.accentBg:C.card,color:filter===c?C.accent:C.muted,fontSize:12,fontWeight:600}}>{c}</button>)}
      </div>
      {vendors.length===0?<div style={{textAlign:"center",padding:"50px 0"}}><Phone size={36} color={C.dim} style={{marginBottom:12}}/><div style={{color:C.text,fontWeight:700,fontSize:15,marginBottom:6}}>No vendors yet</div><div style={{color:C.muted,fontSize:13,marginBottom:18}}>Build your contractor directory.</div><ABtn onClick={()=>setShowForm(true)} variant="primary"><Plus size={13}/> Add First Vendor</ABtn></div>:(
        <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:12}}>
          {showing.map(v=>(
            <div key={v.id} style={{background:C.card,border:`1px solid ${C.border}`,borderTop:`2px solid ${C.border}`,borderRadius:10,padding:18}}
              onMouseEnter={e=>e.currentTarget.style.borderTopColor=C.accent}
              onMouseLeave={e=>e.currentTarget.style.borderTopColor=C.border}
            >
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}>
                <div><div style={{color:C.text,fontWeight:800,fontSize:14}}>{v.name}</div><div style={{color:C.muted,fontSize:11,marginTop:1}}>{v.cat} · {v.contact}</div></div>
                <div style={{display:"flex",gap:2}}>{Array.from({length:5}).map((_,i)=><Star key={i} size={11} fill={i<v.rating?C.accent:"none"} color={i<v.rating?C.accent:C.dim}/>)}</div>
              </div>
              <div style={{padding:"10px 0",borderTop:`1px solid ${C.border}`,borderBottom:`1px solid ${C.border}`,marginBottom:11}}><div style={{display:"flex",justifyContent:"space-between"}}><span style={{display:"flex",gap:6,alignItems:"center",color:C.sub,fontSize:12}}><Phone size={11}/>{v.phone}</span><span style={{display:"flex",gap:6,alignItems:"center",color:C.sub,fontSize:12}}><Mail size={11}/>{v.email}</span></div></div>
              <div style={{color:C.muted,fontSize:12,fontStyle:"italic",marginBottom:12}}>"{v.notes}"</div>
              <div style={{display:"flex",gap:7}}>
                <button style={{flex:1,padding:"7px 0",background:C.infoBg,border:`1px solid ${C.info}40`,color:C.info,borderRadius:5,fontSize:11,fontWeight:700}}>Call</button>
                <button style={{flex:1,padding:"7px 0",background:C.accentBg,border:`1px solid ${C.accent}40`,color:C.accent,borderRadius:5,fontSize:11,fontWeight:700}}>Email</button>
                <button onClick={()=>setEditV(v)} style={{padding:"7px 12px",background:C.card,border:`1px solid ${C.border}`,color:C.muted,borderRadius:5,fontSize:11}}><Edit2 size={11}/></button>
                <button onClick={()=>deleteVendor(v.id)} style={{padding:"7px 12px",background:C.dangerBg,border:`1px solid ${C.danger}40`,color:C.danger,borderRadius:5,fontSize:11}}><Trash2 size={11}/></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ================================================================
   TENANT PORTAL PREVIEW
================================================================ */
function PortalView({property,tenants}){
  const [tab,setTab]=useState("request");
  const [done,setDone]=useState(false);
  const [form,setForm]=useState({cat:"Plumbing",title:"",desc:"",priority:"medium"});
  const ex=tenants[0];
  return(
    <div style={{padding:"24px 28px"}}>
      <div style={{marginBottom:18}}><div style={{color:C.accent,fontSize:10,fontWeight:800,letterSpacing:"0.14em",textTransform:"uppercase",marginBottom:3}}>Resident Facing</div><h2 style={{color:C.text,fontSize:20,fontWeight:800}}>Tenant Portal Preview</h2><p style={{color:C.muted,fontSize:12,marginTop:4}}>What residents see when they log in.</p></div>
      <div style={{border:`1px solid ${C.accent}40`,borderRadius:14,overflow:"hidden",background:C.panel}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"13px 22px",borderBottom:`1px solid ${C.border}`,background:"#080808"}}>
          <img src={LOGO} alt="Doginal Dogs" style={{height:22,objectFit:"contain"}} onError={e=>e.target.style.display="none"}/>
          <div style={{color:C.accent,fontSize:9,fontWeight:800,letterSpacing:"0.16em",textTransform:"uppercase"}}>Resident Portal — {property.name}</div>
          <div style={{display:"flex",gap:9,alignItems:"center"}}><div style={{width:26,height:26,borderRadius:4,background:C.accentBg,border:`1px solid ${C.accent}40`,display:"flex",alignItems:"center",justifyContent:"center",color:C.accent,fontSize:9,fontWeight:900}}>{ex?ini(ex.name):"TN"}</div><div><div style={{color:C.text,fontSize:12,fontWeight:600}}>{ex?ex.name:"Resident Name"}</div><div style={{color:C.muted,fontSize:10}}>Unit {ex?ex.unit:"—"} · {property.name}</div></div></div>
        </div>
        <div style={{display:"flex",gap:0,borderBottom:`1px solid ${C.border}`,padding:"0 22px",background:"#080808"}}>
          {[["request","Submit Request"],["account","My Lease"],["payments","Payments"]].map(([k,l])=><button key={k} onClick={()=>{setTab(k);setDone(false);}} style={{padding:"9px 16px",background:"none",border:"none",borderBottom:`2px solid ${tab===k?C.accent:"transparent"}`,color:tab===k?C.accent:C.muted,fontSize:12,fontWeight:tab===k?700:400,marginBottom:-1}}>{l}</button>)}
        </div>
        <div style={{padding:22,minHeight:280}}>
          {tab==="request"&&!done&&<div>
            <div style={{color:C.text,fontWeight:700,fontSize:14,marginBottom:16}}>Submit a Maintenance Request</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}><div><div style={{color:C.muted,fontSize:10,fontWeight:700,marginBottom:5}}>UNIT</div><input value={ex?`${ex.unit} · ${ex.type}`:"Your Unit"} readOnly style={INP}/></div><div><div style={{color:C.muted,fontSize:10,fontWeight:700,marginBottom:5}}>CATEGORY</div><select value={form.cat} onChange={e=>setForm({...form,cat:e.target.value})} style={INP}>{["Plumbing","Electrical","HVAC","Appliance","Flooring","General"].map(c=><option key={c}>{c}</option>)}</select></div></div>
            <div style={{marginBottom:12}}><div style={{color:C.muted,fontSize:10,fontWeight:700,marginBottom:5}}>TITLE</div><input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. Kitchen faucet dripping" style={INP}/></div>
            <div style={{marginBottom:12}}><div style={{color:C.muted,fontSize:10,fontWeight:700,marginBottom:5}}>DESCRIPTION</div><textarea value={form.desc} onChange={e=>setForm({...form,desc:e.target.value})} placeholder="Describe the issue..." rows={3} style={{...INP,resize:"vertical"}}/></div>
            <div style={{marginBottom:18}}><div style={{color:C.muted,fontSize:10,fontWeight:700,marginBottom:7}}>PRIORITY</div><div style={{display:"flex",gap:7}}>{["low","medium","high","urgent"].map(p=><button key={p} onClick={()=>setForm({...form,priority:p})} style={{padding:"6px 14px",borderRadius:5,border:`1px solid ${form.priority===p?C.accent:C.border}`,background:form.priority===p?C.accentBg:C.card,color:form.priority===p?C.accent:C.muted,fontSize:11,fontWeight:600,textTransform:"capitalize"}}>{p}</button>)}</div></div>
            <button onClick={()=>{if(form.title&&form.desc)setDone(true);}} style={{width:"100%",padding:"10px",background:C.accent,color:"#060606",border:"none",borderRadius:7,fontSize:13,fontWeight:800}}>Submit Request →</button>
          </div>}
          {tab==="request"&&done&&<div style={{textAlign:"center",paddingTop:44}}><CheckCircle size={48} color={C.success} style={{marginBottom:14}}/><div style={{color:C.text,fontWeight:800,fontSize:16,marginBottom:6}}>Request Submitted</div><div style={{color:C.muted,fontSize:13}}>We'll follow up within 24 hours.</div><button onClick={()=>setDone(false)} style={{marginTop:18,padding:"7px 18px",background:C.accentBg,border:`1px solid ${C.accent}40`,color:C.accent,borderRadius:7,fontSize:12,fontWeight:700}}>Submit Another</button></div>}
          {tab==="account"&&<div><div style={{color:C.text,fontWeight:700,fontSize:14,marginBottom:14}}>Lease Information</div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9}}>{[["Property",property.name],["Address",property.address],["Unit",ex?`${ex.unit} · ${ex.type}`:"—"],["Size",ex?`${ex.sqft} sq ft`:"—"],["Monthly Rent",ex?fmt$(ex.rent):"—"],["Lease End",ex?ex.leaseEnd:"—"]].map(([l,v])=><div key={l} style={{background:C.card,borderRadius:7,padding:"11px 13px",border:`1px solid ${C.border}`}}><div style={{color:C.muted,fontSize:9,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.07em",marginBottom:4}}>{l}</div><div style={{color:C.text,fontWeight:600,fontSize:13}}>{v}</div></div>)}</div></div>}
          {tab==="payments"&&<div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}><div style={{color:C.text,fontWeight:700,fontSize:14}}>Payment History</div>{ex&&!ex.paid&&<div style={{background:C.dangerBg,border:`1px solid ${C.danger}40`,borderRadius:6,padding:"6px 12px",color:C.danger,fontSize:12,fontWeight:700}}>May Rent Due — {fmt$(ex?.rent||0)}</div>}</div>
            {[{m:"April 2025",d:"Apr 1"},{m:"March 2025",d:"Mar 1"},{m:"February 2025",d:"Feb 3"}].map((p,i)=><div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"11px 0",borderBottom:`1px solid ${C.border}`}}><div><div style={{color:C.text,fontSize:13,fontWeight:500}}>{p.m}</div><div style={{color:C.muted,fontSize:11,marginTop:1}}>Paid {p.d}</div></div><div style={{display:"flex",gap:9,alignItems:"center"}}><span style={{color:C.accent,fontWeight:800}}>{fmt$(ex?.rent||0)}</span><Bdg type="paid">Paid</Bdg></div></div>)}
            <button style={{width:"100%",padding:"11px",background:C.accent,color:"#060606",border:"none",borderRadius:7,fontSize:13,fontWeight:800,marginTop:18}}>Pay Now — {fmt$(ex?.rent||0)}</button>
          </div>}
        </div>
      </div>
    </div>
  );
}

/* ================================================================
   PAYMENTS VIEW — Stripe placeholder (activate when ready)
================================================================ */
function PaymentsView({property, tenants}){
  const STRIPE_LIVE = false; // flip to true when Stripe is connected
  const expected = tenants.reduce((s,t)=>s+t.rent,0);
  const collected = tenants.filter(t=>t.paid).reduce((s,t)=>s+t.rent,0);
  const pending = tenants.filter(t=>!t.paid);

  return(
    <div style={{padding:"24px 28px"}}>
      <div style={{marginBottom:20}}>
        <div style={{color:C.accent,fontSize:10,fontWeight:800,letterSpacing:"0.14em",textTransform:"uppercase",marginBottom:3}}>Rent Collection</div>
        <h2 style={{color:C.text,fontSize:20,fontWeight:800}}>Payments</h2>
      </div>

      {/* Stripe connection banner */}
      <div style={{background:"#0A0A1A",border:`2px dashed ${C.borderHi}`,borderRadius:14,padding:28,marginBottom:24,textAlign:"center"}}>
        <div style={{width:56,height:56,borderRadius:12,background:"#635BFF15",border:"2px solid #635BFF40",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 16px"}}>
          <CreditCard size={24} color="#635BFF"/>
        </div>
        <div style={{color:C.text,fontWeight:800,fontSize:16,marginBottom:6}}>Stripe Payments — Coming Soon</div>
        <div style={{color:C.muted,fontSize:13,maxWidth:420,margin:"0 auto 20px"}}>
          Once your official business email is set up, connect Stripe to collect rent directly through the app. Tenants pay online, funds go straight to your account.
        </div>

        {/* Key fields — placeholder, not active */}
        <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:10,padding:18,maxWidth:460,margin:"0 auto",textAlign:"left"}}>
          <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:14}}>
            <Lock size={12} color={C.warning}/>
            <span style={{color:C.warning,fontSize:11,fontWeight:700}}>NOT YET ACTIVE — fill in when ready</span>
          </div>
          <div style={{marginBottom:12}}>
            <div style={{color:C.muted,fontSize:10,fontWeight:700,letterSpacing:"0.06em",textTransform:"uppercase",marginBottom:5}}>Stripe Publishable Key</div>
            <input placeholder="pk_live_..." disabled style={{...INP,opacity:0.4,cursor:"not-allowed"}}/>
          </div>
          <div style={{marginBottom:16}}>
            <div style={{color:C.muted,fontSize:10,fontWeight:700,letterSpacing:"0.06em",textTransform:"uppercase",marginBottom:5}}>Stripe Secret Key</div>
            <input placeholder="sk_live_..." disabled style={{...INP,opacity:0.4,cursor:"not-allowed"}}/>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:8,padding:"10px 14px",background:"#0A0910",border:`1px solid #635BFF30`,borderRadius:8}}>
            <CreditCard size={13} color="#635BFF"/>
            <span style={{color:"#9B96FF",fontSize:12}}>Get your keys at </span>
            <span style={{color:"#635BFF",fontSize:12,fontWeight:700}}>dashboard.stripe.com → Developers → API Keys</span>
          </div>
        </div>
      </div>

      {/* Preview of what it will look like */}
      <div style={{marginBottom:12,display:"flex",alignItems:"center",gap:8}}>
        <div style={{flex:1,height:1,background:C.border}}/>
        <span style={{color:C.dim,fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",whiteSpace:"nowrap"}}>Preview — what this will look like when active</span>
        <div style={{flex:1,height:1,background:C.border}}/>
      </div>

      <div style={{opacity:0.4,pointerEvents:"none"}}>
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,marginBottom:18}}>
          <Stat label="May Collected"  value={fmt$(collected)} sub={`of ${fmt$(expected)} expected`} gold/>
          <Stat label="Outstanding"    value={fmt$(expected-collected)} sub={`${pending.length} payments pending`}/>
          <Stat label="Auto-reminders" value="On" sub="Sent on 1st, 5th, 10th"/>
        </div>

        <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:20}}>
          <div style={{color:C.text,fontWeight:700,fontSize:14,marginBottom:14}}>Pending Rent Collection</div>
          {pending.length===0
            ? <div style={{textAlign:"center",padding:"20px 0",color:C.muted,fontSize:13}}>All rents collected 🎉</div>
            : pending.map(t=>(
              <div key={t.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 0",borderBottom:`1px solid ${C.border}`}}>
                <div style={{display:"flex",gap:10,alignItems:"center"}}>
                  <div style={{width:32,height:32,borderRadius:4,background:C.dangerBg,border:`1px solid ${C.danger}30`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,color:C.danger,fontWeight:900}}>{t.ini||ini(t.name)}</div>
                  <div><div style={{color:C.text,fontSize:13,fontWeight:600}}>{t.name}</div><div style={{color:C.muted,fontSize:11}}>Unit {t.unit} · Due May 1</div></div>
                </div>
                <div style={{display:"flex",gap:10,alignItems:"center"}}>
                  <span style={{color:C.danger,fontWeight:800}}>{fmt$(t.rent)}</span>
                  <div style={{background:"#635BFF",color:"#fff",borderRadius:6,padding:"5px 12px",fontSize:11,fontWeight:700}}>Send Reminder</div>
                </div>
              </div>
            ))
          }
        </div>
      </div>
    </div>
  );
}

/* ================================================================
   SIDEBAR
================================================================ */
function Sidebar({view,setView,property,pm,onSetupPM,onBack}){
  const nav=[{id:"dashboard",label:"Dashboard",Icon:LayoutDashboard},{id:"tenants",label:"Tenants",Icon:Users},{id:"maintenance",label:"Maintenance",Icon:Wrench},{id:"financials",label:"Financials",Icon:DollarSign},{id:"payments",label:"Payments",Icon:CreditCard},{id:"vendors",label:"Vendors",Icon:Phone},{id:"portal",label:"Tenant Portal",Icon:Home}];
  return(
    <div style={{width:218,background:"#060606",borderRight:`1px solid ${C.border}`,display:"flex",flexDirection:"column",height:"100vh",flexShrink:0}}>
      <div style={{padding:"18px 18px 14px",borderBottom:`1px solid ${C.border}`}}>
        <img src={LOGO} alt="Doginal Dogs" style={{width:136,objectFit:"contain",display:"block"}} onError={e=>e.target.style.display="none"}/>
        <div style={{marginTop:8,display:"flex",alignItems:"center",gap:5}}>
          <div style={{display:"inline-flex",alignItems:"center",gap:5,background:C.accentBg,border:`1px solid ${C.accent}30`,borderRadius:3,padding:"2px 8px"}}><Building2 size={9} color={C.accentDim}/><span style={{color:C.accentDim,fontSize:8,fontWeight:800,letterSpacing:"0.16em",textTransform:"uppercase"}}>Real Estate</span></div>
          <div style={{width:6,height:6,borderRadius:"50%",background:LIVE?C.success:C.warning,flexShrink:0}} title={LIVE?"Connected to Supabase":"Demo mode — not connected"}/>
        </div>
      </div>
      {property&&<div style={{padding:"11px 16px",borderBottom:`1px solid ${C.border}`,background:"#080808"}}><div style={{color:C.muted,fontSize:9,fontWeight:700,letterSpacing:"0.1em",textTransform:"uppercase",marginBottom:5}}>Active Property</div><div style={{color:C.text,fontSize:12,fontWeight:700,lineHeight:1.4}}>{property.name}</div><div style={{color:C.muted,fontSize:10,marginTop:2}}>{property.city}, {property.state}</div><button onClick={onBack} style={{display:"flex",alignItems:"center",gap:5,color:C.accentDim,background:"none",border:"none",fontSize:10,fontWeight:600,marginTop:8,padding:0}}><ArrowLeft size={10}/> All Properties</button></div>}
      <nav style={{flex:1,padding:"12px 10px",overflowY:"auto"}}>
        {property?nav.map(({id,label,Icon})=>{const on=view===id;return<button key={id} onClick={()=>setView(id)} style={{display:"flex",alignItems:"center",gap:9,width:"100%",padding:"9px 12px 9px 9px",borderRadius:7,marginBottom:2,background:on?C.accentBg:"transparent",borderLeft:`3px solid ${on?C.accent:"transparent"}`,border:`1px solid ${on?C.accent+"20":"transparent"}`,borderLeftWidth:3,color:on?C.accent:C.muted,fontSize:13,fontWeight:on?700:400,textAlign:"left"}}><Icon size={14}/>{label}</button>}):<div style={{padding:"8px 12px",color:C.muted,fontSize:12}}>Select a property to manage</div>}
      </nav>
      <div style={{padding:"12px 10px",borderTop:`1px solid ${C.border}`}}>
        <button onClick={onSetupPM} style={{display:"flex",alignItems:"center",gap:9,width:"100%",padding:"9px 12px",borderRadius:8,background:"none",border:"1px solid transparent",textAlign:"left"}} onMouseEnter={e=>e.currentTarget.style.background=C.card} onMouseLeave={e=>e.currentTarget.style.background="none"}>
          <div style={{width:30,height:30,borderRadius:5,background:C.accentBg,border:`1px solid ${C.accent}50`,display:"flex",alignItems:"center",justifyContent:"center",color:C.accent,fontSize:10,fontWeight:900,flexShrink:0}}>{pm.name?ini(pm.name):<User size={13}/>}</div>
          <div style={{minWidth:0}}><div style={{color:pm.name?C.text:C.muted,fontSize:11,fontWeight:pm.name?700:400,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{pm.name||"Set up profile"}</div><div style={{color:C.dim,fontSize:9}}>{pm.title||"Click to set up"}</div></div>
          <Pencil size={10} color={C.dim} style={{flexShrink:0,marginLeft:"auto"}}/>
        </button>
      </div>
    </div>
  );
}

/* ================================================================
   APP — TOP LEVEL STATE + SUPABASE DATA LAYER
================================================================ */
export default function App(){
  const [pm,setPm]               = useState({name:"",title:"Property Manager",phone:"",email:""});
  const [showPMSetup,setShowPMSetup] = useState(true);
  const [properties,setProperties]   = useState([TERRA_PALM]);
  const [tenants,setTenants]         = useState(SEED_TENANTS);
  const [maintenance,setMaintenance] = useState(SEED_MAINT);
  const [vendors,setVendors]         = useState(SEED_VENDORS);
  const [activeId,setActiveId]       = useState(null);
  const [view,setView]               = useState("dashboard");
  const [showCreateProp,setShowCreateProp] = useState(false);
  const [loading,setLoading]         = useState(LIVE);
  const [saving,setSaving]           = useState(false);
  const [error,setError]             = useState(null);

  /* ── Load from Supabase on mount ── */
  useEffect(()=>{
    if(!LIVE) return;
    (async()=>{
      try{
        const [props,tens,maint,vends]=await Promise.all([
          SB.get("properties","?order=created_at.asc"),
          SB.get("tenants","?order=created_at.asc"),
          SB.get("maintenance_requests","?order=created_at.desc"),
          SB.get("vendors","?order=name.asc"),
        ]);
        setProperties((props||[]).map(fromDbProperty));
        setTenants((tens||[]).map(fromDbTenant));
        setMaintenance((maint||[]).map(fromDbMaint));
        setVendors((vends||[]).map(fromDbVendor));
      }catch(e){setError(e.message);}
      finally{setLoading(false);}
    })();
  },[]);

  const activeProperty = properties.find(p=>p.id===activeId)||null;
  const propTenants    = tenants.filter(t=>t.pid===activeId);
  const propMaint      = maintenance.filter(m=>m.pid===activeId);

  /* ── Property handlers ── */
  const addProperty=useCallback(async prop=>{
    setSaving(true);
    try{
      if(LIVE){
        const [saved]=await SB.post("properties",toDbProperty(prop));
        prop={...prop,id:saved.id};
      }
      setProperties(prev=>[...prev,prop]);
      setShowCreateProp(false);
      setActiveId(prop.id);
      setView("dashboard");
    }catch(e){setError(e.message);}
    finally{setSaving(false);}
  },[]);

  /* ── Tenant handlers ── */
  const saveTenant=useCallback(async t=>{
    setSaving(true);
    try{
      const isNew=!tenants.some(x=>x.id===t.id);
      if(LIVE){
        if(isNew){const [s]=await SB.post("tenants",toDbTenant(t));t={...t,id:s.id};}
        else await SB.patch("tenants",t.id,toDbTenant(t));
      }
      setTenants(prev=>isNew?[...prev,t]:prev.map(x=>x.id===t.id?t:x));
    }catch(e){setError(e.message);}
    finally{setSaving(false);}
  },[tenants]);

  const deleteTenant=useCallback(async id=>{
    setSaving(true);
    try{
      if(LIVE) await SB.del("tenants",id);
      setTenants(prev=>prev.filter(t=>t.id!==id));
    }catch(e){setError(e.message);}
    finally{setSaving(false);}
  },[]);

  const togglePaid=useCallback(async id=>{
    const t=tenants.find(x=>x.id===id);
    if(!t) return;
    const newPaid=!t.paid;
    setSaving(true);
    try{
      if(LIVE) await SB.patch("tenants",id,{paid:newPaid});
      setTenants(prev=>prev.map(x=>x.id===id?{...x,paid:newPaid}:x));
    }catch(e){setError(e.message);}
    finally{setSaving(false);}
  },[tenants]);

  /* ── Maintenance handlers ── */
  const saveRequest=useCallback(async r=>{
    setSaving(true);
    try{
      if(LIVE){const [s]=await SB.post("maintenance_requests",toDbMaint(r));r={...r,id:s.id};}
      setMaintenance(prev=>[r,...prev]);
    }catch(e){setError(e.message);}
    finally{setSaving(false);}
  },[]);

  const resolveRequest=useCallback(async id=>{
    setSaving(true);
    try{
      if(LIVE) await SB.patch("maintenance_requests",id,{status:"resolved"});
      setMaintenance(prev=>prev.map(m=>m.id===id?{...m,status:"resolved"}:m));
    }catch(e){setError(e.message);}
    finally{setSaving(false);}
  },[]);

  const deleteRequest=useCallback(async id=>{
    setSaving(true);
    try{
      if(LIVE) await SB.del("maintenance_requests",id);
      setMaintenance(prev=>prev.filter(m=>m.id!==id));
    }catch(e){setError(e.message);}
    finally{setSaving(false);}
  },[]);

  /* ── Vendor handlers ── */
  const saveVendor=useCallback(async v=>{
    setSaving(true);
    try{
      const isNew=!vendors.some(x=>x.id===v.id);
      if(LIVE){
        if(isNew){const [s]=await SB.post("vendors",toDbVendor(v));v={...v,id:s.id};}
        else await SB.patch("vendors",v.id,toDbVendor(v));
      }
      setVendors(prev=>isNew?[...prev,v]:prev.map(x=>x.id===v.id?v:x));
    }catch(e){setError(e.message);}
    finally{setSaving(false);}
  },[vendors]);

  const deleteVendor=useCallback(async id=>{
    setSaving(true);
    try{
      if(LIVE) await SB.del("vendors",id);
      setVendors(prev=>prev.filter(v=>v.id!==id));
    }catch(e){setError(e.message);}
    finally{setSaving(false);}
  },[]);

  /* ── Render ── */
  return(
    <>
      <style dangerouslySetInnerHTML={{__html:CSS}}/>
      {showPMSetup&&<PMSetup pm={pm} setPm={p=>{setPm(p);setShowPMSetup(false);}} onClose={()=>setShowPMSetup(false)}/>}
      {showCreateProp&&<CreateProperty onSave={addProperty} onClose={()=>setShowCreateProp(false)} saving={saving}/>}
      {error&&<div style={{position:"fixed",top:16,right:16,zIndex:400,background:C.dangerBg,border:`1px solid ${C.danger}50`,borderRadius:10,padding:"12px 18px",maxWidth:340,display:"flex",gap:10,alignItems:"flex-start"}}><AlertTriangle size={14} color={C.danger} style={{marginTop:2,flexShrink:0}}/><div><div style={{color:C.danger,fontWeight:600,fontSize:13}}>Supabase Error</div><div style={{color:C.sub,fontSize:12,marginTop:2}}>{error}</div></div><button onClick={()=>setError(null)} style={{background:"none",border:"none",color:C.muted,marginLeft:8}}><X size={14}/></button></div>}
      <div className="dotbg" style={{display:"flex",height:"100vh",fontFamily:"'Outfit',-apple-system,sans-serif",color:C.text,overflow:"hidden"}}>
        <Sidebar view={view} setView={setView} property={activeProperty} pm={pm} onSetupPM={()=>setShowPMSetup(true)} onBack={()=>setActiveId(null)}/>
        <main style={{flex:1,overflowY:"auto",height:"100vh"}}>
          {!activeProperty?(
            <Overview properties={properties} tenants={tenants} onEnter={id=>{setActiveId(id);setView("dashboard");}} onAdd={()=>setShowCreateProp(true)} pm={pm} onSetupPM={()=>setShowPMSetup(true)} loading={loading}/>
          ):(
            <>
              {view==="dashboard"   &&<Dashboard   property={activeProperty} tenants={propTenants} maintenance={propMaint} pm={pm}/>}
              {view==="tenants"     &&<TenantsView  property={activeProperty} tenants={propTenants} saveTenant={saveTenant} deleteTenant={deleteTenant} togglePaid={togglePaid} saving={saving}/>}
              {view==="maintenance" &&<MaintenanceView property={activeProperty} tenants={propTenants} maintenance={propMaint} saveRequest={saveRequest} resolveRequest={resolveRequest} deleteRequest={deleteRequest} setView={setView} saving={saving}/>}
              {view==="financials"  &&<FinancialsView  property={activeProperty} tenants={propTenants}/>}
              {view==="payments"    &&<PaymentsView    property={activeProperty} tenants={propTenants}/>}
              {view==="vendors"     &&<VendorsView  vendors={vendors} saveVendor={saveVendor} deleteVendor={deleteVendor} saving={saving}/>}
              {view==="portal"      &&<PortalView   property={activeProperty} tenants={propTenants}/>}
            </>
          )}
        </main>
      </div>
    </>
  );
}
