package co.gloriosa;

import java.util.*;
import java.io.IOException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;
import static co.gloriosa.Menu.validar;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = {"http://localhost:5500", "http://127.0.0.1:5500"})
public class Pedidos {
    private final Map<UUID,Pedido> pedidos = new LinkedHashMap<>();
    private final Menu menu;
    private final Asistente asistente;
    @Value("${admin.clave}") private String clave;

    public Pedidos(ObjectMapper json, Asistente asistente) throws IOException {
        menu = json.readValue(getClass().getResourceAsStream("/menu.json"), Menu.class);
        this.asistente = asistente;
    }

    @GetMapping("/menu")
    public Menu menu() { return menu; }

    @PostMapping("/asistente")
    public Object sugerir(@RequestBody Map<String,String> consulta) {
        String texto = consulta.get("texto");
        validar(texto != null && !texto.isBlank() && texto.length() <= 500);
        return asistente.consultar(texto, menu);
    }

    @PostMapping("/pedidos")
    public synchronized Pedido confirmar(@RequestBody Solicitud s) {
        validar(s.codigo() != null && s.nombre() != null && !s.nombre().isBlank() && s.nombre().length() <= 80);
        validar(s.telefono() != null && s.telefono().matches("[0-9]{10}"));
        validar(s.direccion() != null && s.direccion().length() <= 150);
        validar(!s.domicilio() || !s.direccion().isBlank());
        int total = menu.calcular(s.items()) + (s.domicilio() ? menu.domicilio() : 0);
        Pedido previo = pedidos.get(s.codigo());
        if (previo != null && !previo.datos().equals(s)) throw new ResponseStatusException(CONFLICT);
        return pedidos.computeIfAbsent(s.codigo(), id -> new Pedido(s, total, "Recibido"));
    }

    @GetMapping("/pedidos/{id}")
    public synchronized Map<String,String> estado(@PathVariable UUID id) {
        if (!pedidos.containsKey(id)) throw new ResponseStatusException(NOT_FOUND);
        return Map.of("estado", pedidos.get(id).estado());
    }

    private void autorizar(String valor) {
        if (clave.isBlank() || !clave.equals(valor)) throw new ResponseStatusException(UNAUTHORIZED);
    }

    @GetMapping("/pedidos")
    public synchronized Collection<Pedido> listar(@RequestHeader("X-Admin") String valor) {
        autorizar(valor);
        return List.copyOf(pedidos.values());
    }

    @PutMapping("/pedidos/{id}")
    public synchronized void cambiar(@RequestHeader("X-Admin") String valor, @PathVariable UUID id,
                                     @RequestParam String estado) {
        autorizar(valor);
        validar(List.of("Recibido","En preparación","Listo","En camino","Entregado","Cancelado").contains(estado));
        Pedido p = pedidos.get(id);
        if (p == null) throw new ResponseStatusException(NOT_FOUND);
        pedidos.put(id, new Pedido(p.datos(), p.total(), estado));
    }
}
