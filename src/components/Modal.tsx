import type { ReactNode } from 'react'
import { X } from 'lucide-react'

function Modal({title,children,onClose}:{title:string;children:ReactNode;onClose:()=>void}){return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><div className="modal"><div className="modal-head"><h3>{title}</h3><button onClick={onClose} aria-label="Tutup"><X size={19}/></button></div>{children}</div></div>}

export default Modal
