// ==========================================
// NÚCLEO COMPARTIDO
// Conexión Firebase, datos del colegio y utilidades
// que usan más de una actividad (App.jsx, Aventura.jsx).
// Los componentes compartidos viven en components.jsx.
// ==========================================
import { initializeApp } from "firebase/app";
import { getDatabase, ref, onValue, get, set } from "firebase/database";

export const firebaseConfig = {
  apiKey: "AIzaSyAENUFLOZfeTu7D5u3DcJXfOtYtzU0HOVw",
  authDomain: "ccg-app-ac924.firebaseapp.com",
  databaseURL: "https://ccg-app-ac924-default-rtdb.firebaseio.com", 
  projectId: "ccg-app-ac924",
  storageBucket: "ccg-app-ac924.firebasestorage.app",
  messagingSenderId: "664241982692",
  appId: "1:664241982692:web:a61aacf815f9ccfbbc30f1"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);

export const CURSO_CON_POLIRRITMIA = "6° Básico";

export const NOMBRES_ESTUDIANTES = {
  "1° Básico": ["Mateo Alfaro", "Emilia Álvarez", "Lorenzo Alvez", "Agustín Araya", "Santiago Arévalo", "Emilia Ayala", "Colomba Berríos", "Martín Campos", "Luciana Castro", "Emma Cifuentes", "Luciana Cortés", "Mía Cumares", "Tomás De La Barrera", "Bruno Del Villar", "Eydan Durán", "Isidora Flores", "Sofía Gallardo", "Isabella Gonzalez", "Trinidad González", "Amaro Herrera", "Evan Jiménez", "Agustina Lara", "Emilio Lemus", "Thomas León", "Josefa Leyton", "Martín Mancilla", "Isidora Mancilla", "Isidora Mariñan", "Antonella Martinez", "Matilda Matus", "Anaís Mena", "José Montenegro", "Rafaela Morales", "Antonia Muñoz", "Emma Nuñez", "Antonella Núñez", "Ignacio Olivares", "Guillermo Rojas", "Rudy Rojas", "Fabian Rojas", "Lucas Salinas", "Catalina Sánchez", "Bastián Silva", "Rocío Sosa", "Tomás Urbina", "Vicente Vergara", "Alonso Villaroel", "Santiago Yesca"],
  "2° Básico": ["Trinidad Aguilar", "Amalia Álvarez", "Agustina Carrasco", "Florencia Cisterna", "Daniel Cornejo", "Tryana Cortés", "Charlotte Cortez", "Benoit Delobel", "Leonore Delobel", "Gabriel Encina", "Pascal Espinoza", "Julián Fernández", "Pascuala Fernández", "Amaro Figueroa", "Facundo Figueroa", "Matteo Garcia", "Gabriel González", "Julieta Gutiérrez", "Denisse Herrera", "Mayte Isla", "Amanda Jorquera", "Pedro Leiva", "Bruno Lobos", "Santiago López", "Antonia Martínez", "Monserrat Mundaca", "Agustín Muñoz", "Alejandro Núñez", "Lucas Osorio", "Martín Paéz", "Javiera Pérez", "Felipe Pérez", "Emilio Pulgar", "Gaspar Rojas", "José Rojo", "Amanda Tapia", "Arleth Tapia", "Lorenzo Vélez", "Herman Vicencio", "Angel Villegas", "Colomba Yáñez", "Emma Yubano", "Agusthín Aguilar"],
  "3° Básico": ["Carlos Aceituno", "Santiago Aguilera", "Fernando Cabrera", "Gabriel Cabrera", "Maximiliano Calderón", "Javiera Castillo", "Lucas Cortes", "Julián Farias", "Rodrigo Figueroa", "Matilda González", "Antonella González", "Dylan Guerra", "Diana Isamat", "Isidora Jara", "Joaquina Jélvez", "Renata Lemus", "Sarai Levet", "Santiago López", "Abigail Manríquez", "Alexandra Meza", "Simone Ortega", "Renato Ortiz", "Antonia Pandolfa", "Agustín Paredes", "Vicente Pereira", "Constanza Pereira", "Rafaella Ramírez", "Xiomara Ramos", "Vicente Reyes", "Renata Robledo", "Carlo Rojas", "Maite Segovia", "Emma Silva", "Julián Sosa", "Valentina Toro", "Dominique Torrejón", "Amaro Ulloa", "Bastián Valencia", "Maite Vásquez", "Lucas Vélez", "Eluney Villanueva"],
  "4° Básico": ["Emiliano Ahumada", "Gabriel Arancibia", "Vicente Araya", "Emiliano Ardiles", "Antonella Arévalo", "Simona Britez", "Emilia Cáceres", "Gael Caniupán", "Mia Carrasco", "Vicente Carrasco", "Mateo Céspedes", "José Tomás Contreras", "Javier Contreras", "Catalina Correa", "Beatriz Estay", "Tomás Farías", "Josefa Garay", "Matías Inostroza", "Elian Inostroza", "Antonio Lorca", "Giovanni Madariaga", "Agustín Marín", "Aynhara Matus", "Renata Medina", "Rafaela Miranda", "Máximo Moir", "Gabriel Morales", "Laura Mura", "Emilia Núñez", "Dominique Paredes", "Gaspar Pizarro", "Tomás Ramos", "Mateo Rivera", "Bastián Rodríguez", "Julián Rodríguez", "Arlette Salinas", "Valentina Salinas", "Bastián Sazo", "Mía Soto", "Rafaella Torrejón", "Diego Vega", "Gonzalo Villanueva", "Branko Mura"],
  "5° Básico": ["Maximiliano Bravo", "Gustavo Bustos", "Maximiliano Campos", "Florencia Cifuentes", "Juan Cortés", "Simón Delgado", "Catalina Fuentes", "Mateo Fuentes", "Celeste González", "Cristobal Hernández", "Duvan Herrera", "Marco Mancilla", "Isabella Manríquez", "Katerine Martinez", "Pascale Meyer", "Maximiliano Morán", "Tomás Moyano", "Josefa Muñoz", "Mateo Muñoz", "Amparo Muñoz", "Ignacio Mura", "Amaro Navea", "Lucas Núñez", "Liz Otárola", "Raúl Páez", "Lucas Pavez", "Agustín Puga", "Laura Ramírez", "Facundo Rojas", "Pedro Rolack", "Verónica Silva", "Emilia Tapia", "Isabella Torres", "Matheo Vargas", "Trinidad Vásquez", "Martina Vega", "Josué Vera", "Simón Villarroel", "Rafael Zúñiga", "Mateo Cornejo", "Maite Villarroel", "Isidora Zamora", "Sergio Oyanedel"],
  "6° Básico": ["Salvador Allende", "Máximo Araya", "Enzo Arias", "Juan Avallay", "Vicente Azócar", "Leandro Berríos", "Domingo Bruna", "Rafaela Cádiz", "Fernanda Carrasco", "Benjamín Carrasco", "Matilde Carter", "Imee Cruz", "Luciano Díaz", "Dante Flores", "Rafaela Fredes", "Pascal Fuentes", "Anaís Gallegos", "Gastón Garay", "Alicia Guerra", "Nelson Herrera", "Maximiliano Ibacache", "Julieta Jélvez", "Renato Lazcano", "Tomás Maldonado", "Pablo Molina", "Lucas Moncada", "Belén Monsalves", "Amalia Oróstica", "Myrna Pérez", "Camilo Ramírez", "Amaro Rojas", "Angel Rojas", "Simona Saravia", "Benjamín Tapia", "Juan Torrejón", "Nara Urtubia", "Josefa Valdés", "Agustina Vargas", "Catalina Vega", "Luciano Vélez", "Luciano Vergara", "Agustín Videla", "Polett Zamora", "Mathias Monges"],
  "7° Básico": ["Jaime Abarca", "Vicente Acevedo", "Franco Avendaño", "RocÍo Ayala", "Facundo Barra", "Máximo Bugueño", "Charlotte Campos", "Isabella Contreras", "Ricardo Donoso", "Ian Flores", "Mayte Gallardo", "Fernanda Huenchulao", "Francisca Infante", "Luciano Iturra", "Patricio Jara", "Gabriel Jara", "Julieta León", "Laura Lobos", "Salma Marcarian", "Amelia Méndez", "Magdalena Miranda", "Rodrigo Montenegro", "Martín Moyano", "Renata Pinto", "Josué Quinchavil", "Julián Ramírez", "Matilda Robledo", "Leonor Rojas", "Simón Rojas", "Lucas Salazar", "Alexandra Salgado", "Valentín Santibáñez", "Cristian Silva", "Emiliano Silva", "Emilia Solís", "Agustín Tello", "Isidora Vásquez", "Antonella Velázquez", "Fernando Videla", "Francisco Videla", "Antonia Villarroel", "Agustina Villegas", "Ronaldo Yáñez"],
  "8° Básico": ["Belén Albornoz", "Emilia Arias", "Emilia Ayala", "Renata Caballero", "Rafael Cabrera", "Isidora Carvajal", "Santiago Cocio", "Cristóbal Contreras", "Julieta Donoso", "Cristóbal Estay", "Johán Figueroa", "Benjamín Fredes", "Isidora Galdámez", "Nahuel Gamboa", "Julieta García", "Monserrat González", "Martín Guzmán", "Dominique Herrera", "Trinidad Higueras", "Benjamín López", "Arturo López", "Fernando Martínez", "Tomas Méndez", "Rafaela Miranda", "Tomas Morales", "Rafaela Muñoz", "Valentina Nuñez", "Paolo Núñez", "Renato Orellana", "Joaquín Pandolfa", "Catalina Papagallo", "Lucas Paredes", "Nicolás Pereira", "Jesús Pinto", "Antonia Reyes", "Ariel Salinas", "Pascal Saravia", "Joaquín Trigo", "Emilia Urbina", "Noelia Varas", "Johann Anabalón"]
};

export const CURSOS = Object.keys(NOMBRES_ESTUDIANTES);

export const HIMNO_ESTRUCTURA = [
  { id: 'h1', title: 'Estrofa 1', lines: ['En aulas de saber y estrategias a crear', 'Estudiantes que florecen listos para avanzar', 'Calidad en cada paso siempre con pasión', 'Con docentes que inspiran guiando el corazón.'] },
  { id: 'h2', title: 'Coro', lines: ['Colegio Claudio Gay...', 'Unidos en verdad', 'Con educación cercana, familiar de calidad.', 'Forjando el futuro con esfuerzo', 'Esfuerzo y dedicación', 'Estudiantes y asistentes somos la gran misión...'] },
  { id: 'h3', title: 'Estrofa 2', lines: ['Aquí la educación es un lazo sin igual', 'La familia y el saber son nuestro ideal', 'Estrategias que nos llevan a grandes triunfos hoy', 'Formamos el mañana con confianza y con amor.'] }
];

export const KARAOKE_ESTRUCTURA = [
  { id: 'k1', title: 'Intro Rapa Nui', lines: ['Hoe tatou ite vaka!!! …Huiiii', 'Aroto i te hetu´u, a au i oho mai ai', 'E koro ko reka ana au i tooku oho ki hiva'] },
  { id: 'k2', title: 'Verso 1', lines: ['Voy navegando, navegando', 'Voy navegando muy feliz', 'Llevo en mi bote muchas frutas', 'Y todo lo que aprendí…'] },
  { id: 'k3', title: 'Verso 2', lines: ['Dejé mi tierra y a mis hermanos', 'Por conocer más de mi país', 'No soy del norte ni del sur', 'Porque yo soy de Rapa Nui'] },
  { id: 'k4', title: 'Puente', lines: ['Tahi rua, toru, ha', 'EEEEE A HE HOI´ EEEE'] }
];

export const MUSICAL_FIGURES = [
  { type: 'Redonda', value: 4, color: '#dc2626' },
  { type: 'Blanca', value: 2, color: '#2563eb' },
  { type: 'Negra', value: 1, color: '#0f172a' },
  { type: 'Corcheas', value: 1, color: '#334155' }
];

// ==========================================
// NIVEL 6° BÁSICO
// Contenidos del curso (ver README de la carpeta):
// figuras de la redonda a la semifusa, silencios, notas en el
// pentagrama (llave de Sol) y compases de 2/4, 4/4 y 6/4.
// ==========================================
export const CURSO_SEXTO = "6° Básico";
export const esSexto = (curso) => curso === CURSO_SEXTO;

// Figuras que el curso lee y toca en los desafíos rítmicos.
export const MUSICAL_FIGURES_6BASICO = [
  { type: 'Redonda', value: 4 },
  { type: 'Blanca', value: 2 },
  { type: 'Negra', value: 1 },
  { type: 'Negra', value: 1 },
  { type: 'Corcheas', value: 1 },
  { type: 'Corcheas', value: 1 },
  { type: 'Semicorcheas', value: 1 },
  { type: 'CorcheaSemis', value: 1 },
  { type: 'SilencioNegra', value: 1 }
];

// Compases trabajados en «La caja del tiempo»
export const COMPASES_6BASICO = [2, 4, 6];

// ==========================================
// UTILIDADES
// ==========================================
export const shuffleArray = (array) => {
    let m = array.length, t, i;
    while (m) {
        i = Math.floor(Math.random() * m--);
        t = array[m]; array[m] = array[i]; array[i] = t;
    }
    return array;
};

// Cantidad de equipos de 4 que se pueden armar en un curso (44 alumnos → 11).
export const TAMANO_EQUIPO = 4;
export const equiposDelCurso = (curso) =>
  Math.ceil((NOMBRES_ESTUDIANTES[curso]?.length || 0) / TAMANO_EQUIPO);

// ==========================================
// MAZO SIN REPETICIÓN
// Entrega elementos de un banco sin repetir hasta agotarlo; recién ahí se
// vuelve a barajar. Lo ya usado se recuerda en este navegador (sobrevive a
// recargar la página), así cada equipo recibe preguntas nuevas.
// `conflictos(item)` devuelve una lista de etiquetas: dos elementos que
// comparten etiqueta no salen en la misma tanda (p. ej. dos tarjetas del
// memorice que podrían confundirse entre sí).
// ==========================================
const leerMazo = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const guardarMazo = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin storage: sólo en memoria */ } };
const mazosEnMemoria = {};

export const sacarDelMazo = (clave, banco, n, conflictos = () => []) => {
  const key = `ccg-mazo:${clave}:${banco.length}`;
  const guardado = mazosEnMemoria[key] || leerMazo(key);
  let restantes = (Array.isArray(guardado) ? guardado : [])
    .filter(i => Number.isInteger(i) && i >= 0 && i < banco.length);
  const elegidos = [];
  const usadas = new Set();

  const tomar = () => {
    for (let k = 0; k < restantes.length && elegidos.length < n;) {
      const i = restantes[k];
      const etiquetas = conflictos(banco[i]) || [];
      if (elegidos.includes(i) || etiquetas.some(e => usadas.has(e))) { k++; continue; }
      elegidos.push(i);
      etiquetas.forEach(e => usadas.add(e));
      restantes.splice(k, 1);
    }
  };

  tomar();
  if (elegidos.length < n) {
    // Se acabó el mazo: lo que quedó sin usar va primero y después se baraja todo de nuevo
    const nuevos = shuffleArray(banco.map((_, i) => i).filter(i => !restantes.includes(i) && !elegidos.includes(i)));
    restantes = [...restantes, ...nuevos];
    tomar();
  }
  mazosEnMemoria[key] = restantes;
  guardarMazo(key, restantes);
  return elegidos.map(i => banco[i]);
};

// Cuántos elementos quedan sin usar en el mazo (para mostrarlo al profe)
export const quedanEnMazo = (clave, banco) => {
  const key = `ccg-mazo:${clave}:${banco.length}`;
  const guardado = mazosEnMemoria[key] || leerMazo(key);
  return Array.isArray(guardado) ? guardado.length : banco.length;
};

// Notas que se leen en llave de Sol. `pos` = posición desde la 1ª línea (Mi = 0).
export const NOTAS_LLAVE_SOL = [
  { pos: -2, nombre: 'DO', lugar: 'línea adicional abajo' },
  { pos: -1, nombre: 'RE', lugar: 'bajo la 1ª línea' },
  { pos: 0, nombre: 'MI', lugar: '1ª línea' },
  { pos: 1, nombre: 'FA', lugar: '1er espacio' },
  { pos: 2, nombre: 'SOL', lugar: '2ª línea' },
  { pos: 3, nombre: 'LA', lugar: '2º espacio' },
  { pos: 4, nombre: 'SI', lugar: '3ª línea' },
  { pos: 5, nombre: 'DO', lugar: '3er espacio' },
  { pos: 6, nombre: 'RE', lugar: '4ª línea' },
  { pos: 7, nombre: 'MI', lugar: '4º espacio' },
  { pos: 8, nombre: 'FA', lugar: '5ª línea' },
  { pos: 9, nombre: 'SOL', lugar: 'sobre la 5ª línea' },
  { pos: 10, nombre: 'LA', lugar: 'línea adicional arriba' }
];
export const NOMBRES_NOTAS = ['DO', 'RE', 'MI', 'FA', 'SOL', 'LA', 'SI'];

export const normalize =(str) => (!str ? "" : str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[¡!¿?.,;:"']/g, "").trim().toUpperCase());

// Arma una secuencia de figuras que suma exactamente `beats` tiempos (un compás).
export const generateBeatSequence = (beats = 4, figures = MUSICAL_FIGURES) => {
  const sequence = [];
  let remaining = beats;
  while (remaining > 0) {
    const options = figures.filter(f => f.value <= remaining);
    const figure = options[Math.floor(Math.random() * options.length)];
    sequence.push(figure);
    remaining -= figure.value;
  }
  return sequence;
};


// ==========================================
// CARGA DEL CURSO
// ==========================================
// Se suscribe a la lista del curso y la siembra la PRIMERA vez que se usa.
//
// Importante: `onValue` puede entregar null por una desconexión momentánea,
// no sólo porque el curso no exista. Sembrar a ciegas en ese caso pisa los
// puntajes reales del curso con ceros. Por eso sólo sembramos cuando nunca
// hemos recibido datos y el servidor confirma que el nodo no está.
export const suscribirEstudiantes = (curso, onStudents) => {
  const path = `cursos/${curso.replace(/ /g, "_").toLowerCase()}/estudiantes`;
  let huboDatos = false;
  let sembrando = false;
  const esperas = [];

  const dejarDeOir = onValue(ref(db, path), (snap) => {
    const data = snap.val();
    if (data) {
      huboDatos = true;
      onStudents(Object.values(data));
      return;
    }
    if (huboDatos || sembrando) return; // ya tuvimos la lista: este null es un glitch, no un curso vacío
    sembrando = true;

    // Leer '.info/connected' una sola vez al abrir casi siempre da `false`
    // (la conexión aún no termina de abrirse), y así el curso nunca se
    // sembraba y la pantalla quedaba en "CARGANDO CURSO...". Ahora se espera
    // a que la conexión esté realmente arriba y recién ahí se confirma con
    // el servidor que el curso no existe antes de crearlo.
    let conectado = false;
    let dejarDeEsperar = null;
    dejarDeEsperar = onValue(ref(db, '.info/connected'), (con) => {
      if (con.val() !== true || conectado) return;
      conectado = true;
      // el callback puede llegar antes de que onValue devuelva su función
      setTimeout(() => dejarDeEsperar && dejarDeEsperar(), 0);
      get(ref(db, path))
        .then((fresco) => {
          if (fresco.exists() || huboDatos) return;
          const inicial = (NOMBRES_ESTUDIANTES[curso] || [])
            .map((n, i) => ({ id: i + 1, name: n, points: 0, played: false }));
          set(ref(db, path), inicial);
          onStudents(inicial);
        })
        .catch(() => { /* sin conexión confiable: no tocar nada */ })
        .finally(() => { sembrando = false; });
    });
    esperas.push(dejarDeEsperar);
  });

  return () => { dejarDeOir(); esperas.forEach(fn => fn()); };
};

// Pone toda la app en pantalla completa. El navegador sólo lo permite dentro
// de un clic (gesto del usuario), por eso se llama desde los botones.
export const pantallaCompleta = () => {
  const el = document.documentElement;
  if (document.fullscreenElement || document.webkitFullscreenElement) return;
  const pedir = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!pedir) return;
  try {
    const p = pedir.call(el);
    if (p && p.catch) p.catch(() => {});
  } catch { /* el navegador lo rechazó: seguimos sin pantalla completa */ }
};
