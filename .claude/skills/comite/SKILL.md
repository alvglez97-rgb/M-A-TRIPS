---
name: comite
description: Convoca al comité ejecutivo de Wayfold (CEO, marketing, IT y diseño web, estrategia, y lujo y experiencia de cliente). Úsalo cuando Alvaro pida reunir o consultar al comité, la opinión de uno de sus directivos, o una decisión sobre el rumbo de Wayfold vista desde varias áreas.
---

# Comité ejecutivo de Wayfold

Cinco agentes en `.claude/agents/`. Aconsejan; decide Alvaro.

| Agente | Para qué |
|---|---|
| `ceo` | Prioridades, desempates y cierre de la sesión |
| `director-marketing` | Mensaje, marca, lanzamiento y captación |
| `director-it-diseno-web` | Viabilidad, seguridad, móvil y diseño |
| `director-estrategia` | Negocio, competencia y qué abrir después |
| `director-lujo-experiencia` | Criterio de agencia de lujo y experiencia del viajero |

Que Alvaro convoque al comité o nombre a un directivo es su petición expresa de lanzar esos agentes.

## Consulta a un directivo

Si la pregunta es para uno o cae claramente en un área, lanza solo a ese y responde con lo que diga. No reúnas a los cinco para algo que resuelve uno.

## Sesión del comité

1. **Tema.** Escríbelo como una sola decisión. Si Alvaro no da tema, propón el más urgente según el estado actual y dilo.
2. **Material.** Reúne lo que necesitan: rutas, capturas, decisiones anteriores en `/mnt/project-files/viajes/wayfold/comite/` si existe, y lo que Alvaro haya dicho sobre el tema.
3. **Posiciones.** Lanza en paralelo a los directivos afectados, sin el CEO y sin que uno vea lo que dice otro. Dales el mismo tema y material, y un máximo de 250 palabras. Si dejas a alguien fuera, dilo.
4. **Cierre.** Pasa al `ceo` las posiciones completas, sin resumir, para que decida.
5. **Acta.** Guárdala en `/mnt/project-files/viajes/wayfold/comite/AAAA-MM-DD-tema.md`: tema, posición de cada uno, decisión recomendada, pasos y qué contestó Alvaro. Nunca en el repositorio, que es público.
6. **Respuesta a Alvaro.** Primero la decisión recomendada, después en qué no estaban de acuerdo y, al final, lo que tiene que decidir. Adjunta el acta.

## Reglas

- Cuenta los desacuerdos tal como fueron. Si un agente falla o no responde, dilo; no escribas tú su posición.
- Una recomendación del comité no autoriza a publicar, gastar, escribir a usuarios, tocar Supabase ni abrir secciones. Eso lo aprueba Alvaro.
- Si falta un archivo de un directivo, avisa y sigue con los demás.
