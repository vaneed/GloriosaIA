package co.gloriosa;

import java.util.*;
import com.fasterxml.jackson.databind.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class Asistente {
    @Value("${gemini.key}") private String key;
    @Value("${gemini.modelo}") private String modelo;
    private final ObjectMapper json;

    public Asistente(ObjectMapper json) { this.json = json; }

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
                Catálogo:
                """ + json.writeValueAsString(menu);
            var cuerpo = Map.of(
                "system_instruction", Map.of("parts", List.of(Map.of("text", instrucciones))),
                "contents", List.of(Map.of("parts", List.of(Map.of("text", texto)))),
                "generationConfig", Map.of("responseMimeType", "application/json"));
            JsonNode respuesta = RestClient.create().post()
                .uri("https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent", modelo)
                .header("x-goog-api-key", key).body(cuerpo).retrieve().body(JsonNode.class);
            String contenido = respuesta.at("/candidates/0/content/parts/0/text").asText();
            Sugerencia sugerencia = json.readValue(contenido, Sugerencia.class);
            if (!sugerencia.items().isEmpty()) menu.calcular(sugerencia.items());
            return sugerencia;
        } catch (Exception e) {
            return Map.of("modo", "sin conexión");
        }
    }
}
