function asistente() {
    abrir('✦ GlorIA',`<p>Cuéntame qué se te antoja y cuánto quieres gastar. No incluyas datos personales.</p>
        <form id="pregunta"><input id="texto" placeholder="Clásica sin cebolla con huevo" maxlength="500" required>
        <button class="principal">Buscar en la carta</button></form><div id="respuesta"></div>`)
    $('pregunta').onsubmit = async e => {
        e.preventDefault()
        let salida = $('respuesta')
        let texto = $('texto').value
        salida.textContent = 'Consultando…'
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
        } catch { salida.textContent = 'No pude consultar la carta. Intenta otra vez.' }
    }
}

function simular(texto,modo) {
    let normal = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    let t = normal(texto).replace(/[.,](?=\d{3})/g,'')
    let monto = t.match(/(\d+)\s*(mil|k|pesos)?/)
    let limite = monto && Number(monto[1]) >= 20 ? Number(monto[1]) : Infinity
    if (limite < 1000) limite *= 1000
    let burgers = menu.productos.filter(p => p.categoria === 'Hamburguesas')
    let p = burgers.find(p => t.includes(p.id) && p.id !== 'clasica')
    if (!p && /veget|sin carne/.test(t)) p = producto('veggie')
    if (!p && /tocineta/.test(t) && !t.includes('clasica')) p = producto('fantastic')
    p = p || producto('clasica')
    let cantidad = Number(t.match(/\b([1-9])\s+(?:hamburguesas?|clasicas?|dobles?|veggie|fit|fantastic)/)?.[1] || 1)
    let sin = p.ingredientes.filter(i => t.includes('sin '+normal(i).split(' ')[0]))
    let extras = Object.keys(menu.adicionales).filter(i => t.includes('con '+normal(i).split(' ')[0]))
    let item = {id:p.id,cantidad,sin,extras,sabor:''}
    let mensaje = 'Modo local ('+modo+'). '
    if (precio(item)>limite) return {mensaje:mensaje+'Esta opción supera tu presupuesto. Las hamburguesas empiezan en $27.000.',items:[]}
    return {mensaje:mensaje+'Sugerencia básica. Revisa los ingredientes antes de agregar.',items:[item]}
}
