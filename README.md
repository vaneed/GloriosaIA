# GlorIA Order

Prototipo para La Gloriosa Hamburguesería de Bucaramanga. Usa datos ficticios. Al reiniciar Spring Boot se pierden los pedidos.

## Cómo probarlo

Con JDK 17 o 21 y Maven 3.9, desde la carpeta backend ejecuta `mvn spring-boot:run`. También puedes usar IntelliJ con su Maven integrado.

1. En IntelliJ abre backend/pom.xml como proyecto Maven y elige el JDK.
2. En Run → Edit Configurations → Gloriosa → Environment variables agrega ADMIN_CLAVE con una contraseña local. Crea la configuración de tipo Application con la clase co.gloriosa.Gloriosa si aún no existe.
3. Para conectar Gemini agrega GEMINI_API_KEY en esa misma pantalla con tu clave de Google AI Studio. Opcionalmente define GEMINI_MODEL si tu cuenta usa otro modelo. Reinicia Gloriosa. La configuración se lee en backend/src/main/resources/application.properties. Mantén las claves fuera del código y de Git.
4. Abre http://localhost:8080/ y http://localhost:8080/admin.html en dos pestañas. El panel queda bloqueado si no defines ADMIN_CLAVE.
5. Para editar abre frontend en VS Code y usa Live Server en http://127.0.0.1:5500/ con el backend activo en 8080. Maven también copia el frontend al compilar. Para actualizar la copia integrada ejecuta `mvn clean package` y luego `java -jar target/order-1.0.jar`.

## Arquitectura y etapas

- **Carta y personalización (RF-02 a RF-05).** frontend/index.html, estilo.css, app.js y comun.js consumen GET /api/menu. backend/src/main/resources/menu.json contiene precios en COP y disponibilidad simulada de todos los productos. Las fotos y colores provienen de la carta. Los productos sin foto usan iconos. Se excluyeron los cócteles. Enchula tus papas se cobra por unidad como mejora.
- **Compra y cocina (RF-08 a RF-11 y RF-13).** En backend/src/main/java/co/gloriosa, Gloriosa inicia Spring, Menu valida y calcula, Pedidos recibe POST /api/pedidos y protege la lista y los cambios de estado con X-Admin. Un UUID evita duplicar el mismo envío. admin.html y admin.js consultan cada 10 segundos. Mi pedido consulta el último código guardado en ese navegador. La tarifa de domicilio de $5.000 es simulada.
- **Asistente (RF-06 y RF-07).** asistente.js envía el texto a POST /api/asistente. Asistente.java consulta Gemini y valida las opciones. El cliente revisa la propuesta. Sin clave o ante un fallo se usan reglas básicas con palabras clave. Prueba “Clásica sin cebolla con huevo”. El modo local no interpreta todas las solicitudes. Al habilitar Gemini se transmite el mensaje a Google.
- **WhatsApp (RF-01, RF-12 y RF-14).** Abre /whatsapp.html para simular el mensaje inicial. La confirmación se muestra en la web. Atención humana abre el selector de contactos de WhatsApp. Quedan pendientes el número oficial, los webhooks y el envío real.
- **Pruebas y producción.** Verifica dos Clásicas con huevo sin cebolla a domicilio por $65.000, cambia el estado en cocina y consulta Mi pedido. Antes de usar datos reales se necesitan autenticación individual, HTTPS, límites de uso, control de disponibilidad y validación de edad para bebidas alcohólicas.

## Modelo conceptual futuro para MySQL

Sin scripts, tablas ni conexión. Un cliente puede realizar varios pedidos. Cada pedido guarda entrega, dirección si aplica, costo de envío, total, estado y código único. Cada detalle pertenece a un pedido y referencia un producto con cantidad, sabor y precio histórico. Producto e ingrediente se relacionan mediante una composición. Las modificaciones del detalle registran ingredientes retirados y adicionales con su precio al comprar. El historial de estados registra cada cambio y su fecha. Al incorporar persistencia, reemplaza el mapa de Pedidos por un repositorio y conserva el cálculo en el servidor.
