let carrito = []
let codigo = crypto.randomUUID()
let ventana = $('ventana')

function abrir(titulo, contenido) {
    ventana.innerHTML = `<button class="cerrar" aria-label="Cerrar" onclick="ventana.close()">×</button>
        <h2>${titulo}</h2>${contenido}`
    ventana.showModal()
    ventana.scrollTop = 0
}

function mostrar(categoria) {
    let categorias = ['Todo','Hamburguesas','Papas','Bebidas']
    $('filtros').innerHTML = categorias.map(c => `<button class="${categoria===c?'activo':''}"
        onclick="mostrar('${c}')">${c}</button>`).join('')
    $('productos').innerHTML = ''
    for (let p of menu.productos) {
        if (categoria !== 'Todo' && categoria !== p.categoria) continue
        let foto = p.foto ? `<img class="foto" src="img/${p.foto}.webp" alt="${p.nombre}">` :
            `<div class="foto">${p.id==='papas'?'🍟':'🥤'}</div>`
        $('productos').innerHTML += `<article>${foto}<div class="info">
            <h3>${p.nombre}</h3><p>${p.ingredientes.concat(p.sabores).join(' · ')}</p>
            <div class="fila"><strong>${pesos(p.precio)}</strong>
            <button class="mas" aria-label="Agregar ${p.nombre}" onclick="personalizar('${p.id}')">+</button>
            </div></div></article>`
    }
}

function personalizar(id) {
    let p = producto(id)
    let opciones = ''
    if (p.sabores.length) opciones = `<label>Elige una opción<select name="sabor">
        ${p.sabores.map(s => '<option>'+s+'</option>').join('')}</select></label>`
    if (p.categoria === 'Hamburguesas') {
        opciones += '<p>Incluye papas fritas</p><details><summary>Retirar ingredientes</summary>'
        for (let i of p.ingredientes) opciones += `<label><input type="checkbox" name="sin" value="${i}"> Sin ${i}</label>`
        opciones += '</details><details><summary>Agregar adicionales</summary>'
        for (let [extra,valor] of Object.entries(menu.adicionales)) {
            if (extra !== 'Enchula tus papas') opciones += `<label><input type="checkbox" name="extras" value="${extra}"> ${extra} +${pesos(valor)}</label>`
        }
        opciones += '</details>'
    }
    if (p.categoria !== 'Bebidas') opciones += `<label><input type="checkbox" name="extras" value="Enchula tus papas">
        Enchula tus papas +${pesos(menu.adicionales['Enchula tus papas'])}</label>
        <p>Salsa Emmy dulce picante, tártara, tocineta crispy y queso costeño rallado.</p>`
    abrir(p.nombre,`<form id="personal">${opciones}
        <label>Cantidad<input name="cantidad" type="number" min="1" max="20" value="1" required></label>
        <button class="principal" id="agregar"></button></form>`)
    function leer() {
        let f = new FormData($('personal'))
        return {id, cantidad:Number(f.get('cantidad')), sabor:f.get('sabor') || '',
            sin:f.getAll('sin'), extras:f.getAll('extras')}
    }
    $('personal').oninput = () => $('agregar').textContent = 'Agregar al carrito · ' + pesos(precio(leer()))
    $('personal').oninput()
    $('personal').onsubmit = e => {
        e.preventDefault()
        carrito.push(leer())
        verCarrito()
    }
}

function contar() {
    $('contador').textContent = carrito.reduce((n,item) => n + item.cantidad, 0)
}

function verCarrito() {
    contar()
    if (!carrito.length) return abrir('Tu carrito','<p>Tu carrito está vacío.</p>')
    let resumen = carrito.map((item,i) => `<div class="fila"><p>${detalle(item)}</p>
        <button aria-label="Eliminar" onclick="carrito.splice(${i},1);verCarrito()">×</button></div>`).join('')
    abrir('Tu carrito', resumen + `<button onclick="ventana.close()">Seguir comprando</button><hr>
        <form id="compra">
        <label>Entrega<select id="entrega"><option>Recogida</option><option>Domicilio</option></select></label>
        <input id="nombre" placeholder="Nombre" aria-label="Nombre" required maxlength="80">
        <input id="telefono" placeholder="Celular de 10 dígitos" aria-label="Celular" type="tel" pattern="[0-9]{10}" required>
        <input id="direccion" placeholder="Dirección y barrio" aria-label="Dirección" hidden maxlength="150">
        <p id="costos"></p><strong id="total"></strong>
        <p>Simulación sin cobro. Usa datos ficticios.</p>
        <button class="principal" id="confirmar">Confirmar pedido</button></form>`)
    let subtotal = carrito.reduce((n,item) => n + precio(item),0)
    $('entrega').onchange = () => {
        let envio = $('entrega').selectedIndex === 1
        $('direccion').hidden = !envio
        $('direccion').required = envio
        let costo = envio ? menu.domicilio : 0
        $('costos').textContent = 'Subtotal ' + pesos(subtotal) + ' · Envío simulado ' + pesos(costo)
        $('total').textContent = 'Total ' + pesos(subtotal + costo)
    }
    $('entrega').onchange()
    $('compra').onsubmit = confirmar
}

async function confirmar(e) {
    e.preventDefault()
    let domicilio = $('entrega').selectedIndex === 1
    let datos = {codigo, domicilio, nombre:$('nombre').value.trim(), telefono:$('telefono').value,
        direccion:domicilio ? $('direccion').value.trim() : '', items:carrito}
    let boton = $('confirmar')
    boton.disabled = true
    try {
        let pedido = await pedir('/pedidos','POST',datos)
        localStorage.ultimo = codigo
        codigo = crypto.randomUUID()
        carrito = []
        contar()
        abrir('¡Pedido recibido!',`<p>WhatsApp simulado · Tu pedido #${datos.codigo.slice(0,8)} fue registrado por ${pesos(pedido.total)}.</p>
            <button onclick="seguimiento()">Consultar estado</button>`)
    } catch {
        boton.disabled = false
        alert('No se pudo confirmar. Revisa tus datos y la conexión.')
    }
}

async function seguimiento() {
    if (!localStorage.ultimo) return abrir('Mi pedido','<p>Aún no has confirmado un pedido.</p>')
    try {
        let pedido = await pedir('/pedidos/'+localStorage.ultimo)
        abrir('Mi pedido',`<p>#${seguro(localStorage.ultimo.slice(0,8))}</p><strong>${pedido.estado}</strong>
            <hr><button onclick="seguimiento()">Actualizar</button> <button onclick="ayuda()">Pedir ayuda</button>`)
    } catch { abrir('Mi pedido','<p>Pedido no disponible. Los pedidos se borran al reiniciar el servidor.</p>') }
}

function ayuda() {
    abrir('Atención humana',`<p>WhatsApp simulado · Solicita un asesor desde el chat del restaurante.</p>
        <a href="https://wa.me/?text=Hola%2C%20necesito%20ayuda%20con%20mi%20pedido" target="_blank" rel="noopener">Elegir contacto en WhatsApp</a>`)
}

pedir('/menu').then(datos => {
    menu = datos
    mostrar('Todo')
}).catch(() => $('productos').textContent = 'Inicia Spring Boot y abre http://localhost:8080')
