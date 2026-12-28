export const fechaCA = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Los_Angeles'}).format(new Date())
const horaValida = /^(?:[01]?\d|2[0-3]):[0-5]\d(?:\s?[AP]M)?$/i
export function resumen(fecha, filas) {
  if (fecha!==fechaCA() || !Array.isArray(filas) || filas.length>60) throw Error('agenda')
  const agenda = filas.filter(f=>f.estado!=='cancelado').map(f=>{
    const valor = String(f.precio_total ?? '').trim()
    return {
      hora: horaValida.test(f.hora) ? String(f.hora) : null,
      completado: f.estado==='completado',
      centavos: /^\d{1,7}(?:\.\d{1,2})?$/.test(valor) ? Math.round(Number(valor)*100) : null
    }
  })
  const completados=agenda.filter(f=>f.completado).length
  return {fecha, servicios:agenda.length, completados, pendientes:agenda.length-completados,
    previstosUSD:agenda.reduce((s,f)=>s+(f.centavos??0),0)/100,
    sinPrecio:agenda.filter(f=>f.centavos===null).length, agenda}
}
