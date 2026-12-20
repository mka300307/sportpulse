import type { ReactNode } from 'react'
function Stat({icon,label,value,hint,positive=true}:{icon:ReactNode;label:string;value:string;hint:string;positive?:boolean}){return <div className="stat-card"><div className="stat-top"><span>{label}</span><i>{icon}</i></div><strong>{value}</strong><small className={positive?'text-positive':''}>{hint}</small></div>}

export default Stat
