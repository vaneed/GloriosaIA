function asistente() {
    abrir('✦ GlorIA',`<p>Cuéntame qué se te antoja y cuánto quieres gastar. No incluyas datos personales.</p>
        <form id="pregunta"><input id="texto" placeholder="Clásica sin cebolla con huevo" maxlength="500" required>
        <button class="principal">Buscar en la carta</button></form><div id="respuesta"></div>`)
    $('pregunta').onsubmit = async e => {
        e.preventDefault()
        let salida = $('respuesta')
        let texto = $('texto').value
        let boton = e.currentTarget.querySelector('button')
        boton.disabled = true
        salida.textContent = 'Consultando a Gemini… Si está ocupado, volveré a intentar.'
        try {
            let r = await pedir('/asistente','POST',{texto})
            if (r.modo) r = simular(texto,r.modo)
            salida.innerHTML = '<p>'+seguro(r.mensaje)+'</p>'
            if (!r.items.length) return
            let total = r.items.reduce((n,item) => n + precio(item),0)
            salida.innerHTML += r.items.map(item => '<p>'+detalle(item)+'</p>').join('') +
                '<button class="principal">Agregar por '+pesos(total)+'</button>'
            salida.querySelector('button').onclick = () => {
                carrito.push(...r.items)
                verCarrito()
            }
        } catch {
            salida.textContent = 'No pude consultar la carta. Intenta otra vez.'
        } finally {
            boton.disabled = false
        }
    }
}

function simular(texto,modo) {
    let normal = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    let t = normal(texto).replace(/[.,](?=\d{3})/g,'')
    let mensaje = 'Modo local ('+modo+'). '
    let manual = {mensaje:mensaje+'Para evitar mezclar preferencias, pide una hamburguesa a la vez o personaliza desde el menú.', items:[]}
    // Solo sugerimos combinaciones simples que podamos interpretar completas.
    let monto = t.match(/\b(\d+)\s*(mil|k|pesos|cop)\b/)
    let limite = monto ? Number(monto[1]) : Infinity
    if (monto && ['mil','k'].includes(monto[2])) limite *= 1000
    if (monto) t = t.replace(monto[0], '')
    t = t.replace(/\b(quiero|una|la|hamburguesa|tengo|para|de|por|con presupuesto|pesos|cop)\b/g,' ')
         .replace(/[¿?.,$]/g,' ').replace(/\s+/g,' ').trim()
    let pedido = t.match(/^(clasica fit|clasica|doble|veggie(?: burger)?|vegetariana|fantastic|fit|gloria|trio)(?: sin cebolla)?(?: con (huevo(?: frito)?|tocineta))?$/)
    if (!pedido) return manual
    let id = pedido[1].startsWith('veg') ? 'veggie' : pedido[1].replace('clasica fit','fit')
    let p = producto(id)
    if (id==='veggie' && pedido[2]==='tocineta') return manual
    let sin = t.includes('sin cebolla') ? p.ingredientes.filter(i => normal(i).startsWith('cebolla')) : []
    if (t.includes('sin cebolla') && !sin.length) return manual
    let extras = pedido[2] ? [pedido[2]==='tocineta' ? 'Tocineta' : 'Huevo frito'] : []
    let item = {id,cantidad:1,sin,extras,sabor:''}
    if (precio(item)>limite) return {mensaje:mensaje+'Esta opción supera tu presupuesto.',items:[]}
    return {mensaje:mensaje+'Revisa los ingredientes antes de agregar.',items:[item]}
}
