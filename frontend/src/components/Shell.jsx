import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { LayoutDashboard, ChartNoAxesCombined, FileText, PackagePlus, ArrowLeftRight, Package, Users, BookOpen, ContactRound, Boxes, Wallet, Receipt, Settings, LogOut, Menu, X, Moon, Sun, Target, Shield, RotateCcw, Scale, CalendarCheck, SlidersHorizontal, Bell, CheckCheck, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

// Navigation retains the original HTML workspace order and styling, with the V6.6 modules appended.
const nav=[
 ['Dashboard',LayoutDashboard],['Analytics',ChartNoAxesCombined],['Invoices',FileText],['Stock In',PackagePlus],['Payments',ArrowLeftRight],
 ['Products',Package],['Customers',Users],['Company Ledger',BookOpen],['Customer Ledger',ContactRound],['Stock Position',Boxes],
 ['Returns & Adjustments',RotateCcw],['Opening Balances',Scale],['Bank & Cash',Wallet],['Expenses',Receipt],['Reports',ChartNoAxesCombined],
 ['Month Closing',CalendarCheck],['Monthly Targets',Target],['Settings',Settings],['Users & Permissions',Shield]
];
const pageAlias={ 'Monthly Targets':'Targets', 'Users & Permissions':'Users & Access' };
const moduleKey=label=>label.toLowerCase().replace(/&/g,'and').replace(/\s+/g,'-');
export default function Shell({user,page,setPage,onLogout,children}) {
 const [mobile,setMobile]=useState(false);
 const [dark,setDark]=useState(()=>{try{return localStorage.getItem('dd-theme')!=='light'}catch{return true}});
 const [moduleFlags,setModuleFlags]=useState(user.role==='ADMIN'?null:{});
 const [branding,setBranding]=useState({companyName:'Distribution Hub',appName:'Distribution Hub',logoImage:''});
 const [notifications,setNotifications]=useState([]);
 const [unreadCount,setUnreadCount]=useState(0);
 const [notificationOpen,setNotificationOpen]=useState(false);
 const [notificationBusy,setNotificationBusy]=useState(false);
 const loadNotifications=()=>api('/data/notifications').then(r=>{setNotifications(r.items||[]);setUnreadCount(r.unreadCount||0)}).catch(()=>{});
 useEffect(()=>{loadNotifications();const timer=setInterval(loadNotifications,60000);return()=>clearInterval(timer)},[]);
 const markNotificationRead=async(id)=>{try{await api(`/data/notifications/${id}/read`,{method:'POST',body:{}});setNotifications(items=>items.map(n=>n.id===id?{...n,readAt:new Date().toISOString()}:n));setUnreadCount(n=>Math.max(0,n-1))}catch{}};
 const markAllRead=async()=>{setNotificationBusy(true);try{await api('/data/notifications/read-all',{method:'POST',body:{}});setNotifications(items=>items.map(n=>({...n,readAt:n.readAt||new Date().toISOString()})));setUnreadCount(0)}catch{}finally{setNotificationBusy(false)}};
 useEffect(()=>{
  let active=true;
  if(user.role==='ADMIN') api('/data/module-settings').then(r=>{if(active)setModuleFlags(r.modules||{})}).catch(()=>{if(active)setModuleFlags({})});
  else setModuleFlags({});
  api('/data/company-settings').then(r=>{if(active)setBranding(v=>({...v,...r.settings}))}).catch(()=>{});
  const onBranding=e=>setBranding(v=>({...v,...(e.detail||{})}));window.addEventListener('dd-branding-change',onBranding);
  return()=>{active=false;window.removeEventListener('dd-branding-change',onBranding)};
 },[user.role]);
 useEffect(()=>{const apply=e=>{const next=e.detail==='light'?false:true;setDark(next);try{localStorage.setItem('dd-theme',next?'dark':'light')}catch{}};window.addEventListener('dd-theme-change',apply);return()=>window.removeEventListener('dd-theme-change',apply)},[]);
 const visibleNav = nav.filter(([label]) => {
  if(moduleFlags?.[moduleKey(label)]===false) return false;
  if (user.role === 'STAFF') return ['Products','Customers','Stock Position'].includes(label);
  if (user.role === 'MANAGER') return label !== 'Users & Permissions';
  return true;
 });
 const navReady=user.role!=='ADMIN'||moduleFlags!==null;

 const initials=(user.name||user.email||'U').slice(0,1).toUpperCase();
 return <div className={`app-shell html-style-shell ${dark?'theme-dark':'theme-light'}`}>
  <aside className={`sidebar ${mobile?'sidebar-open':''}`}>
   <div className="brand"><div className="logo">{branding.logoImage?<img src={branding.logoImage} alt="Company logo"/>:(branding.companyName||'D').slice(0,1).toUpperCase()}</div><div><strong>{branding.appName||branding.companyName||'Distribution Hub'}</strong><small>Business Management</small></div><button className="mobile-close" onClick={()=>setMobile(false)} aria-label="Close navigation"><X/></button></div>
   <nav className="nav">{navReady?visibleNav.map(([label,Icon])=><button key={label} className={page===(pageAlias[label]||label)?'active':''} onClick={()=>{setPage(pageAlias[label]||label);setMobile(false)}}><span className="ico"><Icon size={17}/></span><span>{label}</span></button>):<div className="nav-loading" aria-label="Loading navigation"/>}</nav>
   <div className="bottom"><div className="user-mini"><div className="avatar">{initials}</div><div className="user-info"><b>{user.name||user.email}</b><small>{user.role}</small></div></div><button className="nav signout" onClick={onLogout}><span className="ico"><LogOut size={17}/></span>Sign out</button></div>
  </aside>
  {mobile&&<button className="mobile-backdrop" onClick={()=>setMobile(false)} aria-label="Close navigation"/>}
  <main className="main-shell">
   <header className="topbar"><button className="mobile-menu" onClick={()=>setMobile(true)} aria-label="Open navigation"><Menu/></button><div className="crumb">{page}</div><div className="top-actions"><button className="html-btn" onClick={()=>{const next=!dark;setDark(next);try{localStorage.setItem('dd-theme',next?'dark':'light')}catch{}}}>{dark?<Sun size={15}/>:<Moon size={15}/>} Theme</button><div className="notification-wrap"><button className="notification-bell" aria-label={`Notifications, ${unreadCount} unread`} aria-expanded={notificationOpen} onClick={()=>setNotificationOpen(v=>!v)}><Bell size={19}/>{unreadCount>0&&<span className="notification-count">{unreadCount>99?'99+':unreadCount}</span>}</button>{notificationOpen&&<div className="notification-panel"><div className="notification-head"><div><b>Notifications</b><small>{unreadCount} unread</small></div><button onClick={markAllRead} disabled={!unreadCount||notificationBusy}><CheckCheck size={15}/> Mark all read</button><button className="notification-close" aria-label="Close notifications" onClick={()=>setNotificationOpen(false)}><X size={16}/></button></div><div className="notification-list">{notifications.length?notifications.map(n=><button key={n.id} className={`notification-item ${n.readAt?'is-read':'is-unread'}`} onClick={()=>{if(!n.readAt)markNotificationRead(n.id);if(n.href)setPage(n.href);setNotificationOpen(false)}}><span className={`notification-type ${n.type}`} >{n.type==='danger'?<AlertTriangle size={16}/>:n.type==='success'?<CheckCircle2 size={16}/>:<Info size={16}/>}</span><span className="notification-copy"><b>{n.title}</b><span>{n.message}</span><small>{new Date(n.createdAt).toLocaleString()}</small></span>{!n.readAt&&<i/>}</button>):<div className="notification-empty">You’re all caught up.</div>}</div></div>}</div>{user.role!=='STAFF'&&<button className="html-btn primary" onClick={()=>setPage('Invoices')}>+ New Invoice</button>}<div className="avatar">{initials}</div></div></header>
   <div className="page-content">{children}</div>
  </main>
 </div>;
}
