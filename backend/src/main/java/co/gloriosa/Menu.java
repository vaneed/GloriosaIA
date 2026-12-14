package co.gloriosa;

import java.util.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.BAD_REQUEST;

record Producto(String id, String nombre, int precio, List<String> ingredientes,
                String foto, String categoria, List<String> sabores) {}
record Linea(String id, int cantidad, String sabor, List<String> sin, List<String> extras) {}
record Solicitud(UUID codigo, String nombre, String telefono, boolean domicilio,
                 String direccion, List<Linea> items) {}
record Pedido(Solicitud datos, int total, String estado) {}

record Menu(List<Producto> productos, Map<String,Integer> adicionales, int domicilio) {
    static void validar(boolean correcto) {
        if (!correcto) throw new ResponseStatusException(BAD_REQUEST);
    }

    int calcular(List<Linea> items) {
        validar(items != null && !items.isEmpty() && items.size() <= 100);
        int total = 0;
        for (Linea l : items) {
            validar(l != null && l.cantidad() > 0 && l.cantidad() <= 20);
            Producto p = productos.stream().filter(x -> x.id().equals(l.id())).findFirst()
                    .orElseThrow(() -> new ResponseStatusException(BAD_REQUEST));
            validar(p.sabores().isEmpty() ? "".equals(l.sabor()) : p.sabores().contains(l.sabor()));
            validar(l.sin() != null && l.extras() != null);
            validar(p.ingredientes().containsAll(l.sin()) && new HashSet<>(l.sin()).size() == l.sin().size());
            validar(new HashSet<>(l.extras()).size() == l.extras().size());
            boolean burger = p.categoria().equals("Hamburguesas");
            validar(burger || l.sin().isEmpty());
            int precio = p.precio();
            for (String extra : l.extras()) {
                validar(adicionales.containsKey(extra));
                validar(burger || (p.id().equals("papas") && extra.equals("Enchula tus papas")));
                precio += adicionales.get(extra);
            }
            total += precio * l.cantidad();
        }
        return total;
    }
}
