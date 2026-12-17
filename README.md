# RA Coach

App de entrenamiento de Ricardo Aguilar (entrenador personal) y sus clientes.

- **Entrenador:** clientes presencial + online y 100% online, rutinas por días con ejercicios alternativos y video, revisión y comentarios de sesiones, registro de sesiones presenciales, check-ins, chat y progreso.
- **Cliente:** rutina del día, registro de series (kg, reps, RIR), cambio de ejercicio si la máquina está ocupada, historial, progreso, check-in y chat.

Funciona con Firebase (login con Google y Firestore). La configuración está en `config.js` y las reglas de seguridad en `firestore.rules` (se pegan en Firebase → Firestore → Reglas).
