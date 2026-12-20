import type { ReactNode } from 'react'
function Feature({icon,title,desc}:{icon:ReactNode;title:string;desc:string}) { return <article className="feature-card"><span>{icon}</span><h3>{title}</h3><p>{desc}</p></article> }

export default Feature
