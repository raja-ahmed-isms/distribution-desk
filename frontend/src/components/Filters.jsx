import { Search, RotateCcw } from 'lucide-react';
export const PERIODS = ['All Time','Last 24 Hours','Last 48 Hours','Today','Yesterday','This Week','Last Week','This Month','Last Month','Q1','Q2','Q3','Q4','This Year','Last Year','Custom'];
export default function Filters({ config, value, onChange, onReset }) {
  const set=(key,val)=>onChange({...value,[key]:val});
  return <section className="dd-filter-card"><div className="dd-filter-head"><div><h3>Filters</h3><p>Apply the same date and search controls across this module</p></div><button className="dd-secondary" onClick={onReset} type="button"><RotateCcw size={14}/> Reset</button></div>
    <div className="dd-filter-grid">
      {config.period && <label className="dd-field"><span>Period</span><select value={value.period||'This Month'} onChange={e=>set('period',e.target.value)}>{PERIODS.map(p=><option key={p}>{p}</option>)}</select></label>}
      {config.period && value.period==='Custom' && <><label className="dd-field"><span>From</span><input type="date" value={value.from||''} onChange={e=>set('from',e.target.value)}/></label><label className="dd-field"><span>To</span><input type="date" value={value.to||''} onChange={e=>set('to',e.target.value)}/></label></>}
      {(config.fields||[]).map(f=><label className="dd-field" key={f.key}><span>{f.label}</span>{f.options?<select value={value[f.key]||'All'} onChange={e=>set(f.key,e.target.value)}>{['All',...f.options].map(o=><option key={o}>{o}</option>)}</select>:<input value={value[f.key]||''} onChange={e=>set(f.key,e.target.value)} placeholder={f.placeholder||`Filter ${f.label.toLowerCase()}`}/>}</label>)}
      {config.search!==false&&<label className="dd-field dd-search-field"><span>Search</span><div><Search size={15}/><input value={value.search||''} onChange={e=>set('search',e.target.value)} placeholder="Search records…"/></div></label>}
    </div>
  </section>;
}
