package co.gloriosa;

import java.util.*;
import java.text.Normalizer;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import com.fasterxml.jackson.databind.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class Asistente {
    @Value("${gemini.key}") private String key;
    @Value("${gemini.modelo}") private String modelo;
    private final ObjectMapper json;

    private final RestClient cliente;

    public Asistente(ObjectMapper json) {
        this.json = json;
        var conexion = new SimpleClientHttpRequestFactory();
        conexion.setConnectTimeout(4000);
        conexion.setReadTimeout(15000);
        cliente = RestClient.builder().requestFactory(conexion).build();
    }

    record Sugerencia(String mensaje, List<Linea> items) {}

    public Object consultar(String texto, Menu menu) {
        if (key.isBlank()) return Map.of("modo", "demo");
        try {
            String instrucciones = """
                Eres GlorIA de La Gloriosa. Responde en español con JSON únicamente:
                {"mensaje":"explicación breve","items":[{"id":"clasica","cantidad":1,
                "sabor":"","sin":[],"extras":[]}]}.
                Recomienda o configura según gustos y presupuesto en COP. Usa solo el catálogo,
                nombres exactos, sabor obligatorio si hay opciones. Solo hamburguesas admiten
                cambios e incluyen papas. La porción aparte admite Enchula tus papas.
                Si falta información pregunta con items vacío. Nunca confirmes pedidos.
                Separa cada combinación en un item. No mezcles preferencias entre personas.
                Para vegetarianos usa veggie sin extras de carne. En sin copia únicamente
                ingredientes de ese producto, por ejemplo "Cebolla caramelizada en salsa BBQ".
                En extras usa claves de adicionales. Incluye siempre sabor, sin y extras,
                usando "", [] y [] si no aplican. Usa los id exactos y cantidades enteras.
                Catálogo:
                """ + json.writeValueAsString(menu);
            var cuerpo = Map.of(
                "system_instruction", Map.of("parts", List.of(Map.of("text", instrucciones))),
                "contents", List.of(Map.of("parts", List.of(Map.of("text", texto)))),
                "generationConfig", Map.of("responseMimeType", "application/json"));
            JsonNode respuesta = enviar(cuerpo);
            String contenido = respuesta.at("/candidates/0/content/parts/0/text").asText();
            Sugerencia sugerencia = json.readValue(contenido, Sugerencia.class);
            List<Linea> items = new ArrayList<>();
            for (Linea l : sugerencia.items()) {
                Producto p = menu.productos().stream().filter(x -> x.id().equals(l.id()))
                        .findFirst().orElseThrow();
                List<String> sin = ajustar(l.sin(), p.ingredientes());
                List<String> extras = ajustar(l.extras(), menu.adicionales().keySet());
                items.add(new Linea(p.id(), l.cantidad(), Objects.toString(l.sabor(), ""), sin, extras));
            }
            if (!items.isEmpty()) menu.calcular(items);
            return new Sugerencia(sugerencia.mensaje(), items);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return Map.of("modo", "consulta interrumpida");
        } catch (RestClientResponseException e) {
            return Map.of("modo", "Gemini HTTP " + e.getStatusCode().value());
        } catch (org.springframework.web.client.ResourceAccessException e) {
            return Map.of("modo", "sin conexión");
        } catch (Exception e) {
            return new Sugerencia("No pude validar la sugerencia con la carta. Prueba por separado o personaliza desde el menú.", List.of());
        }
    }

    JsonNode enviar(Object cuerpo) throws InterruptedException {
        for (int intento = 1; ; intento++) {
            try {
                return cliente.post()
                    .uri("https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent", modelo)
                    .header("x-goog-api-key", key).body(cuerpo).retrieve().body(JsonNode.class);
            } catch (HttpServerErrorException.ServiceUnavailable e) {
                if (intento == 3) throw e;
                Thread.sleep(1000L * intento);
            }
        }
    }

    private String normal(String nombre) {
        return Normalizer.normalize(nombre.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);
    }

    // Acepta abreviaciones solo cuando identifican una opción sin ambigüedad.
    private List<String> ajustar(List<String> nombres, Collection<String> opciones) {
        List<String> resultado = new ArrayList<>();
        for (String nombre : nombres) {
            String texto = normal(nombre);
            if (opciones.contains(nombre)) {
                resultado.add(nombre);
                continue;
            }
            var posibles = opciones.stream().filter(x -> normal(x).equals(texto)
                    || normal(x).startsWith(texto + " ")).toList();
            if (posibles.size() != 1) throw new IllegalArgumentException();
            resultado.add(posibles.get(0));
        }
        return resultado;
    }
}
