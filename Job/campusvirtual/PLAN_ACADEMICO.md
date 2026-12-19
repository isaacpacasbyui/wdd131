# Evolución del Campus Virtual de PlisCompany

El campus actual administra personas, cursos y enlaces. Los apartados siguientes son el plan de desarrollo y no se encuentran activos. Hasta entonces, Exámenes permite enlazar Google Forms y recursos de Drive. Las reglas de Firestore deniegan acceso a las colecciones futuras.

## Estructura actual

- Las fichas están en `people/{correo}`. Authentication verifica la identidad. Los permisos administrativos dependen del UID de gerencia o del cargo.
- Los recursos se guardan en `courses/{curso}/areas/{student|teacher}/folders/{categoria}/links/{id}`. Cada enlace tiene título, unidad y URL. Mantén los identificadores de curso aunque cambie su etiqueta visible.
- c01 a c05 corresponden a inglés general A1, A2, B1, B2 y C1. c06 a c08 corresponden a conversación básica, intermedia y avanzada. c09 es inglés profesional. c22 corresponde a B1+ (intermedio). c03 es B1 (pre-intermedio). Los rangos de conversación son A1–A2, B1–B1+ y B2–C1.
- Antes de llevar historial académico, agrega una matrícula independiente con identificador estable, UID del alumno, curso, grupo, período y estado. Un cambio de correo o curso no debe alterar notas anteriores. Define quién verifica y vincula la cuenta antes de aceptar entregas.

## Desarrollo por etapas

| Etapa | Experiencia y datos | Prueba que debe pasar antes de publicar |
|---|---|---|
| 1. Asistencia | El docente selecciona fecha, grupo y clase. Guarda presente, atraso, ausencia o justificación por matrícula. | El alumno solo ve su propia asistencia. No se duplica la misma clase al guardar dos veces. |
| 2. Tareas | Publicar instrucciones por unidad, plazo en hora de Quito, rúbrica y carpeta de referencia. Las entregas privadas guardan enlaces de Drive y fecha del servidor. | Dos alumnos del mismo grupo no pueden ver las entregas del otro. El docente puede abrir el enlace autorizado. |
| 3. Exámenes automáticos | Empezar con cuestionarios de Forms. Para integrar notas al campus, separar las respuestas correctas y la calificación del código del navegador. | Un estudiante no puede leer la clave ni escribir su nota. Antes de habilitar una función de servidor, revisar si requiere facturación. |
| 4. Progreso | Mostrar por unidad la asistencia, las tareas, las notas publicadas y el porcentaje completado. Definir los pesos con el profesor. | Las evaluaciones pendientes se distinguen de las calificadas con cero. Los resultados coinciden con el cálculo manual. |
| 5. Certificados | Emitir solo tras validar requisitos y autorización. Guardar folio, curso, fecha, estado y revocación. | La consulta de un folio revela solo lo imprescindible, sin teléfono, fecha de nacimiento ni calificaciones privadas. |

Para cada etapa, añade primero reglas de acceso y pruebas negativas, y después la interfaz. Evita publicar documentos académicos individuales en carpetas compartidas con el grupo.
