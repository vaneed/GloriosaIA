const $ = id => document.getElementById(id)
const api = location.port === '5500' ? 'http://localhost:8080/api' : '/api'
const pesos = n => '$' + n.toLocaleString('es-CO')
const seguro = valor => String(valor).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let menu
const producto = id => menu.productos.find(p => p.id === id)

async function pedir(ruta, metodo='GET', datos, clave) {
    let headers = {}
    if (datos) headers['Content-Type'] = 'application/json'
    if (clave) headers['X-Admin'] = clave
    let respuesta = await fetch(api + ruta, {method:metodo, headers, body:datos ? JSON.stringify(datos) : undefined})
    if (!respuesta.ok) throw Error(respuesta.status)
    let texto = await respuesta.text()
    return texto ? JSON.parse(texto) : null
}

function precio(item) {
    let valor = producto(item.id).precio
    for (let extra of item.extras) valor += menu.adicionales[extra]
    return valor * item.cantidad
}

function detalle(item) {
    let texto = item.cantidad + ' × ' + producto(item.id).nombre
    if (item.sabor) texto += ' · ' + item.sabor
    if (item.sin.length) texto += ' · Sin ' + item.sin.join(', ')
    if (item.extras.length) texto += ' · Con ' + item.extras.join(', ')
    return seguro(texto) + ' · ' + pesos(precio(item))
}
