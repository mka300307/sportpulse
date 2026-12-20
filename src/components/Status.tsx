
function Status({status}:{status:string}){const labels:Record<string,string>={draft:'Draft',published:'Dipublikasikan',ongoing:'Berlangsung',completed:'Selesai',cancelled:'Dibatalkan'};return <span className={`status status-${status}`}>{labels[status]||status}</span>}

export default Status
