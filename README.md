# 🎲 Asistente de IA para másteres y jugadores de rol de mesa (TTRPG)

> Trabajo de Fin de Grado · Grado en Ingeniería Telemática · Universidad Carlos III de Madrid (2024 - 2025)
> **Autora:** Patricia Barbero Rodríguez · **Tutora:** Iria Estévez Ayres

Asistente conversacional que ayuda a los directores de juego (másteres) de juegos de rol de mesa con dos de las tareas de preparación que más tiempo llevan: **la creación de mundos** (worldbuilding) y **la creación de personajes**.

El asistente usa un modelo **Llama 3.1 8B Instruct ajustado con LoRA** y se ejecuta **en local con Ollama**, así que funciona sin depender de APIs de pago y **las conversaciones nunca salen del navegador del usuario**. Todo el entrenamiento se hizo con hardware gratuito: una única GPU T4 de Google Colab.

---

## ✨ Funcionalidades

- 💬 **Chat con el asistente** para crear mundos, facciones, lugares y personajes no jugadores (PNJ).
- 🧠 **Respuestas con contexto:** el modelo tiene en cuenta toda la conversación.
- 🗂️ **Gestión de sesiones:** crear, abrir y retomar conversaciones.
- 🔒 **Privacidad:** el historial se guarda solo en el navegador (localStorage), no en un servidor.
- 🖥️ **Ejecución 100 % local** del modelo con Ollama.

## 🏗️ Arquitectura

```
Navegador (React + Material-UI)
   │  construye el prompt con el historial y lo guarda en localStorage
   ▼
Proxy Express.js
   │  reenvía la petición
   ▼
Ollama (local) ── modelo Llama 3.1 8B ajustado (GGUF)
```

1. El frontend en **React** con **Material-UI** muestra el chat y gestiona las sesiones.
2. Al enviar un mensaje, construye el prompt con el historial usando el formato de chat de Llama 3.
3. Un pequeño **proxy en Express.js** reenvía la petición al servidor local de **Ollama**.
4. Ollama ejecuta el modelo ajustado y devuelve la respuesta.

## 🧪 Fine-tuning del modelo

| Parámetro | Valor |
|---|---|
| Modelo base | Llama 3.1 8B Instruct, cuantizado a 4 bits |
| Técnica | LoRA (r = 16, α = 16, dropout 0,05) con el framework **Unsloth** |
| Datos | Dos datasets públicos de Dungeons & Dragons en Hugging Face (historias de personajes y worldbuilding), 350 ejemplos por tarea |
| Hardware | 1 × GPU NVIDIA T4 (Google Colab gratuito), unos 175 minutos de entrenamiento |
| Exportación | Pesos LoRA fusionados, exportados a **GGUF** y servidos con **Ollama** |

Las pérdidas de entrenamiento y validación bajaron juntas (de 2,86 a 1,76 y de 2,95 a 1,79), sin señales de sobreajuste.

## 📊 Evaluación

El sistema se evaluó en cuatro partes:

1. **Entrenamiento:** curvas de pérdida y consumo de recursos.
2. **Métricas automáticas:** BERTScore, similitud de embeddings, diversidad léxica, distinct-n y perplejidad. Apenas cambiaron tras el ajuste.
3. **Requisitos:** se comprobó que se cumplían todos los requisitos funcionales y no funcionales.
4. **Evaluación con usuarios**, que es la parte más importante:
   - **Estudio a ciegas** con hasta 27 personas que puntuaron textos del modelo ajustado, del modelo base y escritos por humanos, sin saber cuál era cuál.
   - **Sesiones prácticas** con másteres que usaron la aplicación con los dos modelos.

**Resultados principales:**

- El modelo ajustado obtuvo **puntuaciones iguales o superiores al modelo base en todos los criterios**.
- En las sesiones prácticas, los másteres **prefirieron el modelo ajustado en las dos tareas (7 a 2)**, con mejoras significativas en coherencia y creatividad al crear personajes.
- En **worldbuilding**, el modelo ajustado fue **el preferido incluso por delante de los textos escritos por humanos**.
- Un **análisis de sesgos** detectó sesgos de género, estéticos y de representación, presentes tanto en el modelo base como en el ajustado.

## 🛠️ Tecnologías

**IA:** Python · Llama 3.1 8B · LoRA · Unsloth · Hugging Face (Transformers, Datasets) · PyTorch · GGUF · Ollama
**Aplicación:** React · TypeScript · Vite · Material-UI · Sass · Express.js · ESLint

## 🚀 Cómo ejecutarlo

**Requisitos:** Node.js y npm, y [Ollama](https://ollama.com/) instalado.

1. Clona el repositorio e instala las dependencias:
   ```bash
   git clone https://github.com/Pbr5/tfg.git
   cd tfg/tfg-web-app
   npm install
   ```
2. Registra el modelo ajustado en Ollama (necesitas el archivo `.gguf` y su `Modelfile`):
   ```bash
   ollama create NOMBRE-DEL-MODELO -f Modelfile
   ```
3. Arranca la aplicación:
   ```bash
   npm run dev
   ```

## ⚠️ Limitaciones

- Datos y entrenamiento a pequeña escala (350 ejemplos por tarea en una GPU gratuita).
- Las diferencias en las puntuaciones son consistentes, pero en su mayoría pequeñas.
- Los sesgos detectados se analizaron, pero no se corrigieron.

**Trabajo futuro:** un estudio con más usuarios, más datos de entrenamiento, comparar con otros modelos abiertos (Mistral, Phi-3, Gemma) y añadir RAG para que el asistente use el material de la campaña del usuario.
