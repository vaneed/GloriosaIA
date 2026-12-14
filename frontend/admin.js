let clave
let estados = ['Recibido','En preparación','Listo','En camino','Entregado','Cancelado']
$('acceso').onsubmit = async e => {
    e.preventDefault()
    clave = $('clave').value
    await cargar()
}

async function cargar() {
    try {
        menu = menu || await pedir('/menu')
        let pedidos = await pedir('/pedidos','GET',null,clave)
        $('acceso').hidden = true
        $('salir').hidden = false
        $('aviso').textContent = pedidos.length + ' pedidos · Actualización cada 10 segundos'
        $('lista').innerHTML = ''
        for (let pedido of pedidos.reverse()) {
            let d = pedido.datos
            $('lista').innerHTML += `<article class="info">
                <h3>#${d.codigo.slice(0,8)}</h3><p>${seguro(d.nombre)} · ${seguro(d.telefono)}<br>
                ${d.domicilio ? seguro(d.direccion) : 'Recogida'}</p>
                ${d.items.map(i => '<p>'+detalle(i)+'</p>').join('')}
                <strong>${pesos(pedido.total)}</strong>
                <select aria-label="Estado" onchange="cambiar('${d.codigo}',this.value)">
                ${estados.map(s => '<option '+(s===pedido.estado?'selected':'')+'>'+s+'</option>').join('')}
                </select></article>`
        }
    } catch {
        $('lista').innerHTML = ''
        $('acceso').hidden = false
        $('aviso').textContent = 'Revisa la conexión y la clave ADMIN_CLAVE del servidor.'
    }
}

async function cambiar(id,estado) {
    try { await pedir('/pedidos/'+id+'?estado='+encodeURIComponent(estado),'PUT',null,clave) }
    catch { alert('No se pudo actualizar el estado.') }
    await cargar()
}

setInterval(() => {
    if ($('acceso').hidden && document.activeElement.tagName !== 'SELECT') cargar()
},10000)
