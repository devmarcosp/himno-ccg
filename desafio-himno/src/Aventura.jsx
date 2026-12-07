import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { ref, onValue, update, remove } from "firebase/database";
import {
  Rocket, Mic2, Brain, LayoutGrid, Drum, Ear, Trophy, Medal, Users,
  Check, X, Lock, Eye, SkipForward, ThumbsUp, ThumbsDown, Sparkles, Music, Swords, Dices
} from 'lucide-react';
import {
  db, NOMBRES_ESTUDIANTES, HIMNO_ESTRUCTURA,
  MUSICAL_FIGURES_6BASICO, COMPASES_6BASICO, esSexto,
  NOTAS_LLAVE_SOL, NOMBRES_NOTAS, sacarDelMazo, quedanEnMazo, equiposDelCurso,
  shuffleArray, generateBeatSequence, suscribirEstudiantes, pantallaCompleta
} from './shared.js';
import { MusicNote, ActionButton, CifraCompas, Pentagrama } from './components.jsx';

// ==========================================
// 1. CONFIGURACIÓN DEL JUEGO
// ==========================================
// Modo VS: Equipo 1 contra Equipo 2. La ruleta sortea los dos equipos y
// después, juego por juego, qué etapa se juega. Cada equipo juega la misma
// etapa con contenido nuevo; LA MEMORIA se juega en un solo tablero por turnos.
// Los puntajes se muestran recién al final de la partida.
const TEAM_SIZE = 4;              // equipos de 4
const MEMORICE_PARES = 8;         // 8 pares = 16 cartas (grilla 4x4), tablero compartido
const RITMO_COMPASES = 3;
const QUIZ_PREGUNTAS = 4;
const OIDO_RONDAS = 6;

const ETAPAS = [
  {
    id: 'voz', nombre: 'LA VOZ', subtitulo: 'Canten el himno', icon: Mic2,
    bg: 'bg-red-600', border: 'border-red-900', soft: 'bg-red-100', text: 'text-red-600',
    instruccion: 'El equipo canta una parte del himno. En la pantalla faltan palabras: hay que cantarlas de memoria. El profe marca cada palabra con ✓ o ✗.'
  },
  {
    id: 'saber', nombre: 'EL SABER', subtitulo: 'Cuestionario musical', icon: Brain,
    bg: 'bg-indigo-600', border: 'border-indigo-900', soft: 'bg-indigo-100', text: 'text-indigo-600',
    instruccion: 'Cuatro preguntas sobre los parámetros del sonido: duración, altura, timbre e intensidad. El equipo conversa y elige una alternativa.'
  },
  {
    id: 'memoria', nombre: 'LA MEMORIA', subtitulo: 'Memorice musical', icon: LayoutGrid,
    bg: 'bg-amber-500', border: 'border-amber-700', soft: 'bg-amber-100', text: 'text-amber-600',
    instruccion: 'Un solo tablero para los dos equipos. Por turnos, cada equipo da vuelta dos cartas: si forman par, ganan el par y siguen jugando; si no, el turno pasa al otro equipo.'
  },
  {
    id: 'ritmo', nombre: 'EL RITMO', subtitulo: 'Eco rítmico', icon: Drum,
    bg: 'bg-emerald-600', border: 'border-emerald-900', soft: 'bg-emerald-100', text: 'text-emerald-600',
    instruccion: 'Tres compases de 4/4 en pantalla. El equipo los lee y los toca con palmas, uno por uno. El profe valida cada compás.'
  },
  {
    id: 'oido', nombre: 'EL OÍDO', subtitulo: '¿Agudo o grave?', icon: Ear,
    bg: 'bg-sky-600', border: 'border-sky-900', soft: 'bg-sky-100', text: 'text-sky-600',
    instruccion: 'Aparecen seis sonidos. El equipo decide rápido si cada uno es AGUDO o GRAVE.'
  }
];

// 6° Básico: mismas 5 etapas, nivel del curso.
// · EL RITMO usa 4 compases (como el «Festival rítmico») en 2/4, 4/4 o 6/4.
// · EL OÍDO pasa a ser EL PENTAGRAMA: leer notas en llave de Sol.
const RITMO_COMPASES_6BASICO = 4;
const PENTAGRAMA_RONDAS = 6;

const ETAPAS_6BASICO = ETAPAS.map(e => {
  if (e.id === 'saber') return {
    ...e, subtitulo: 'Lenguaje musical',
    instruccion: 'Cuatro preguntas de 6° básico: figuras y su valor, compases, pentagrama, elementos de la música y emociones. El equipo conversa y elige una de cuatro alternativas.'
  };
  if (e.id === 'memoria') return {
    ...e,
    instruccion: 'Un solo tablero para los dos equipos: den vuelta un CONCEPTO y busquen su SIGNIFICADO. Si aciertan, ganan el par y siguen; si se equivocan, juega el otro equipo.'
  };
  if (e.id === 'ritmo') return {
    ...e, subtitulo: 'Festival rítmico',
    instruccion: 'Cuatro compases en pantalla, con su cifra (2/4, 4/4 o 6/4). Un integrante marca el pulso y el resto lee y toca cada compás con palmas. Atención a los silencios. El profe valida cada compás.'
  };
  if (e.id === 'oido') return {
    ...e, nombre: 'EL PENTAGRAMA', subtitulo: 'Lectura de notas', icon: Music,
    instruccion: 'Aparece una nota en el pentagrama con llave de Sol. El equipo la lee y elige su nombre entre cuatro alternativas. ¡Recuerden que el Sol va en la 2ª línea!'
  };
  return e;
});

const etapasDelCurso = (curso) => (esSexto(curso) ? ETAPAS_6BASICO : ETAPAS);

// ==========================================
// 2. BANCOS DE CONTENIDO
//    (provisorios: después se amplían y se generan al azar)
// ==========================================
const QUIZ_BANK = [
  { param: 'Duración', question: '¿Cuántos tiempos dura una figura REDONDA?', options: ['1 tiempo', '2 tiempos', '4 tiempos'], correct: 2 },
  { param: 'Duración', question: '¿Qué figura dura la mitad de una BLANCA?', options: ['La negra', 'La redonda', 'La corchea'], correct: 0 },
  { param: 'Duración', question: '¿Cuántas corcheas caben en el tiempo de una NEGRA?', options: ['4 corcheas', '2 corcheas', '3 corcheas'], correct: 1 },
  { param: 'Duración', question: '¿Cuántos tiempos caben en un compás de 4/4?', options: ['3 tiempos', '4 tiempos', '2 tiempos'], correct: 1 },
  { param: 'Altura', question: '¿Qué significa que un sonido sea AGUDO?', options: ['Que suena muy fuerte', 'Que suena alto o fino', 'Que dura mucho rato'], correct: 1 },
  { param: 'Altura', question: '¿Cuál de estos instrumentos suena más GRAVE?', options: ['El triángulo', 'La flauta', 'El bombo'], correct: 2 },
  { param: 'Altura', question: '¿Qué parámetro del sonido nos dice si una nota es más alta o más baja?', options: ['La altura', 'La intensidad', 'El timbre'], correct: 0 },
  { param: 'Timbre', question: 'El TIMBRE de un sonido es...', options: ['la velocidad del sonido', 'el color del sonido, lo que nos dice quién suena', 'cuánto dura el sonido'], correct: 1 },
  { param: 'Timbre', question: 'Si escuchamos la misma melodía en guitarra y después en flauta, ¿qué parámetro cambió?', options: ['La duración', 'La altura', 'El timbre'], correct: 2 },
  { param: 'Timbre', question: '¿A qué familia de instrumentos pertenece el violín?', options: ['Viento', 'Percusión', 'Cuerdas'], correct: 2 },
  { param: 'Intensidad', question: '¿Qué nos indica la palabra FORTE en una partitura?', options: ['Tocar suave', 'Tocar fuerte', 'Tocar rápido'], correct: 1 },
  { param: 'Intensidad', question: 'La INTENSIDAD del sonido se refiere a...', options: ['si es fuerte o suave', 'si es agudo o grave', 'si es rápido o lento'], correct: 0 },
  { param: 'Tempo', question: 'Si una canción empieza a sonar más rápido, ¿qué elemento está cambiando?', options: ['El timbre', 'El tempo', 'La altura'], correct: 1 },
  { param: 'Pulso', question: 'El PULSO de una canción es...', options: ['el latido constante, como el corazón', 'el instrumento que suena más fuerte', 'la letra de la canción'], correct: 0 }
];

const QUIZ_BANK_1BASICO = [
  { param: 'Altura', question: '¿Cuál de los dos suena más GRAVE?', options: ['🐘 El elefante', '🐦 El pajarito'], correct: 0 },
  { param: 'Altura', question: '¿Cuál de los dos suena más AGUDO?', options: ['🐭 El ratoncito', '🦁 El león'], correct: 0 },
  { param: 'Altura', question: '¿Cuál suena más agudo?', options: ['🔔 Una campanita', '🪘 Un bombo grande'], correct: 0 },
  { param: 'Intensidad', question: '¿Cuál de los dos suena más FUERTE?', options: ['🤫 Un susurro', '🥁 Un tambor'], correct: 1 },
  { param: 'Intensidad', question: '¿Cuál de los dos suena más SUAVE?', options: ['🌧️ La lluvia suave', '⛈️ Un trueno'], correct: 0 },
  { param: 'Duración', question: '¿Cuál sonido dura MÁS tiempo?', options: ['👏 Una palmada', '🔔 Una campana grande'], correct: 1 },
  { param: 'Duración', question: 'Si el ritmo es LENTO, ¿cómo caminamos?', options: ['🐢 Despacito', '🐇 Muy rápido'], correct: 0 },
  { param: 'Tempo', question: '¿Cuál animal se mueve con un ritmo RÁPIDO?', options: ['🐇 El conejo', '🐌 El caracol'], correct: 0 },
  { param: 'Timbre', question: '¿Cómo hacemos sonar un tambor?', options: ['🥁 Golpeándolo', '🎻 Frotándolo con un arco'], correct: 0 },
  { param: 'Timbre', question: 'Escuchamos un sonido y sabemos que es una guitarra. Eso es...', options: ['el timbre, el color del sonido', 'el volumen del sonido'], correct: 0 }
];

const QUIZ_BANK_6BASICO = [
  { param: 'Figuras', question: '¿Cuántas semicorcheas caben en el tiempo de una NEGRA?', options: ['2', '4', '8', '16'], correct: 1 },
  { param: 'Figuras', question: 'Si la redonda vale 4 tiempos, ¿cuánto vale la FUSA?', options: ['½ tiempo', '¼ de tiempo', '⅛ de tiempo', '1/16 de tiempo'], correct: 2 },
  { param: 'Figuras', question: '¿Cuál es la figura más CORTA que conocimos?', options: ['La corchea', 'La fusa', 'La semicorchea', 'La semifusa'], correct: 3 },
  { param: 'Figuras', question: '¿Cuántas corcheas equivalen a una BLANCA?', options: ['2', '3', '4', '8'], correct: 2 },
  { param: 'Figuras', question: '¿Cuánto dura un SILENCIO de negra?', options: ['Nada, se salta', '1 tiempo', '2 tiempos', '½ tiempo'], correct: 1 },
  { param: 'Compás', question: '¿Cuántos tiempos caben en un compás de 6/4?', options: ['4 tiempos', '6 tiempos', '3 tiempos', '2 tiempos'], correct: 1 },
  { param: 'Compás', question: '¿Qué combinación completa un compás de 2/4?', options: ['Una redonda', 'Una blanca y una negra', 'Dos negras', 'Tres negras'], correct: 2 },
  { param: 'Compás', question: 'En un compás de 4/4 hay una blanca y una negra. ¿Qué falta para completarlo?', options: ['Una negra', 'Una blanca', 'Una corchea', 'Nada, está completo'], correct: 0 },
  { param: 'Compás', question: 'Una redonda + una blanca suman 6 tiempos. ¿En qué compás caben exactas?', options: ['2/4', '4/4', '6/4', '3/4'], correct: 2 },
  { param: 'Compás', question: '¿Qué indica el número de ARRIBA en la cifra de compás?', options: ['La velocidad', 'Cuántos tiempos hay en cada compás', 'Qué tan fuerte se toca', 'Cuántas notas hay en la canción'], correct: 1 },
  { param: 'Pentagrama', question: 'Con llave de Sol, ¿qué nota va en la 2ª línea?', options: ['Mi', 'Sol', 'La', 'Si'], correct: 1 },
  { param: 'Pentagrama', question: 'Con llave de Sol, ¿qué notas van en los espacios (de abajo hacia arriba)?', options: ['Mi – Sol – Si – Re', 'Do – Re – Mi – Fa', 'Fa – La – Do – Mi', 'Sol – La – Si – Do'], correct: 2 },
  { param: 'Pentagrama', question: '¿Cuál es el orden correcto de la escala de Do?', options: ['Do Re Mi Fa Sol La Si', 'Do Mi Sol Si Re Fa La', 'Do Re Fa Mi Sol Si La', 'Do Si La Sol Fa Mi Re'], correct: 0 },
  { param: 'Pentagrama', question: '¿Para qué se usa la llave de FA?', options: ['Para los sonidos agudos', 'Para los sonidos graves', 'Para escribir silencios', 'Para marcar el tempo'], correct: 1 },
  { param: 'Pulso', question: '¿Para qué sirve un METRÓNOMO?', options: ['Para afinar la guitarra', 'Para marcar un pulso constante', 'Para subir el volumen', 'Para escribir notas'], correct: 1 },
  { param: 'Pulso', question: '¿Cuál es la diferencia entre PULSO y RITMO?', options: ['Son lo mismo', 'El pulso es constante; el ritmo combina duraciones', 'El ritmo es constante; el pulso cambia', 'El pulso es la letra de la canción'], correct: 1 },
  { param: 'Elementos', question: '¿Qué elemento de la música describe si un sonido es AGUDO o GRAVE?', options: ['La intensidad', 'La duración', 'La altura', 'El compás'], correct: 2 },
  { param: 'Elementos', question: 'Si una canción pasa de PIANO a FORTE, ¿qué elemento cambió?', options: ['La altura', 'La intensidad', 'El compás', 'El timbre'], correct: 1 },
  { param: 'Emociones', question: 'Tempo lento, notas graves y sonido suave. ¿Qué emoción transmite probablemente?', options: ['Euforia', 'Enojo', 'Calma o tristeza', 'Sorpresa'], correct: 2 },
  { param: 'Emociones', question: 'Tempo rápido, notas agudas y sonido fuerte. ¿Qué emoción transmite probablemente?', options: ['Alegría o energía', 'Sueño', 'Tristeza', 'Miedo tranquilo'], correct: 0 },
  { param: 'Ensamble', question: '¿Qué es un OSTINATO?', options: ['Un solo improvisado', 'Un patrón que se repite una y otra vez', 'Un silencio largo', 'El final de una canción'], correct: 1 },
  { param: 'Ensamble', question: 'Una improvisación en ensamble debe tener...', options: ['Sólo un inicio', 'Inicio, desarrollo y cierre', 'Sólo instrumentos de cuerda', 'Letra en inglés'], correct: 1 },
  { param: 'Ensamble', question: 'En el Festival rítmico, ¿cuál es el orden de trabajo del equipo?', options: ['Presentar → Elegir → Ensayar → Ordenar', 'Elegir → Ordenar → Ensayar → Presentar', 'Ensayar → Presentar → Elegir → Ordenar', 'Ordenar → Presentar → Elegir → Ensayar'], correct: 1 },
  { param: 'Figuras', question: '¿Cuántas fusas caben en una CORCHEA?', options: ['2', '4', '8', '16'], correct: 1 },
  { param: 'Figuras', question: '¿Cuántas negras equivalen a una REDONDA?', options: ['2', '3', '4', '6'], correct: 2 },
  { param: 'Figuras', question: '¿Qué figura vale ¼ de tiempo?', options: ['Corchea', 'Semicorchea', 'Fusa', 'Blanca'], correct: 1 },
  { param: 'Figuras', question: '¿Qué figura tiene la cabeza hueca (blanca) y plica?', options: ['Negra', 'Redonda', 'Blanca', 'Corchea'], correct: 2 },
  { param: 'Figuras', question: '¿Cuántos corchetes (banderitas) tiene una SEMICORCHEA?', options: ['1', '2', '3', '4'], correct: 1 },
  { param: 'Figuras', question: '¿Qué silencio dura 4 tiempos?', options: ['Silencio de negra', 'Silencio de blanca', 'Silencio de redonda', 'Silencio de corchea'], correct: 2 },
  { param: 'Compás', question: 'En un compás de 6/4, ¿cuántas BLANCAS lo completan?', options: ['2', '3', '4', '6'], correct: 1 },
  { param: 'Compás', question: 'En 2/4 ya hay una negra. ¿Qué falta para completarlo?', options: ['Una blanca', 'Dos corcheas', 'Una redonda', 'Tres negras'], correct: 1 },
  { param: 'Compás', question: '¿Qué separa un compás del siguiente?', options: ['La llave de Sol', 'La barra de compás', 'El silencio', 'La plica'], correct: 1 },
  { param: 'Compás', question: '¿Cuál de estos compases tiene MÁS tiempos?', options: ['2/4', '4/4', '6/4', 'Todos tienen los mismos'], correct: 2 },
  { param: 'Compás', question: 'En 4/4: negra + negra + ___ = 4 tiempos', options: ['Una blanca', 'Una redonda', 'Una corchea', 'Un silencio de corchea'], correct: 0 },
  { param: 'Pentagrama', question: 'Con llave de Sol, ¿qué nota va en la 1ª línea?', options: ['Do', 'Mi', 'Fa', 'Sol'], correct: 1 },
  { param: 'Pentagrama', question: 'Con llave de Sol, ¿qué nota va en el 3er espacio?', options: ['La', 'Si', 'Do', 'Re'], correct: 2 },
  { param: 'Pentagrama', question: '¿Cuántas líneas tiene el pentagrama?', options: ['4', '5', '6', '7'], correct: 1 },
  { param: 'Pentagrama', question: 'En la escala de Do, ¿qué nota viene después de MI?', options: ['Re', 'Sol', 'Fa', 'La'], correct: 2 },
  { param: 'Pentagrama', question: 'Mientras más ARRIBA está una nota en el pentagrama...', options: ['más fuerte suena', 'más aguda suena', 'más tiempo dura', 'más grave suena'], correct: 1 },
  { param: 'Elementos', question: 'La misma melodía suena en flauta y luego en guitarra. ¿Qué cambió?', options: ['La altura', 'El timbre', 'El pulso', 'El compás'], correct: 1 },
  { param: 'Elementos', question: '¿Qué significa CRESCENDO?', options: ['Ir bajando la velocidad', 'Ir subiendo la intensidad', 'Repetir desde el inicio', 'Tocar más agudo'], correct: 1 },
  { param: 'Elementos', question: '¿Qué significa PIANO (p) escrito en una partitura?', options: ['Tocar el piano', 'Tocar suave', 'Tocar rápido', 'Tocar fuerte'], correct: 1 },
  { param: 'Tempo', question: 'Si una canción se vuelve más rápida, ¿qué elemento cambia?', options: ['La intensidad', 'El timbre', 'El tempo', 'La altura'], correct: 2 },
  { param: 'Emociones', question: 'La música de suspenso en una película suele usar...', options: ['tempo rápido y alegre', 'sonidos graves y silencios', 'sólo notas agudas y forte', 'un ritmo de cumpleaños'], correct: 1 },
  { param: 'Ensamble', question: 'En un ensamble, ¿qué rol mantiene el pulso para todos?', options: ['El solista', 'El que marca el pulso', 'El representante', 'El público'], correct: 1 },
  { param: 'Ensamble', question: 'En la rúbrica de improvisación, ¿qué se pide en la ESTRUCTURA?', options: ['Que tenga inicio, desarrollo y cierre', 'Que sea muy larga', 'Que use un solo instrumento', 'Que se toque siempre fuerte'], correct: 0 },
  { param: 'Figuras', question: '¿Cuál de estas figuras dura MÁS?', options: ['Corchea', 'Negra', 'Semicorchea', 'Fusa'], correct: 1 },
  { param: 'Compás', question: '¿Cuántas semicorcheas llenan un compás de 2/4?', options: ['4', '6', '8', '16'], correct: 2 },
  { param: 'Pentagrama', question: 'Con llave de Sol, ¿qué nota va en la 5ª línea (la de más arriba)?', options: ['Mi', 'Fa', 'Sol', 'Re'], correct: 1 },
  { param: 'Elementos', question: 'Un tambor y una flauta tocan la misma nota. ¿Qué los diferencia?', options: ['La altura', 'El timbre', 'El compás', 'La duración'], correct: 1 }
];

// Memorice 6° básico: CONCEPTO ↔ SIGNIFICADO.
// Cada significado calza con UN solo concepto. `c` = etiquetas de conflicto:
// dos pares con la misma etiqueta nunca salen en el mismo tablero, para que
// no haya dos respuestas posibles (ej. «Vale 2 tiempos» y «Calla 2 tiempos»).
// 71 pares · 6 por tablero → alcanza para 11 equipos sin repetir.
const C = (text, emoji) => ({ text, emoji });
const PAR = (id, a, b, c = []) => ({ id, a, b, c });
const MEMORICE_BANK_6BASICO = [
  // Figuras y su valor
  PAR('f-redonda', { figure: 'Redonda' }, C('Vale 4 tiempos', '4️⃣'), ['v4']),
  PAR('f-blanca', { figure: 'Blanca' }, C('Vale 2 tiempos', '2️⃣'), ['v2']),
  PAR('f-negra', { figure: 'Negra' }, C('Vale 1 tiempo', '1️⃣'), ['v1']),
  PAR('f-corchea', { figure: 'Corchea' }, C('Vale ½ tiempo', '½'), ['v12']),
  PAR('f-semicorchea', { figure: 'Semicorchea' }, C('Vale ¼ de tiempo', '¼'), ['v14']),
  PAR('f-fusa', { figure: 'Fusa' }, C('Vale ⅛ de tiempo', '⅛'), ['v18']),
  PAR('f-semifusa', { figure: 'Semifusa' }, C('Vale 1/16 de tiempo', '💨'), ['v116']),
  // Silencios
  PAR('s-redonda', C('SILENCIO DE REDONDA'), C('Calla 4 tiempos', '🤫'), ['v4']),
  PAR('s-blanca', C('SILENCIO DE BLANCA'), C('Calla 2 tiempos', '🤫'), ['v2']),
  PAR('s-negra', { figure: 'SilencioNegra' }, C('Calla 1 tiempo', '🤫'), ['v1']),
  PAR('s-corchea', C('SILENCIO DE CORCHEA'), C('Calla ½ tiempo', '🤫'), ['v12']),
  PAR('s-semicorchea', C('SILENCIO DE SEMICORCHEA'), C('Calla ¼ de tiempo', '🤫'), ['v14']),
  // Equivalencias
  PAR('e-neg-red', C('NEGRAS QUE CABEN EN UNA REDONDA'), C('4 negras', '🟰')),
  PAR('e-bla-red', C('BLANCAS QUE CABEN EN UNA REDONDA'), C('2 blancas', '🟰')),
  PAR('e-neg-bla', C('NEGRAS QUE CABEN EN UNA BLANCA'), C('2 negras', '🟰')),
  PAR('e-cor-neg', C('CORCHEAS QUE CABEN EN UNA NEGRA'), C('2 corcheas', '🟰')),
  PAR('e-semi-neg', { figure: 'Semicorcheas' }, C('4 semicorcheas = 1 tiempo', '🟰')),
  PAR('e-cor-bla', C('CORCHEAS QUE CABEN EN UNA BLANCA'), C('4 corcheas', '🟰')),
  PAR('e-fus-cor', C('FUSAS QUE CABEN EN UNA CORCHEA'), C('4 fusas', '🟰')),
  // Compás
  PAR('c-24', C('COMPÁS 2/4'), C('2 negras llenan el compás', '📏')),
  PAR('c-44', C('COMPÁS 4/4'), C('4 negras llenan el compás', '📏')),
  PAR('c-64', C('COMPÁS 6/4'), C('6 negras llenan el compás', '📏')),
  PAR('c-arriba', C('NÚMERO DE ARRIBA DE LA CIFRA'), C('Cuántos tiempos tiene cada compás', '🔢')),
  PAR('c-abajo', C('NÚMERO DE ABAJO (el 4)'), C('La negra es la unidad de tiempo', '🔢')),
  PAR('c-barra', C('BARRA DE COMPÁS'), C('Separa un compás del siguiente', '┃')),
  PAR('c-final', C('DOBLE BARRA FINAL'), C('Marca el final de la obra', '🏁')),
  // Notas en el pentagrama (redonda en llave de Sol) · 13 pares
  ...NOTAS_LLAVE_SOL.map(n => PAR(`n${n.pos}`, { staff: n.pos }, C(n.nombre, '🎵'), [`n${n.nombre}`])),
  // Pentagrama
  PAR('p-penta', C('PENTAGRAMA'), C('5 líneas y 4 espacios', '〰️')),
  PAR('p-sol', C('LLAVE DE SOL'), C('Indica que en la 2ª línea va Sol', '🎼'), ['nSOL']),
  PAR('p-fa', C('LLAVE DE FA'), C('Se usa para leer los sonidos más graves', '🎼'), ['grave']),
  PAR('p-adicional', C('LÍNEA ADICIONAL'), C('Alarga el pentagrama hacia arriba o abajo', '➕')),
  PAR('p-escala', C('ESCALA DE DO'), C('Do Re Mi Fa Sol La Si Do', '🪜')),
  PAR('p-espacios', C('NOTAS DE LOS ESPACIOS'), C('Fa – La – Do – Mi', '⬜')),
  PAR('p-lineas', C('NOTAS DE LAS LÍNEAS'), C('Mi – Sol – Si – Re – Fa', '➖')),
  // Elementos de la música
  PAR('el-altura', C('ALTURA'), C('Si un sonido es agudo o grave', '↕️'), ['grave']),
  PAR('el-intensidad', C('INTENSIDAD'), C('Si un sonido es fuerte o suave', '🔊'), ['fuerte', 'suave']),
  PAR('el-duracion', C('DURACIÓN'), C('Si un sonido es largo o corto', '⏳')),
  PAR('el-pulso', C('PULSO'), C('Latido constante de la música', '❤️'), ['pulso']),
  PAR('el-compas', C('COMPÁS'), C('Agrupa los pulsos en partes iguales', '📦')),
  PAR('el-tempo', C('TEMPO'), C('La velocidad de la música', '🏃'), ['rapido', 'lento']),
  PAR('el-timbre', C('TIMBRE'), C('El color del sonido: quién suena', '🎨')),
  // Matices
  PAR('m-forte', C('FORTE (f)'), C('Fuerte', '📢'), ['fuerte']),
  PAR('m-piano', C('PIANO (p)'), C('Suave', '🪶'), ['suave']),
  PAR('m-ff', C('FORTISSIMO (ff)'), C('Muy fuerte', '📢'), ['fuerte']),
  PAR('m-pp', C('PIANISSIMO (pp)'), C('Muy suave', '🪶'), ['suave']),
  PAR('m-cresc', C('CRESCENDO'), C('Subir la intensidad poco a poco', '📈')),
  PAR('m-dim', C('DIMINUENDO'), C('Bajar la intensidad poco a poco', '📉')),
  // Tempo
  PAR('t-allegro', C('ALLEGRO'), C('Rápido y alegre', '🐇'), ['rapido']),
  PAR('t-adagio', C('ADAGIO'), C('Lento y tranquilo', '🐢'), ['lento']),
  PAR('t-accel', C('ACCELERANDO'), C('Ir apurando la velocidad', '⏩')),
  PAR('t-rit', C('RITARDANDO'), C('Ir frenando la velocidad', '⏪')),
  // Música y emociones
  PAR('emo-triste', C('TEMPO LENTO + GRAVE + SUAVE'), C('Calma o tristeza', '😌'), ['lento']),
  PAR('emo-alegre', C('TEMPO RÁPIDO + AGUDO + FORTE'), C('Euforia o energía', '🤩'), ['rapido']),
  // Ensamble e improvisación
  PAR('ens-ostinato', C('OSTINATO'), C('Patrón que se repite una y otra vez', '🔁')),
  PAR('ens-improvisar', C('IMPROVISAR'), C('Crear música en el momento', '💡')),
  PAR('ens-estructura', C('ESTRUCTURA DE UNA IMPROVISACIÓN'), C('Inicio · desarrollo · cierre', '🎬')),
  PAR('ens-ensamble', C('ENSAMBLE'), C('Grupo que toca en conjunto', '👥')),
  PAR('ens-metronomo', C('METRÓNOMO'), C('Aparato que marca el pulso', '⏱️'), ['pulso']),
  PAR('ens-unisono', C('UNÍSONO'), C('Todos tocan lo mismo a la vez', '🤝')),
  PAR('ens-solista', C('SOLISTA'), C('Toca o canta solo frente al grupo', '🎤'))
];

const MEMORICE_BANK = [
  { id: 'redonda', a: { figure: 'Redonda' }, b: { emoji: '4️⃣', text: '4 tiempos' } },
  { id: 'blanca', a: { figure: 'Blanca' }, b: { emoji: '2️⃣', text: '2 tiempos' } },
  { id: 'negra', a: { figure: 'Negra' }, b: { emoji: '1️⃣', text: '1 tiempo' } },
  { id: 'corcheas', a: { figure: 'Corcheas' }, b: { emoji: '➗', text: 'Media tiempo cada una' } },
  { id: 'agudo', a: { text: 'AGUDO' }, b: { emoji: '🐦', text: 'Pajarito' } },
  { id: 'grave', a: { text: 'GRAVE' }, b: { emoji: '🐘', text: 'Elefante' } },
  { id: 'forte', a: { text: 'FORTE' }, b: { emoji: '🔊', text: 'Fuerte' } },
  { id: 'piano', a: { text: 'PIANO' }, b: { emoji: '🔈', text: 'Suave' } },
  { id: 'timbre', a: { text: 'TIMBRE' }, b: { emoji: '🎨', text: 'El color del sonido' } },
  { id: 'pulso', a: { text: 'PULSO' }, b: { emoji: '❤️', text: 'Latido constante' } },
  { id: 'tempo', a: { text: 'TEMPO' }, b: { emoji: '🏃', text: 'La velocidad' } },
  { id: 'cuerdas', a: { text: 'CUERDAS FROTADAS' }, b: { emoji: '🎻', text: 'Violín' } }
];

const MEMORICE_BANK_1BASICO = [
  { id: 'fuerte', a: { text: 'FUERTE' }, b: { emoji: '🥁', text: 'Tambor' } },
  { id: 'suave', a: { text: 'SUAVE' }, b: { emoji: '🤫', text: 'Susurro' } },
  { id: 'agudo', a: { text: 'AGUDO' }, b: { emoji: '🐦', text: 'Pajarito' } },
  { id: 'grave', a: { text: 'GRAVE' }, b: { emoji: '🐘', text: 'Elefante' } },
  { id: 'rapido', a: { text: 'RÁPIDO' }, b: { emoji: '🐇', text: 'Conejo' } },
  { id: 'lento', a: { text: 'LENTO' }, b: { emoji: '🐢', text: 'Tortuga' } },
  { id: 'largo', a: { text: 'SONIDO LARGO' }, b: { emoji: '🔔', text: 'Campana' } },
  { id: 'corto', a: { text: 'SONIDO CORTO' }, b: { emoji: '👏', text: 'Palmada' } }
];

const OIDO_ITEMS = [
  { emoji: '🐘', label: 'Elefante', altura: 'grave' },
  { emoji: '🐦', label: 'Pajarito', altura: 'agudo' },
  { emoji: '🥁', label: 'Bombo', altura: 'grave' },
  { emoji: '🔔', label: 'Campanita', altura: 'agudo' },
  { emoji: '🎻', label: 'Violín', altura: 'agudo' },
  { emoji: '🎸', label: 'Bajo eléctrico', altura: 'grave' },
  { emoji: '🐭', label: 'Ratoncito', altura: 'agudo' },
  { emoji: '🦁', label: 'Rugido de león', altura: 'grave' },
  { emoji: '🦗', label: 'Grillo', altura: 'agudo' },
  { emoji: '⛈️', label: 'Trueno', altura: 'grave' },
  { emoji: '🎺', label: 'Trompeta', altura: 'agudo' },
  { emoji: '🚢', label: 'Bocina de barco', altura: 'grave' }
];

// ==========================================
// 3. UTILIDADES DEL JUEGO
// ==========================================
const porcentaje = (aciertos, total) => (total > 0 ? Math.round((aciertos / total) * 100) : 0);

const EQUIPO_UI = [
  { nombre: 'EQUIPO 1', bg: 'bg-rose-600', border: 'border-rose-900', soft: 'bg-rose-50', text: 'text-rose-600', chip: 'bg-rose-100 text-rose-700', ring: 'ring-rose-500' },
  { nombre: 'EQUIPO 2', bg: 'bg-violet-600', border: 'border-violet-900', soft: 'bg-violet-50', text: 'text-violet-600', chip: 'bg-violet-100 text-violet-700', ring: 'ring-violet-500' }
];

// Una etapa está completa cuando los dos equipos tienen puntaje en ella
const etapaCompleta = (puntajes, id) => (puntajes[id] || []).filter(v => typeof v === 'number').length === 2;

// Primera palabra oculta que el profe todavía no ha validado
const palabraPendiente = (lineas) => {
  if (!lineas) return "";
  for (const linea of lineas) {
    for (const w of linea) {
      if (w.isHidden && !w.isRevealed) return w.text;
    }
  }
  return "";
};

const contarOcultas = (lineas) => {
  let total = 0, revisadas = 0, correctas = 0;
  (lineas || []).forEach(l => l.forEach(w => {
    if (w.isHidden) {
      total++;
      if (w.isRevealed) { revisadas++; if (w.status === 'correct') correctas++; }
    }
  }));
  return { total, revisadas, correctas };
};

// ==========================================
// 4. PIEZAS DE UI
// ==========================================
// Recorrido de juegos: sólo muestra cuáles ya se jugaron (sin puntajes)
const EtapaRuta = ({ etapas, etapaIdx, puntajes, fase }) => (
  <div className="bg-white rounded-3rem shadow-2xl border border-slate-100 p-6 flex flex-wrap items-center justify-center gap-3">
    {etapas.map((etapa, idx) => {
      const I = etapa.icon;
      const lista = etapaCompleta(puntajes, etapa.id);
      const activa = idx === etapaIdx && ['etapa_intro', 'etapa_activa', 'turno_fin'].includes(fase);
      return (
        <div
          key={etapa.id}
          className={`flex items-center gap-3 px-5 py-3 rounded-full border-b-4 transition-all ${
            activa ? `${etapa.bg} ${etapa.border} text-white scale-110 shadow-xl`
            : lista ? 'bg-slate-900 border-slate-950 text-white'
            : 'bg-slate-100 border-slate-200 text-slate-400'
          }`}
        >
          {lista ? <Check size={20} /> : activa ? <I size={20} /> : <Lock size={16} />}
          <span className="font-black uppercase italic text-xs tracking-tight hidden sm:inline">{etapa.nombre}</span>
        </div>
      );
    })}
  </div>
);

// Marcador de equipos (nombres y turno; nunca puntajes durante la partida)
const MarcadorVS = ({ equipos, activo }) => (
  <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-4">
    {[0, 1].map(t => {
      const ui = EQUIPO_UI[t];
      const enTurno = activo === t;
      const miembros = equipos[t] || [];
      const card = (
        <div key={t} className={`rounded-3xl p-5 border-b-8 transition-all ${
          enTurno ? `${ui.bg} ${ui.border} text-white scale-[1.03] shadow-2xl` : miembros.length ? `bg-white border-slate-200 ${ui.text} shadow-lg` : 'bg-slate-100 border-slate-200 text-slate-300'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <span className="font-black uppercase italic text-lg">{ui.nombre}</span>
            {enTurno && <span className="bg-white/25 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest animate-pulse">Su turno</span>}
          </div>
          <p className={`text-xs font-black uppercase leading-snug ${enTurno ? 'text-white/90' : 'text-slate-500'}`}>
            {miembros.length ? miembros.map(s => s.name).join(' · ') : 'Por sortear'}
          </p>
        </div>
      );
      return t === 0 ? card : [
        <div key="vs" className="flex items-center justify-center font-black italic text-3xl text-slate-300">VS</div>,
        card
      ];
    })}
  </div>
);

// Le muestra al profe si el banco alcanza para todas las partidas del curso
const BancoAlcance = ({ partidas, items }) => (
  <div className="flex flex-wrap justify-center gap-3 mb-10">
    {items.map(it => {
      const alcanza = Math.floor(it.total / it.porPartida);
      return (
        <div key={it.nombre} className={`px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-wide ${alcanza >= partidas ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
          {it.total} {it.nombre} · alcanza para {alcanza} de {partidas} partidas · {it.quedan} sin usar
        </div>
      );
    })}
  </div>
);

// Colores para mostrar qué cartas forman cada par ya encontrado
const COLORES_PAR = [
  'bg-rose-500', 'bg-sky-500', 'bg-emerald-500', 'bg-amber-500',
  'bg-violet-500', 'bg-orange-500', 'bg-teal-500', 'bg-fuchsia-500'
];

const CaraCarta = ({ cara }) => {
  if (cara.staff !== undefined) return <Pentagrama pos={cara.staff} figura="redonda" className="w-full" />;
  if (cara.figure) return <MusicNote type={cara.figure} color="#0f172a" />;
  return (
    <div className="text-center leading-tight">
      {cara.emoji && <div className="text-3xl sm:text-4xl mb-1">{cara.emoji}</div>}
      <div className="font-black uppercase italic text-slate-900 text-[11px] sm:text-sm">{cara.text}</div>
    </div>
  );
};

// ==========================================
// 5. VISTA PROYECTOR: AVENTURA MUSICAL · VS
// ==========================================
export const AventuraDisplay = ({ curso, onJuegoActivo }) => {
  const [students, setStudents] = useState([]);
  const [fase, setFase] = useState('lobby');
  // lobby → spin_equipo → equipos (1 equipo) → spin_equipo → equipos (2 equipos)
  //   → spin_juego → etapa_intro → etapa_activa → turno_fin → (otro equipo: etapa_intro …)
  //   → equipos → spin_juego … → final
  const [equipos, setEquipos] = useState([]);           // [[4 alumnos], [4 alumnos]]
  const [ruletaEquipo, setRuletaEquipo] = useState([]);
  const [ruletaJuego, setRuletaJuego] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [etapaIdx, setEtapaIdx] = useState(0);
  const [turno, setTurno] = useState(0);                // equipo que juega la etapa (0 / 1)
  const [puntajes, setPuntajes] = useState({});         // { voz: [eq1, eq2], ... } — oculto hasta el final
  const [totales, setTotales] = useState([0, 0]);

  // LA VOZ
  const [vozLineas, setVozLineas] = useState(null);
  const [vozTitulo, setVozTitulo] = useState("");
  const [vozLineaActiva, setVozLineaActiva] = useState(0);

  // EL SABER
  const [quiz, setQuiz] = useState([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizPick, setQuizPick] = useState(null);
  const [quizAciertos, setQuizAciertos] = useState(0);

  // LA MEMORIA (tablero compartido)
  const [cartas, setCartas] = useState([]);
  const [volteadas, setVolteadas] = useState([]);
  const [memTurno, setMemTurno] = useState(0);
  const [memPares, setMemPares] = useState([0, 0]);
  const [memAviso, setMemAviso] = useState(null);       // 'par' | 'cambio'

  // EL RITMO
  const [compases, setCompases] = useState([]);
  const [ritmoEval, setRitmoEval] = useState([]);

  // EL OÍDO / EL PENTAGRAMA
  const [oido, setOido] = useState([]);
  const [oidoIdx, setOidoIdx] = useState(0);
  const [oidoPick, setOidoPick] = useState(null);
  const [oidoAciertos, setOidoAciertos] = useState(0);

  const timerRef = useRef(null);
  const puntajesRef = useRef({});
  const etapaIdxRef = useRef(0);
  const turnoRef = useRef(0);
  const equiposRef = useRef([]);
  const lastMsgId = useRef("");
  const yaSincronizo = useRef(false);

  const etapas = etapasDelCurso(curso);
  const etapa = etapas[etapaIdx];
  const esPrimero = curso === "1° Básico";
  const sexto = esSexto(curso);
  const bancoQuiz = esPrimero ? QUIZ_BANK_1BASICO : sexto ? QUIZ_BANK_6BASICO : QUIZ_BANK;
  const bancoMemorice = esPrimero ? MEMORICE_BANK_1BASICO : sexto ? MEMORICE_BANK_6BASICO : MEMORICE_BANK;
  const paresTablero = cartas.length / 2;
  const paresEncontrados = cartas.filter(c => c.matched).length / 2;
  const jugadas = etapas.filter(e => etapaCompleta(puntajes, e.id)).length;
  const equipoDe = new Map(equipos.flatMap((eq, t) => eq.map(s => [s.id, t])));
  const turnoUI = EQUIPO_UI[turno];
  // Equipo que está jugando ahora (en la memoria cambia durante la etapa)
  const enJuego = ['etapa_intro', 'etapa_activa', 'turno_fin'].includes(fase)
    ? (etapa.id === 'memoria' && fase === 'etapa_activa' ? memTurno : turno)
    : null;

  useEffect(() => { equiposRef.current = equipos; }, [equipos]);

  // Con la partida en marcha, la pantalla muestra sólo el juego:
  // sin barra de menú ni ranking (vuelven al regresar al lobby).
  const juegoActivo = fase !== 'lobby';
  useEffect(() => {
    onJuegoActivo?.(juegoActivo);
  }, [juegoActivo, onJuegoActivo]);
  useEffect(() => () => onJuegoActivo?.(false), [onJuegoActivo]);
  useEffect(() => () => clearTimeout(timerRef.current), []);

  const programar = (fn, ms) => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(fn, ms);
  };

  // ── Carga del curso ─────────────────────────────────────────
  useEffect(() => {
    update(ref(db, 'estado'), { cursoActual: curso, modoActual: 'aventura', gameState: 'lobby' });
    remove(ref(db, 'remoto/mensaje'));
    if (!curso) return;
    const unsub = suscribirEstudiantes(curso, setStudents);
    return () => unsub();
  }, [curso]);

  // ── Ruleta de equipos: primero el Equipo 1, después el Equipo 2 ──
  const girarEquipo = useCallback(() => {
    if (isSpinning || students.length === 0 || equipos.length >= 2) return;
    remove(ref(db, 'remoto/mensaje'));
    const ocupados = new Set(equipos.flat().map(s => s.id));
    const libres = students.filter(s => !ocupados.has(s.id));
    if (libres.length === 0) return;
    setIsSpinning(true);
    setFase('spin_equipo');
    let ticks = 0;
    const interval = setInterval(() => {
      setRuletaEquipo(shuffleArray([...libres]).slice(0, TEAM_SIZE));
      if (ticks >= 30) {
        clearInterval(interval);
        // Prioriza a quienes aún no participan; si ya pasaron todos, rellena con el resto
        const pendientes = shuffleArray(libres.filter(s => !s.played));
        const resto = shuffleArray(libres.filter(s => s.played));
        const nuevo = [...pendientes, ...resto].slice(0, TEAM_SIZE);
        setRuletaEquipo(nuevo);
        setEquipos(prev => [...prev, nuevo]);
        setFase('equipos');
        setIsSpinning(false);
      }
      ticks++;
    }, 80);
  }, [students, isSpinning, equipos]);

  // ── Ruleta de juegos: elige una etapa que aún no se juega ──
  const girarJuego = useCallback(() => {
    if (isSpinning || equipos.length < 2) return;
    const restantes = etapas.map((_, i) => i).filter(i => !etapaCompleta(puntajesRef.current, etapas[i].id));
    if (restantes.length === 0) return;
    remove(ref(db, 'remoto/mensaje'));
    setIsSpinning(true);
    setFase('spin_juego');
    const elegido = restantes[Math.floor(Math.random() * restantes.length)];
    let ticks = 0;
    const interval = setInterval(() => {
      setRuletaJuego(restantes[Math.floor(Math.random() * restantes.length)]);
      if (ticks >= 22) {
        clearInterval(interval);
        // Los equipos se turnan para partir: juego 1 parte el Equipo 1, juego 2 el Equipo 2, ...
        const inicia = (etapas.length - restantes.length) % 2;
        setRuletaJuego(elegido);
        setEtapaIdx(elegido); etapaIdxRef.current = elegido;
        setTurno(inicia); turnoRef.current = inicia;
        setFase('etapa_intro');
        setIsSpinning(false);
      }
      ticks++;
    }, 110);
  }, [isSpinning, equipos, etapas]);

  // ── Preparar la etapa para el equipo de turno (contenido nuevo cada vez) ──
  const empezarEtapa = useCallback(() => {
    clearTimeout(timerRef.current);
    remove(ref(db, 'remoto/mensaje'));
    const actual = etapas[etapaIdxRef.current];

    if (actual.id === 'voz') {
      const seccion = shuffleArray([...HIMNO_ESTRUCTURA])[0];
      setVozTitulo(seccion.title);
      setVozLineas(seccion.lines.map(texto => {
        const palabras = texto.split(' ');
        const elegibles = palabras
          .map((w, i) => (w.replace(/[¡!¿?.,;:"']/g, "").length >= 3 ? i : -1))
          .filter(i => i !== -1);
        const ocultas = new Set(shuffleArray(elegibles).slice(0, Math.ceil(elegibles.length * 0.4)));
        return palabras.map((text, idx) => ({ text, isHidden: ocultas.has(idx), isRevealed: false, status: null }));
      }));
      setVozLineaActiva(0);
    }

    if (actual.id === 'saber') {
      // Mazo sin repetición: cada equipo recibe preguntas que aún no han salido
      setQuiz(sacarDelMazo(`${curso}:aventura:saber`, bancoQuiz, QUIZ_PREGUNTAS));
      setQuizIdx(0); setQuizPick(null); setQuizAciertos(0);
    }

    if (actual.id === 'memoria') {
      // Pares que no se repiten entre partidas y que no se confunden entre sí en el tablero
      const pares = sacarDelMazo(`${curso}:aventura:memoria`, bancoMemorice, MEMORICE_PARES, p => p.c || []);
      const mazo = pares.flatMap((p, n) => [
        { key: `${p.id}-a`, pairId: p.id, parNum: n, lado: 'a', cara: p.a },
        { key: `${p.id}-b`, pairId: p.id, parNum: n, lado: 'b', cara: p.b }
      ]);
      setCartas(shuffleArray(mazo).map(c => ({ ...c, matched: false })));
      setVolteadas([]);
      setMemTurno(turnoRef.current);
      setMemPares([0, 0]);
      setMemAviso(null);
    }

    if (actual.id === 'ritmo') {
      // 6° básico: 4 compases con cifra al azar (2/4, 4/4, 6/4) y figuras del curso
      const cantidad = sexto ? RITMO_COMPASES_6BASICO : RITMO_COMPASES;
      setCompases(Array.from({ length: cantidad }, () => {
        const beats = sexto ? COMPASES_6BASICO[Math.floor(Math.random() * COMPASES_6BASICO.length)] : 4;
        return { beats, figuras: generateBeatSequence(beats, sexto ? MUSICAL_FIGURES_6BASICO : undefined) };
      }));
      setRitmoEval(Array(cantidad).fill(null));
    }

    if (actual.id === 'oido') {
      if (sexto) {
        // EL PENTAGRAMA: redonda en llave de Sol + 4 nombres posibles (sin repetir nombre en la tanda)
        const notas = sacarDelMazo(`${curso}:aventura:pentagrama`, NOTAS_LLAVE_SOL, PENTAGRAMA_RONDAS, n => [n.nombre]);
        setOido(notas.map(n => ({
          ...n,
          respuesta: n.nombre,
          opciones: shuffleArray([n.nombre, ...shuffleArray(NOMBRES_NOTAS.filter(x => x !== n.nombre)).slice(0, 3)])
        })));
      } else {
        setOido(sacarDelMazo(`${curso}:aventura:oido`, OIDO_ITEMS, OIDO_RONDAS)
          .map(i => ({ ...i, respuesta: i.altura, opciones: ['agudo', 'grave'] })));
      }
      setOidoIdx(0); setOidoPick(null); setOidoAciertos(0);
    }

    setFase('etapa_activa');
  }, [bancoQuiz, bancoMemorice, sexto, etapas, curso]);

  // ── Guardar el puntaje (oculto) del turno ───────────────────
  const anotar = useCallback((fila) => {
    clearTimeout(timerRef.current);
    const id = etapas[etapaIdxRef.current].id;
    const nuevo = { ...puntajesRef.current, [id]: fila };
    puntajesRef.current = nuevo;
    setPuntajes(nuevo);
    setFase('turno_fin');
  }, [etapas]);

  const cerrarTurno = useCallback((score) => {
    const id = etapas[etapaIdxRef.current].id;
    const fila = [...(puntajesRef.current[id] || [null, null])];
    fila[turnoRef.current] = score;
    anotar(fila);
  }, [etapas, anotar]);

  // La memoria se juega una sola vez: cada equipo se lleva el % de pares que encontró
  const cerrarMemoria = useCallback((pares, total) => {
    anotar([porcentaje(pares[0], total), porcentaje(pares[1], total)]);
  }, [anotar]);

  const terminarPartida = useCallback(() => {
    const ps = puntajesRef.current;
    const tot = [0, 1].map(t =>
      Math.round(etapas.reduce((acc, e) => acc + (ps[e.id]?.[t] || 0), 0) / etapas.length)
    );
    setTotales(tot);
    const cursoPath = curso.replace(/ /g, "_").toLowerCase();
    equiposRef.current.forEach((eq, t) => eq.forEach(miembro => {
      const idx = NOMBRES_ESTUDIANTES[curso].indexOf(miembro.name);
      if (idx !== -1) update(ref(db, `cursos/${cursoPath}/estudiantes/${idx}`), { points: tot[t], played: true });
    }));
    setFase('final');
  }, [etapas, curso]);

  // Después de un turno: juega el otro equipo, o se gira otro juego, o termina la partida
  const continuar = useCallback(() => {
    const id = etapas[etapaIdxRef.current].id;
    const fila = puntajesRef.current[id] || [];
    const otro = 1 - turnoRef.current;
    if (typeof fila[otro] !== 'number') {
      setTurno(otro); turnoRef.current = otro;
      setFase('etapa_intro');
      return;
    }
    if (etapas.some(e => !etapaCompleta(puntajesRef.current, e.id))) setFase('equipos');
    else terminarPartida();
  }, [etapas, terminarPartida]);

  const nuevaPartida = useCallback(() => {
    clearTimeout(timerRef.current);
    remove(ref(db, 'remoto/mensaje'));
    puntajesRef.current = {};
    setPuntajes({});
    setEquipos([]); equiposRef.current = [];
    setRuletaEquipo([]);
    setEtapaIdx(0); etapaIdxRef.current = 0;
    setTurno(0); turnoRef.current = 0;
    setTotales([0, 0]);
    setVozLineas(null);
    setFase('lobby');
  }, []);

  // ── LA VOZ · validación palabra por palabra ─────────────────
  const validarPalabra = useCallback((esCorrecta) => {
    if (!vozLineas) return;
    let marcada = false;
    const nuevas = vozLineas.map(linea => linea.map(w => {
      if (!marcada && w.isHidden && !w.isRevealed) {
        marcada = true;
        return { ...w, isRevealed: true, status: esCorrecta ? 'correct' : 'wrong' };
      }
      return w;
    }));
    if (!marcada) return;
    setVozLineas(nuevas);
    const lineaActual = nuevas[vozLineaActiva];
    const completa = lineaActual?.every(w => !w.isHidden || w.isRevealed);
    if (completa && vozLineaActiva < nuevas.length - 1) setVozLineaActiva(vozLineaActiva + 1);
    const { total, revisadas, correctas } = contarOcultas(nuevas);
    if (revisadas === total) programar(() => cerrarTurno(porcentaje(correctas, total)), 1200);
  }, [vozLineas, vozLineaActiva, cerrarTurno]);

  const terminarVoz = useCallback(() => {
    const { total, correctas } = contarOcultas(vozLineas);
    cerrarTurno(total > 0 ? porcentaje(correctas, total) : 0);
  }, [vozLineas, cerrarTurno]);

  // ── EL SABER · cuestionario ─────────────────────────────────
  const registrarQuiz = useCallback((acierto, opcionIdx) => {
    if (quizPick !== null) return;
    const aciertos = quizAciertos + (acierto ? 1 : 0);
    setQuizPick(opcionIdx);
    setQuizAciertos(aciertos);
    programar(() => {
      if (quizIdx >= quiz.length - 1) cerrarTurno(porcentaje(aciertos, quiz.length));
      else { setQuizIdx(i => i + 1); setQuizPick(null); }
    }, 1800);
  }, [quiz, quizIdx, quizPick, quizAciertos, cerrarTurno]);

  const responderQuiz = useCallback((opcionIdx) => {
    const pregunta = quiz[quizIdx];
    if (!pregunta) return;
    registrarQuiz(opcionIdx === pregunta.correct, opcionIdx);
  }, [quiz, quizIdx, registrarQuiz]);

  // Desde el celular: al marcar error no se culpa a ninguna alternativa (-1)
  const marcarQuizManual = useCallback((acierto) => {
    const pregunta = quiz[quizIdx];
    if (!pregunta) return;
    registrarQuiz(acierto, acierto ? pregunta.correct : -1);
  }, [quiz, quizIdx, registrarQuiz]);

  const terminarQuiz = useCallback(() => cerrarTurno(porcentaje(quizAciertos, quiz.length || 1)), [quizAciertos, quiz, cerrarTurno]);

  // ── LA MEMORIA · tablero compartido por turnos ──────────────
  // Par correcto → el equipo suma el par y sigue. Error → turno al otro equipo.
  const voltearCarta = useCallback((idx) => {
    if (volteadas.length >= 2 || memAviso) return;
    if (volteadas.includes(idx) || !cartas[idx] || cartas[idx].matched) return;

    const abiertas = [...volteadas, idx];
    setVolteadas(abiertas);
    if (abiertas.length < 2) return;

    const [a, b] = abiertas;
    const acierto = cartas[a].pairId === cartas[b].pairId;
    const quien = memTurno;
    setMemAviso(acierto ? 'par' : 'cambio');

    programar(() => {
      setVolteadas([]);
      setMemAviso(null);
      if (!acierto) { setMemTurno(1 - quien); return; }
      const mazo = cartas.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c));
      const pares = [...memPares];
      pares[quien] += 1;
      setCartas(mazo);
      setMemPares(pares);
      if (mazo.every(c => c.matched)) programar(() => cerrarMemoria(pares, mazo.length / 2), 900);
    }, acierto ? 1000 : 1600);
  }, [volteadas, cartas, memTurno, memPares, memAviso, cerrarMemoria]);

  const terminarMemorice = useCallback(() => cerrarMemoria(memPares, paresTablero || 1), [memPares, paresTablero, cerrarMemoria]);

  // ── EL RITMO · eco rítmico ──────────────────────────────────
  const validarCompas = useCallback((esCorrecto, compasIdx = null) => {
    const objetivo = compasIdx !== null ? compasIdx : ritmoEval.findIndex(v => v === null);
    if (objetivo < 0 || objetivo >= ritmoEval.length) return;
    const nuevas = [...ritmoEval];
    nuevas[objetivo] = esCorrecto;
    setRitmoEval(nuevas);
    if (nuevas.every(v => v !== null)) {
      programar(() => cerrarTurno(porcentaje(nuevas.filter(Boolean).length, nuevas.length)), 1000);
    }
  }, [ritmoEval, cerrarTurno]);

  const terminarRitmo = useCallback(() => {
    cerrarTurno(porcentaje(ritmoEval.filter(Boolean).length, ritmoEval.length || 1));
  }, [ritmoEval, cerrarTurno]);

  // ── EL OÍDO / EL PENTAGRAMA ─────────────────────────────────
  const responderOido = useCallback((respuesta) => {
    if (oidoPick !== null) return;
    const item = oido[oidoIdx];
    if (!item) return;
    const acierto = respuesta === item.respuesta;
    const aciertos = oidoAciertos + (acierto ? 1 : 0);
    setOidoPick(respuesta);
    setOidoAciertos(aciertos);
    programar(() => {
      if (oidoIdx >= oido.length - 1) cerrarTurno(porcentaje(aciertos, oido.length));
      else { setOidoIdx(i => i + 1); setOidoPick(null); }
    }, 1300);
  }, [oido, oidoIdx, oidoPick, oidoAciertos, cerrarTurno]);

  const marcarOidoManual = useCallback((acierto) => {
    const item = oido[oidoIdx];
    if (!item) return;
    responderOido(acierto ? item.respuesta : (item.opciones.find(o => o !== item.respuesta) || ''));
  }, [oido, oidoIdx, responderOido]);

  const terminarOido = useCallback(() => cerrarTurno(porcentaje(oidoAciertos, oido.length || 1)), [oidoAciertos, oido, cerrarTurno]);

  // Tablero que ve el profe en el celular
  const tableroMemorice = useMemo(() => cartas.map((carta, idx) => {
    const abierta = volteadas.includes(idx) || carta.matched;
    return {
      n: idx + 1,
      e: carta.matched ? 'm' : volteadas.includes(idx) ? 'v' : 'o',
      t: abierta ? (carta.cara.staff !== undefined ? 'nota en pentagrama' : (carta.cara.figure || carta.cara.text || carta.cara.emoji || '')) : '',
      l: carta.lado || 'a'
    };
  }), [cartas, volteadas]);

  // Texto del botón "seguir" según lo que viene después del turno
  const textoSiguiente = (() => {
    if (fase !== 'turno_fin') return "";
    const fila = puntajes[etapa.id] || [];
    const otro = 1 - turno;
    if (typeof fila[otro] !== 'number') return `TURNO DEL ${EQUIPO_UI[otro].nombre}`;
    return jugadas < etapas.length ? 'GIRAR RULETA DE JUEGOS' : 'VER RESULTADO FINAL';
  })();

  // ── Soplo al celular ────────────────────────────────────────
  useEffect(() => {
    let info = "", ayuda = "", progreso = "";

    if (fase === 'etapa_activa') {
      if (etapa.id === 'voz') {
        const { total, revisadas } = contarOcultas(vozLineas);
        info = "Palabra oculta que viene:";
        ayuda = palabraPendiente(vozLineas);
        progreso = `${revisadas}/${total}`;
      }
      if (etapa.id === 'saber') {
        const p = quiz[quizIdx];
        info = p?.question || "";
        ayuda = p ? p.options[p.correct] : "";
        progreso = `${Math.min(quizIdx + 1, quiz.length)}/${quiz.length}`;
      }
      if (etapa.id === 'memoria') {
        info = "Toca los números que dice el equipo de turno";
        ayuda = "";
        progreso = `${paresEncontrados}/${paresTablero} pares`;
      }
      if (etapa.id === 'ritmo') {
        const pendiente = ritmoEval.findIndex(v => v === null);
        info = pendiente === -1 ? "Compases listos" : `Escuchando el compás ${pendiente + 1}`;
        ayuda = "Marca ✓ si el eco rítmico estuvo bien";
        progreso = `${ritmoEval.filter(v => v !== null).length}/${ritmoEval.length}`;
      }
      if (etapa.id === 'oido') {
        const item = oido[oidoIdx];
        info = item ? (item.pos !== undefined ? `Nota en ${item.lugar}` : `${item.emoji} ${item.label}`) : "";
        ayuda = item ? item.respuesta.toUpperCase() : "";
        progreso = `${Math.min(oidoIdx + 1, oido.length)}/${oido.length}`;
      }
    }
    if (fase === 'etapa_intro') info = etapa.instruccion;

    update(ref(db, 'estado'), {
      cursoActual: curso || "",
      modoActual: 'aventura',
      gameState: fase,
      avEtapaId: etapa.id,
      avEtapaNombre: etapa.nombre,
      avEtapaSub: etapa.subtitulo,
      avJugadas: `${jugadas}/${etapas.length}`,
      avEquipo1: (equipos[0] || []).map(s => s.name).join(' · '),
      avEquipo2: (equipos[1] || []).map(s => s.name).join(' · '),
      avNumEquipos: equipos.length,
      avTurno: enJuego === null ? -1 : enJuego,
      avInfo: info || "",
      avAyuda: ayuda || "",
      avProgreso: progreso || "",
      avSiguiente: textoSiguiente,
      // Los puntajes sólo viajan al celular cuando la partida terminó
      avTotales: fase === 'final' ? totales : [],
      avCartas: etapa.id === 'memoria' && fase === 'etapa_activa' ? tableroMemorice : []
    });
  }, [fase, etapa, etapas.length, jugadas, equipos, curso, vozLineas, quiz, quizIdx, enJuego,
      paresEncontrados, paresTablero, tableroMemorice, ritmoEval, oido, oidoIdx, textoSiguiente, totales]);

  // ── Listener del control remoto (refs para evitar closures viejas) ──
  const acciones = {
    girarEquipo, girarJuego, empezarEtapa, continuar, nuevaPartida,
    validarPalabra, terminarVoz, marcarQuizManual, terminarQuiz, terminarMemorice,
    validarCompas, terminarRitmo, marcarOidoManual, terminarOido, voltearCarta
  };
  const accionesRef = useRef(acciones);
  const faseRef = useRef(fase);
  accionesRef.current = acciones;
  faseRef.current = fase;
  const etapaIdRef = useRef(etapa.id);
  etapaIdRef.current = etapa.id;

  useEffect(() => {
    const unsub = onValue(ref(db, 'remoto/mensaje'), (snapshot) => {
      const data = snapshot.val();
      // Al montar, ignora mensajes de una sesión anterior en vez de re-ejecutarlos
      if (!yaSincronizo.current) {
        yaSincronizo.current = true;
        lastMsgId.current = data?.timestamp || "";
        return;
      }
      if (!data?.timestamp || data.timestamp === lastMsgId.current) return;
      lastMsgId.current = data.timestamp;

      const a = accionesRef.current;
      const f = faseRef.current;
      const id = etapaIdRef.current;

      switch (data.texto) {
        case 'AV_GIRAR': a.girarEquipo(); break;
        case 'AV_GIRAR_JUEGO': a.girarJuego(); break;
        case 'AV_EMPEZAR': if (f === 'etapa_intro') a.empezarEtapa(); break;
        case 'AV_SIGUIENTE': if (f === 'turno_fin') a.continuar(); break;
        case 'AV_NUEVA_PARTIDA':
        case 'AV_NUEVO_EQUIPO': a.nuevaPartida(); break;
        case 'AV_BIEN':
        case 'AV_ERROR': {
          if (f !== 'etapa_activa') break;
          const bien = data.texto === 'AV_BIEN';
          if (id === 'voz') a.validarPalabra(bien);
          else if (id === 'ritmo') a.validarCompas(bien);
          else if (id === 'saber') a.marcarQuizManual(bien);
          else if (id === 'oido') a.marcarOidoManual(bien);
          break;
        }
        case 'AV_TERMINAR_ETAPA': {
          if (f !== 'etapa_activa') break;
          if (id === 'voz') a.terminarVoz();
          else if (id === 'saber') a.terminarQuiz();
          else if (id === 'memoria') a.terminarMemorice();
          else if (id === 'ritmo') a.terminarRitmo();
          else if (id === 'oido') a.terminarOido();
          break;
        }
        default: {
          // Memorice manejado desde el celular: AV_CARTA_3 da vuelta la carta 3
          const carta = /^AV_CARTA_(\d{1,2})$/.exec(data.texto || "");
          if (carta && f === 'etapa_activa' && id === 'memoria') a.voltearCarta(Number(carta[1]) - 1);
          break;
        }
      }
    });
    return () => unsub();
  }, []);

  // ==========================================
  // RENDER
  // ==========================================
  const EtapaIcon = etapa.icon;
  const compasPendiente = ritmoEval.findIndex(v => v === null);
  const preguntaActual = quiz[quizIdx];
  const itemOido = oido[oidoIdx];
  const juegoRuleta = etapas[ruletaJuego] || etapa;
  const JuegoRuletaIcon = juegoRuleta.icon;
  const partidas = Math.ceil(equiposDelCurso(curso) / 2);
  const ganador = totales[0] === totales[1] ? null : totales[0] > totales[1] ? 0 : 1;

  return (
    <div className={`flex flex-col h-full text-slate-900 ${juegoActivo ? 'min-h-screen p-6 sm:p-8' : ''}`}>
      <div className={`mx-auto grid grid-cols-1 gap-10 w-full ${juegoActivo ? 'max-w-[1600px]' : 'max-w-7xl lg:grid-cols-12 px-2'}`}>
        <div className={`order-1 space-y-8 ${juegoActivo ? '' : 'lg:col-span-8'}`}>

          {fase !== 'lobby' && fase !== 'final' && <MarcadorVS equipos={equipos} activo={enJuego} />}
          {equipos.length === 2 && fase !== 'final' && (
            <EtapaRuta etapas={etapas} etapaIdx={etapaIdx} puntajes={puntajes} fase={fase} />
          )}

          {/* ── LOBBY ─────────────────────────────────────── */}
          {fase === 'lobby' && (
            <div className="bg-white rounded-4rem p-16 sm:p-24 text-center shadow-2xl border flex flex-col items-center justify-center min-h-[600px] animate-in zoom-in">
              <div className="bg-blue-100 p-12 rounded-full mb-10 text-blue-600"><Swords size={110} /></div>
              <h2 className="text-5xl font-black text-slate-900 mb-4 uppercase italic">Aventura Musical · VS</h2>
              <p className="text-slate-400 font-black uppercase tracking-[0.3em] text-xs italic mb-10">
                Equipo 1 vs Equipo 2 · {etapas.length} juegos · equipos de {TEAM_SIZE}
              </p>
              {sexto && (
                <BancoAlcance
                  partidas={partidas}
                  items={[
                    { nombre: 'preguntas', total: bancoQuiz.length, porPartida: QUIZ_PREGUNTAS * 2, quedan: quedanEnMazo(`${curso}:aventura:saber`, bancoQuiz) },
                    { nombre: 'pares de memorice', total: bancoMemorice.length, porPartida: MEMORICE_PARES, quedan: quedanEnMazo(`${curso}:aventura:memoria`, bancoMemorice) }
                  ]}
                />
              )}
              <div className="flex flex-wrap justify-center gap-3 mb-14">
                {etapas.map(e => {
                  const I = e.icon;
                  return (
                    <div key={e.id} className={`${e.soft} ${e.text} px-5 py-3 rounded-full flex items-center gap-2 font-black uppercase italic text-xs`}>
                      <I size={18} /> {e.nombre}
                    </div>
                  );
                })}
              </div>
              <button
                onClick={() => { pantallaCompleta(); girarEquipo(); }}
                disabled={students.length === 0}
                className={`text-white text-3xl font-black px-20 py-10 rounded-3rem border-b-18 shadow-2xl transition-all uppercase italic ${
                  students.length === 0 ? 'bg-slate-300 border-slate-400 cursor-wait animate-pulse' : `${EQUIPO_UI[0].bg} ${EQUIPO_UI[0].border} active:scale-95`
                }`}
              >
                {students.length === 0 ? 'CARGANDO CURSO...' : 'GIRAR RULETA · EQUIPO 1'}
              </button>
            </div>
          )}

          {/* ── RULETA DE EQUIPO ──────────────────────────── */}
          {fase === 'spin_equipo' && (
            <div className="bg-slate-900 rounded-4rem p-16 text-center flex flex-col items-center justify-center min-h-[520px] border-15 border-slate-800 text-white">
              <p className={`font-black uppercase italic text-3xl mb-10 ${EQUIPO_UI[equipos.length].text}`}>{EQUIPO_UI[equipos.length].nombre}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full">
                {ruletaEquipo.map((s, i) => (
                  <div key={`${s.id}-${i}`} className="bg-slate-800 rounded-3xl py-8 px-6 animate-in fade-in zoom-in duration-75">
                    <span className="text-2xl sm:text-3xl font-black italic uppercase truncate block">{s.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── EQUIPOS SORTEADOS / ENTRE JUEGOS ──────────── */}
          {fase === 'equipos' && equipos.length === 1 && (
            <div className={`${EQUIPO_UI[0].bg} ${EQUIPO_UI[0].border} rounded-4rem p-14 text-center text-white shadow-2xl flex flex-col items-center justify-center min-h-[520px] border-b-20 animate-in zoom-in`}>
              <p className="text-2xl font-bold opacity-80 uppercase tracking-widest mb-10 italic">Equipo 1 listo</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 w-full mb-14">
                {equipos[0].map((s, i) => (
                  <div key={s.id} className="bg-white/10 rounded-3xl py-6 px-6 flex items-center gap-4 border-b-4 border-white/10">
                    <span className="bg-white text-slate-900 w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center font-black text-xl">{i + 1}</span>
                    <span className="text-2xl font-black italic uppercase truncate">{s.name}</span>
                  </div>
                ))}
              </div>
              <button onClick={() => { pantallaCompleta(); girarEquipo(); }} className={`${EQUIPO_UI[1].bg} ${EQUIPO_UI[1].border} border-b-12 text-white px-14 py-9 rounded-3xl font-black text-3xl sm:text-4xl shadow-2xl hover:scale-105 transition-all italic uppercase`}>
                GIRAR RULETA · EQUIPO 2
              </button>
            </div>
          )}

          {/* Recién sorteado el Equipo 2: los dos equipos en grande, frente a frente */}
          {fase === 'equipos' && equipos.length === 2 && jugadas === 0 && (
            <div className="bg-slate-900 rounded-4rem p-8 sm:p-12 text-center shadow-2xl flex flex-col items-center justify-center min-h-[600px] animate-in zoom-in">
              <h2 className="text-4xl sm:text-5xl font-black uppercase italic text-white mb-10">¡Que empiece el duelo!</h2>
              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-6 w-full mb-12">
                {[0, 1].map(t => {
                  const ui = EQUIPO_UI[t];
                  const tarjeta = (
                    <div key={t} className={`${ui.bg} ${ui.border} border-b-12 rounded-3rem p-6 sm:p-8 text-white shadow-2xl h-full`}>
                      <p className="text-2xl sm:text-3xl font-black uppercase italic mb-6">{ui.nombre}</p>
                      <div className="space-y-3">
                        {equipos[t].map((s, i) => (
                          <div key={s.id} className="bg-white/15 rounded-2xl py-4 px-4 flex items-center gap-3 text-left">
                            <span className="bg-white text-slate-900 w-10 h-10 shrink-0 rounded-xl flex items-center justify-center font-black text-lg">{i + 1}</span>
                            <span className="text-xl sm:text-2xl font-black italic uppercase truncate">{s.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                  return t === 0 ? tarjeta : [
                    <div key="vs" className="font-black italic text-5xl sm:text-6xl text-white/40">VS</div>,
                    tarjeta
                  ];
                })}
              </div>
              <button onClick={() => { pantallaCompleta(); girarJuego(); }} className="bg-white border-slate-300 border-b-12 text-slate-900 px-14 py-9 rounded-3xl font-black text-3xl sm:text-4xl shadow-2xl hover:scale-105 transition-all italic uppercase">
                GIRAR RULETA DE JUEGOS
              </button>
            </div>
          )}

          {fase === 'equipos' && equipos.length === 2 && jugadas > 0 && (
            <div className="bg-white rounded-4rem p-14 text-center shadow-2xl border flex flex-col items-center justify-center min-h-[460px] animate-in zoom-in">
              <div className="bg-slate-900 text-white p-8 rounded-full mb-8"><Dices size={70} /></div>
              <h2 className="text-4xl sm:text-5xl font-black uppercase italic mb-3">
                {jugadas === 0 ? '¡Que empiece el duelo!' : `Juego ${jugadas} terminado`}
              </h2>
              <p className="text-slate-400 font-black uppercase tracking-[0.3em] text-xs italic mb-12">
                Quedan {etapas.length - jugadas} juegos · los puntajes se revelan al final
              </p>
              <button onClick={() => { pantallaCompleta(); girarJuego(); }} className="bg-slate-900 border-slate-950 border-b-12 text-white px-14 py-9 rounded-3xl font-black text-3xl sm:text-4xl shadow-2xl hover:scale-105 transition-all italic uppercase">
                GIRAR RULETA DE JUEGOS
              </button>
            </div>
          )}

          {/* ── RULETA DE JUEGOS ──────────────────────────── */}
          {fase === 'spin_juego' && (
            <div className={`${juegoRuleta.bg} rounded-4rem p-16 text-center flex flex-col items-center justify-center min-h-[460px] text-white shadow-2xl transition-colors`}>
              <div key={ruletaJuego} className="flex flex-col items-center animate-in zoom-in duration-75">
                <div className="bg-white/15 p-10 rounded-full mb-8"><JuegoRuletaIcon size={90} /></div>
                <h2 className="text-6xl font-black uppercase italic drop-shadow-xl">{juegoRuleta.nombre}</h2>
              </div>
            </div>
          )}

          {/* ── PRESENTACIÓN DEL JUEGO PARA EL EQUIPO DE TURNO ── */}
          {fase === 'etapa_intro' && (
            <div className={`${etapa.bg} ${etapa.border} rounded-4rem p-14 text-center text-white shadow-2xl flex flex-col items-center justify-center min-h-[520px] border-b-20 animate-in zoom-in`}>
              <div className="bg-white/15 p-8 rounded-full mb-6"><EtapaIcon size={80} /></div>
              <h2 className="text-6xl font-black uppercase italic mb-2 drop-shadow-xl">{etapa.nombre}</h2>
              <p className="text-2xl font-black uppercase italic opacity-80 mb-8">{etapa.subtitulo}</p>
              <div className={`${turnoUI.bg} ${turnoUI.border} border-b-8 rounded-full px-10 py-4 mb-8 shadow-xl`}>
                <span className="text-2xl sm:text-3xl font-black uppercase italic">
                  {etapa.id === 'memoria' ? `Comienza el ${turnoUI.nombre}` : `Turno del ${turnoUI.nombre}`}
                </span>
              </div>
              <p className="text-xl sm:text-2xl font-bold max-w-3xl leading-relaxed opacity-90 mb-10">{etapa.instruccion}</p>
              <button onClick={() => { pantallaCompleta(); empezarEtapa(); }} className="bg-white text-slate-900 px-16 py-8 rounded-3xl font-black text-4xl shadow-2xl hover:scale-105 transition-all italic uppercase">
                EMPEZAR
              </button>
            </div>
          )}

          {/* ── JUEGO EN CURSO ────────────────────────────── */}
          {fase === 'etapa_activa' && (
            <div className="space-y-8 animate-in fade-in">
              <div className={`p-8 rounded-[3.5rem] flex justify-between items-center border-b-8 shadow-2xl bg-slate-900 ${etapa.border}`}>
                <div className="flex items-center gap-6 text-white min-w-0">
                  <div className={`${etapa.bg} w-16 h-16 shrink-0 rounded-3xl flex items-center justify-center shadow-2xl`}><EtapaIcon size={36} /></div>
                  <div className="min-w-0">
                    <h3 className="text-3xl sm:text-4xl font-black uppercase italic truncate">{etapa.nombre}</h3>
                    <span className="text-[10px] font-black uppercase opacity-60 tracking-widest">{etapa.subtitulo}</span>
                  </div>
                </div>
                <div className={`${EQUIPO_UI[enJuego ?? 0].bg} text-white px-6 py-3 rounded-full font-black uppercase italic text-sm shrink-0 shadow-xl`}>
                  Juega {EQUIPO_UI[enJuego ?? 0].nombre}
                </div>
              </div>

              {/* LA VOZ */}
              {etapa.id === 'voz' && (
                <>
                  <div className="bg-white p-10 sm:p-16 rounded-4rem shadow-2xl border min-h-[420px] text-center">
                    <h4 className="font-black text-sm uppercase tracking-widest flex items-center gap-4 animate-pulse justify-center text-red-600 mb-10">
                      <div className="w-3 h-3 rounded-full bg-red-600"></div> {vozTitulo}
                    </h4>
                    <div className="max-h-[460px] overflow-y-auto scrollbar-hide space-y-10">
                      {vozLineas?.map((linea, lIdx) => (
                        <div key={lIdx} className={`transition-all duration-700 ${lIdx === vozLineaActiva ? 'scale-105 opacity-100' : 'scale-95 opacity-25 blur-[1px]'}`}>
                          <p className="text-3xl sm:text-5xl font-black flex flex-wrap gap-x-5 gap-y-2 justify-center leading-tight">
                            {linea.map((w, wIdx) => (
                              <span key={wIdx} className={w.isHidden
                                ? (w.isRevealed
                                  ? (w.status === 'correct' ? 'text-green-600 bg-green-50' : 'text-red-500 bg-red-50 line-through opacity-50')
                                  : 'bg-slate-100 text-transparent border-b-4 border-slate-200 min-w-[5rem]')
                                : 'text-slate-800'}>{w.text}</span>
                            ))}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-6">
                    <button onClick={() => validarPalabra(true)} className="bg-green-600 border-green-900 text-white py-10 rounded-3rem font-black text-3xl border-b-12 shadow-2xl active:scale-95 transition-all uppercase italic flex items-center justify-center gap-4"><Check size={40} /> BIEN</button>
                    <button onClick={() => validarPalabra(false)} className="bg-red-600 border-red-900 text-white py-10 rounded-3rem font-black text-3xl border-b-12 shadow-2xl active:scale-95 transition-all uppercase italic flex items-center justify-center gap-4"><X size={40} /> ERROR</button>
                  </div>
                </>
              )}

              {/* EL SABER */}
              {etapa.id === 'saber' && preguntaActual && (
                <div className="bg-white p-10 sm:p-16 rounded-4rem shadow-2xl border min-h-[520px] flex flex-col justify-center">
                  <div className="flex items-center justify-between mb-10">
                    <span className="bg-indigo-100 text-indigo-600 px-6 py-3 rounded-full font-black uppercase italic text-xs tracking-widest">{preguntaActual.param}</span>
                    <span className="font-mono font-black text-slate-300 text-2xl">{quizIdx + 1}/{quiz.length}</span>
                  </div>
                  <h3 className="text-3xl sm:text-5xl font-black text-center leading-tight mb-14">{preguntaActual.question}</h3>
                  <div className={`grid grid-cols-1 gap-5 ${preguntaActual.options.length === 2 ? 'sm:grid-cols-2' : ''}`}>
                    {preguntaActual.options.map((opcion, i) => {
                      const elegida = quizPick === i;
                      const esCorrecta = i === preguntaActual.correct;
                      const revelada = quizPick !== null;
                      return (
                        <button
                          key={i}
                          onClick={() => responderQuiz(i)}
                          disabled={revelada}
                          className={`py-8 px-8 rounded-3xl font-black text-xl sm:text-2xl border-b-8 transition-all text-left flex items-center gap-5 ${
                            revelada
                              ? (esCorrecta ? 'bg-green-600 border-green-900 text-white scale-105'
                                : elegida ? 'bg-red-600 border-red-900 text-white opacity-80'
                                : 'bg-slate-100 border-slate-200 text-slate-400')
                              : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-indigo-600 hover:border-indigo-900 hover:text-white active:scale-95'
                          }`}
                        >
                          <span className="shrink-0 w-12 h-12 rounded-2xl bg-white/20 border-2 border-current/20 flex items-center justify-center text-xl">
                            {revelada && esCorrecta ? <Check size={28} /> : revelada && elegida ? <X size={28} /> : String.fromCharCode(65 + i)}
                          </span>
                          <span>{opcion}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* LA MEMORIA · tablero compartido */}
              {etapa.id === 'memoria' && (
                <div className="bg-white p-8 sm:p-12 rounded-4rem shadow-2xl border">
                  <div className={`mb-6 rounded-3xl px-8 py-5 text-center text-white font-black uppercase italic text-2xl sm:text-3xl shadow-xl transition-all ${
                    memAviso === 'par' ? 'bg-green-600' : memAviso === 'cambio' ? 'bg-slate-800' : EQUIPO_UI[memTurno].bg
                  }`}>
                    {memAviso === 'par' ? `¡Par correcto! El ${EQUIPO_UI[memTurno].nombre} sigue jugando`
                      : memAviso === 'cambio' ? `No es par · turno del ${EQUIPO_UI[1 - memTurno].nombre}`
                      : `Turno del ${EQUIPO_UI[memTurno].nombre}`}
                  </div>
                  <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
                    <span className="bg-amber-100 text-amber-600 px-6 py-3 rounded-full font-black uppercase italic text-xs tracking-widest">
                      {paresEncontrados} / {paresTablero} pares encontrados
                    </span>
                    <span className="font-black uppercase italic text-slate-500 text-sm tracking-wide">
                      Den vuelta un <span className="text-amber-600">CONCEPTO</span> y busquen su <span className="text-indigo-600">SIGNIFICADO</span>
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-3 sm:gap-4">
                    {cartas.map((carta, idx) => {
                      const abierta = volteadas.includes(idx) || carta.matched;
                      const esConcepto = carta.lado === 'a';
                      const colorPar = COLORES_PAR[carta.parNum % COLORES_PAR.length];
                      return (
                        <button
                          key={carta.key}
                          onClick={() => voltearCarta(idx)}
                          disabled={abierta}
                          className={`relative aspect-square rounded-3xl border-b-8 flex flex-col items-center justify-center p-3 pt-8 transition-all ${
                            carta.matched ? 'bg-green-50 border-green-500 ring-4 ring-green-500/30'
                            : abierta ? `bg-white shadow-xl scale-105 ${esConcepto ? 'border-amber-500' : 'border-indigo-500'}`
                            : esConcepto ? 'bg-amber-500 border-amber-700 hover:bg-amber-400 active:scale-95'
                            : 'bg-indigo-500 border-indigo-800 hover:bg-indigo-400 active:scale-95'
                          }`}
                        >
                          <span className={`absolute top-2 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-1 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-widest ${
                            carta.matched ? `${colorPar} text-white`
                            : abierta ? (esConcepto ? 'bg-amber-100 text-amber-700' : 'bg-indigo-100 text-indigo-700')
                            : 'bg-white/25 text-white'
                          }`}>
                            {carta.matched ? `Par ${carta.parNum + 1}` : esConcepto ? 'Concepto' : 'Significado'}
                          </span>
                          {abierta
                            ? <CaraCarta cara={carta.cara} />
                            : <span className="text-5xl sm:text-6xl font-black italic text-white drop-shadow">{idx + 1}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* EL RITMO */}
              {etapa.id === 'ritmo' && (
                <>
                  <div className="bg-white p-8 sm:p-14 rounded-4rem shadow-2xl border space-y-6">
                    {compases.map((compas, cIdx) => {
                      const nota = ritmoEval[cIdx];
                      const esActual = cIdx === compasPendiente;
                      return (
                        <div key={cIdx} className={`rounded-[2.5rem] border-4 p-6 flex flex-col sm:flex-row items-center gap-6 transition-all ${
                          nota === true ? 'bg-green-50 border-green-500'
                          : nota === false ? 'bg-red-50 border-red-500'
                          : esActual ? 'bg-emerald-50 border-emerald-500 scale-[1.02] shadow-xl'
                          : 'bg-slate-50 border-slate-200 opacity-50'
                        }`}>
                          <div className="bg-slate-900 text-white w-14 h-14 shrink-0 flex items-center justify-center font-black rounded-2xl text-2xl shadow-md">{cIdx + 1}</div>
                          {sexto && <CifraCompas beats={compas.beats} className="shrink-0 bg-white rounded-2xl px-4 py-2 border-2 border-slate-200" />}
                          <div className="flex-1 flex items-center justify-center gap-3 flex-wrap">
                            {compas.figuras.map((fig, i) => <MusicNote key={i} type={fig.type} color="#0f172a" />)}
                          </div>
                          <div className="flex gap-3 shrink-0">
                            <button onClick={() => validarCompas(true, cIdx)} className={`w-16 h-16 rounded-2xl flex items-center justify-center border-b-4 transition-all active:scale-95 ${nota === true ? 'bg-green-600 border-green-800 text-white' : 'bg-white border-slate-200 text-green-600 hover:bg-green-600 hover:text-white'}`}><Check size={32} /></button>
                            <button onClick={() => validarCompas(false, cIdx)} className={`w-16 h-16 rounded-2xl flex items-center justify-center border-b-4 transition-all active:scale-95 ${nota === false ? 'bg-red-600 border-red-800 text-white' : 'bg-white border-slate-200 text-red-600 hover:bg-red-600 hover:text-white'}`}><X size={32} /></button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-center text-slate-400 font-black uppercase tracking-widest text-xs italic">
                    {sexto
                      ? 'Uno marca el pulso · el resto toca con palmas · en los silencios no se toca, pero se cuenta'
                      : 'El equipo toca cada compás con palmas · el profe valida con ✓ o ✗'}
                  </p>
                </>
              )}

              {/* EL OÍDO / EL PENTAGRAMA */}
              {etapa.id === 'oido' && itemOido && (
                <div className="bg-white p-10 sm:p-16 rounded-4rem shadow-2xl border min-h-[520px] flex flex-col items-center justify-center">
                  <span className="font-mono font-black text-slate-300 text-2xl mb-6">{oidoIdx + 1}/{oido.length}</span>
                  {itemOido.pos !== undefined ? (
                    <>
                      <p className="text-slate-400 font-black uppercase tracking-[0.3em] text-xs italic mb-4">¿Qué nota es? · Llave de Sol</p>
                      <div key={oidoIdx} className="w-full flex justify-center mb-10 animate-in zoom-in">
                        <Pentagrama pos={itemOido.pos} figura="redonda" color={oidoPick === null ? '#0f172a' : oidoPick === itemOido.respuesta ? '#16a34a' : '#dc2626'} />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-[9rem] leading-none mb-4 animate-bounce">{itemOido.emoji}</div>
                      <h3 className="text-4xl sm:text-6xl font-black uppercase italic mb-12">{itemOido.label}</h3>
                    </>
                  )}

                  {oidoPick === null ? (
                    itemOido.pos !== undefined ? (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 w-full">
                        {itemOido.opciones.map(op => (
                          <button key={op} onClick={() => responderOido(op)} className="bg-sky-600 border-sky-900 text-white py-10 rounded-3rem font-black text-4xl border-b-12 shadow-2xl active:scale-95 transition-all uppercase italic">{op}</button>
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-6 w-full">
                        <button onClick={() => responderOido('agudo')} className="bg-sky-500 border-sky-800 text-white py-12 rounded-3rem font-black text-3xl sm:text-4xl border-b-12 shadow-2xl active:scale-95 transition-all uppercase italic">AGUDO ⬆️</button>
                        <button onClick={() => responderOido('grave')} className="bg-indigo-700 border-indigo-950 text-white py-12 rounded-3rem font-black text-3xl sm:text-4xl border-b-12 shadow-2xl active:scale-95 transition-all uppercase italic">GRAVE ⬇️</button>
                      </div>
                    )
                  ) : (
                    <div className={`w-full py-12 rounded-3rem text-center text-white font-black uppercase italic shadow-2xl animate-in zoom-in ${oidoPick === itemOido.respuesta ? 'bg-green-600' : 'bg-red-600'}`}>
                      <div className="text-7xl mb-4">{oidoPick === itemOido.respuesta ? '✅' : '❌'}</div>
                      <p className="text-3xl">Era {itemOido.respuesta.toUpperCase()}</p>
                      {itemOido.lugar && <p className="text-lg opacity-80 mt-2 normal-case not-italic">({itemOido.lugar})</p>}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── FIN DEL TURNO (sin puntajes) ──────────────── */}
          {fase === 'turno_fin' && (
            <div className="bg-white rounded-5rem p-14 text-center shadow-2xl min-h-[460px] border border-slate-100 flex flex-col items-center justify-center animate-in zoom-in">
              <p className="text-slate-400 font-black uppercase tracking-[0.4em] text-xs italic mb-6">{etapa.nombre}</p>
              <div className="text-8xl mb-6">🎵</div>
              <h2 className="text-4xl sm:text-5xl font-black uppercase italic mb-3">
                {etapa.id === 'memoria' ? '¡Tablero completo!' : `¡Terminó el turno del ${turnoUI.nombre}!`}
              </h2>
              <p className="text-slate-400 font-black uppercase tracking-[0.3em] text-xs italic mb-12">Los puntajes se revelan al final de la partida</p>
              <button onClick={continuar} className="w-full bg-slate-900 text-white px-10 py-8 rounded-3xl font-black text-2xl sm:text-3xl italic uppercase border-b-8 border-slate-950 hover:scale-105 transition-all flex items-center justify-center gap-3">
                {textoSiguiente === 'VER RESULTADO FINAL' ? <Trophy size={30} /> : <SkipForward size={30} />} {textoSiguiente}
              </button>
            </div>
          )}

          {/* ── RESULTADO FINAL: recién aquí se ven los puntajes ── */}
          {fase === 'final' && (
            <div className="bg-white rounded-5rem p-10 sm:p-14 text-center shadow-2xl border border-slate-100 animate-in zoom-in">
              <div className="text-[8rem] leading-none mb-2 animate-bounce">{ganador === null ? '🤝' : '🏆'}</div>
              <h2 className={`inline-block px-12 py-5 rounded-full text-3xl sm:text-4xl font-black uppercase italic mb-10 shadow-xl text-white ${ganador === null ? 'bg-slate-700' : EQUIPO_UI[ganador].bg}`}>
                {ganador === null ? '¡EMPATE!' : `¡GANA EL ${EQUIPO_UI[ganador].nombre}!`}
              </h2>

              <div className="grid grid-cols-2 gap-6 mb-10">
                {[0, 1].map(t => (
                  <div key={t} className={`rounded-4rem p-8 border-b-12 ${EQUIPO_UI[t].bg} ${EQUIPO_UI[t].border} text-white ${ganador === t ? 'ring-8 ring-yellow-400' : ''}`}>
                    <p className="font-black uppercase italic text-xl mb-2">{EQUIPO_UI[t].nombre}</p>
                    <p className="text-7xl sm:text-8xl font-mono font-black leading-none mb-4">{totales[t]}</p>
                    <p className="text-xs font-black uppercase opacity-80 leading-snug">{(equipos[t] || []).map(s => s.name).join(' · ')}</p>
                  </div>
                ))}
              </div>

              <div className="bg-slate-50 rounded-3rem p-6 mb-10">
                <div className="grid grid-cols-[1fr_auto_auto] gap-x-6 gap-y-3 items-center text-left">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Juego</span>
                  <span className={`text-[10px] font-black uppercase tracking-widest ${EQUIPO_UI[0].text}`}>Eq. 1</span>
                  <span className={`text-[10px] font-black uppercase tracking-widest ${EQUIPO_UI[1].text}`}>Eq. 2</span>
                  {etapas.map(e => {
                    const I = e.icon;
                    const [p1, p2] = puntajes[e.id] || [0, 0];
                    return (
                      <React.Fragment key={e.id}>
                        <span className="flex items-center gap-3 font-black uppercase italic text-slate-700"><I size={20} className={e.text} /> {e.nombre}</span>
                        <span className={`font-mono font-black text-2xl text-right ${p1 > p2 ? EQUIPO_UI[0].text : 'text-slate-400'}`}>{p1}</span>
                        <span className={`font-mono font-black text-2xl text-right ${p2 > p1 ? EQUIPO_UI[1].text : 'text-slate-400'}`}>{p2}</span>
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

              <p className="text-slate-400 font-black uppercase tracking-[0.3em] text-[10px] italic mb-6 flex items-center justify-center gap-2"><Sparkles size={14} /> Puntos guardados en el ranking</p>
              <button onClick={nuevaPartida} className="w-full bg-slate-900 text-white px-10 py-9 rounded-3rem font-black text-3xl sm:text-4xl italic uppercase border-b-12 border-slate-950 hover:scale-105 transition-all flex items-center justify-center gap-4">
                <Swords size={38} /> NUEVA PARTIDA
              </button>
            </div>
          )}
        </div>

        {/* ── RANKING (sólo en el lobby) ───────────────────── */}
        {!juegoActivo && <div className="lg:col-span-4 order-2 text-slate-900">
          <div className="bg-white rounded-3rem shadow-2xl border border-slate-100 overflow-hidden lg:sticky lg:top-32">
            <div className="p-8 bg-slate-900 text-white flex justify-between items-center border-b-8 border-blue-600">
              <h3 className="font-black uppercase text-xl italic flex items-center gap-4"><Trophy className="text-yellow-400" size={32} /> RANKING</h3>
            </div>
            <div className="max-h-125 lg:max-h-[750px] overflow-y-auto scrollbar-hide bg-white">
              {[...students].sort((a, b) => (b.points || 0) - (a.points || 0) || a.id - b.id).map((s, idx) => {
                const t = equipoDe.get(s.id);
                return (
                  <div key={s.id} className={`px-10 py-6 border-b flex items-center justify-between transition-all ${t !== undefined ? `${EQUIPO_UI[t].soft} scale-105 z-10 shadow-xl` : 'hover:bg-slate-50'}`}>
                    <div className="flex items-center gap-6">
                      <span className={`text-2xl font-black w-10 ${idx < 3 ? 'text-blue-600 text-4xl' : 'text-slate-100'}`}>{idx + 1}</span>
                      <div className="flex flex-col">
                        <span className="font-black uppercase text-lg truncate w-32 leading-none mb-1 italic">{s.name}</span>
                        <span className={`text-[9px] font-black tracking-widest ${t !== undefined ? EQUIPO_UI[t].text : s.played ? 'text-green-500' : 'text-slate-400'}`}>
                          {t !== undefined ? EQUIPO_UI[t].nombre : s.played ? 'PARTICIPÓ ✓' : 'PENDIENTE'}
                        </span>
                      </div>
                    </div>
                    <div className="text-right font-mono font-black text-3xl text-slate-800">{s.played ? (s.points || 0) : 0}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>}
      </div>
    </div>
  );
};

// ==========================================
// 6. VISTA CELULAR: CONTROL DE LA AVENTURA VS
// ==========================================
const Panel = ({ children }) => (
  <div className="bg-white/5 border-2 border-dashed border-white/20 p-6 rounded-3xl mb-4 text-left">{children}</div>
);

// Grilla que replica el memorice en el celular: el profe toca el número
// que canta el equipo y la carta se da vuelta en la pantalla grande.
const TableroMemorice = ({ cartas, sendAction }) => {
  const mazo = Array.isArray(cartas) ? cartas.filter(Boolean) : [];
  if (mazo.length === 0) {
    return <p className="text-center text-slate-500 text-[10px] font-black uppercase tracking-widest italic py-6">Preparando el tablero...</p>;
  }
  // Con dos cartas arriba el tablero se bloquea hasta que se resuelva la jugada
  const bloqueado = mazo.filter(c => c.e === 'v').length >= 2;

  return (
    <div className="grid grid-cols-4 gap-2">
      {mazo.map(carta => {
        const lista = carta.e === 'm';
        const arriba = carta.e === 'v';
        const inerte = lista || arriba || bloqueado;
        return (
          <button
            key={carta.n}
            onClick={() => sendAction(`AV_CARTA_${carta.n}`)}
            disabled={inerte}
            className={`aspect-square rounded-2xl border-b-4 flex flex-col items-center justify-center p-1 transition-all ${
              lista ? 'bg-green-700 border-green-900 text-green-200'
              : arriba ? 'bg-white border-slate-400 text-slate-900'
              : bloqueado ? 'bg-slate-800 border-slate-900 text-slate-600'
              : carta.l === 'b' ? 'bg-indigo-600 border-indigo-900 text-white active:scale-95'
              : 'bg-amber-500 border-amber-700 text-white active:scale-95'
            }`}
          >
            <span className="text-xl font-black italic leading-none">{lista ? '✓' : carta.n}</span>
            {carta.t && <span className="text-[7px] font-black uppercase leading-tight text-center mt-1 px-0.5 line-clamp-2">{carta.t}</span>}
          </button>
        );
      })}
    </div>
  );
};

export const AventuraRemote = ({ appState, sendAction }) => {
  const fase = appState.gameState;
  const etapaId = appState.avEtapaId;
  const usaBienError = ['voz', 'ritmo', 'saber', 'oido'].includes(etapaId);
  const turno = Number(appState.avTurno);
  const ui = EQUIPO_UI[turno];
  const numEquipos = Number(appState.avNumEquipos) || 0;
  const totales = Array.isArray(appState.avTotales) ? appState.avTotales : [];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-2">
        {[appState.avEquipo1, appState.avEquipo2].map((nombres, t) => (
          <div key={t} className={`rounded-2xl px-3 py-2 border ${turno === t ? `${EQUIPO_UI[t].bg} border-transparent` : 'bg-white/5 border-white/10'}`}>
            <p className="text-[9px] font-black uppercase tracking-widest text-white/70">{EQUIPO_UI[t].nombre}{turno === t ? ' · juega' : ''}</p>
            <p className="text-[9px] font-bold uppercase text-white leading-tight line-clamp-2">{nombres || 'Por sortear'}</p>
          </div>
        ))}
      </div>

      {fase === 'lobby' && (
        <ActionButton onClick={() => sendAction("AV_GIRAR")} bg="bg-rose-600" border="border-rose-900" py="py-10" fontSize="text-2xl" icon={Users} iconSize={30}>
          GIRAR RULETA · EQUIPO 1
        </ActionButton>
      )}

      {(fase === 'spin_equipo' || fase === 'spin_juego') && (
        <p className="text-center text-slate-500 font-black uppercase text-[10px] tracking-widest italic py-10 animate-pulse">Girando la ruleta...</p>
      )}

      {fase === 'equipos' && numEquipos < 2 && (
        <ActionButton onClick={() => sendAction("AV_GIRAR")} bg="bg-violet-600" border="border-violet-900" py="py-10" fontSize="text-2xl" icon={Users} iconSize={30}>
          GIRAR RULETA · EQUIPO 2
        </ActionButton>
      )}

      {fase === 'equipos' && numEquipos >= 2 && (
        <>
          <Panel>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Juegos jugados</p>
            <h3 className="text-white text-3xl font-mono font-black">{appState.avJugadas}</h3>
          </Panel>
          <ActionButton onClick={() => sendAction("AV_GIRAR_JUEGO")} bg="bg-slate-100" border="border-slate-300" textColor="text-slate-900" py="py-10" fontSize="text-2xl" icon={Dices} iconSize={30}>
            GIRAR RULETA DE JUEGOS
          </ActionButton>
        </>
      )}

      {fase === 'etapa_intro' && (
        <>
          <Panel>
            <h3 className="text-white text-2xl font-black uppercase italic mb-1">{appState.avEtapaNombre}</h3>
            <p className="text-blue-300 text-xs font-black uppercase italic mb-3">{appState.avEtapaSub}</p>
            {ui && <p className={`inline-block ${ui.bg} text-white text-xs font-black uppercase italic px-4 py-2 rounded-full mb-3`}>{etapaId === 'memoria' ? 'Comienza' : 'Turno del'} {ui.nombre}</p>}
            <p className="text-slate-300 text-sm font-bold leading-relaxed">{appState.avInfo}</p>
          </Panel>
          <ActionButton onClick={() => sendAction("AV_EMPEZAR")} bg="bg-emerald-600" border="border-emerald-900" py="py-8" icon={Rocket} iconSize={26}>EMPEZAR</ActionButton>
        </>
      )}

      {fase === 'etapa_activa' && (
        <>
          <Panel>
            <div className="flex items-center justify-between mb-4">
              <p className="text-blue-400 text-[10px] font-black uppercase tracking-widest">{appState.avEtapaNombre}</p>
              <span className="text-white/50 text-[10px] font-mono font-black">{appState.avProgreso}</span>
            </div>
            {appState.avInfo && <h3 className="text-white text-lg font-bold mb-4 leading-snug">{appState.avInfo}</h3>}
            {appState.avAyuda && (
              <>
                <p className="text-green-400 text-[10px] font-black uppercase tracking-widest mb-1 flex items-center gap-2"><Eye size={12} /> Para el profe</p>
                <h3 className="text-green-300 text-xl font-black uppercase italic">{appState.avAyuda}</h3>
              </>
            )}
          </Panel>

          {usaBienError && (
            <div className="grid grid-cols-2 gap-4">
              <ActionButton onClick={() => sendAction("AV_BIEN")} bg="bg-green-600" border="border-green-800" py="py-12" rounded="rounded-4xl" fontSize="text-2xl" borderSize="border-b-12" icon={ThumbsUp} iconSize={40} gap="gap-2">BIEN</ActionButton>
              <ActionButton onClick={() => sendAction("AV_ERROR")} bg="bg-red-600" border="border-red-800" py="py-12" rounded="rounded-4xl" fontSize="text-2xl" borderSize="border-b-12" icon={ThumbsDown} iconSize={40} gap="gap-2">ERROR</ActionButton>
            </div>
          )}
          {etapaId === 'memoria' && <TableroMemorice cartas={appState.avCartas} sendAction={sendAction} />}

          <ActionButton onClick={() => sendAction("AV_TERMINAR_ETAPA")} bg="bg-slate-700" border="border-slate-900" py="py-5" fontSize="text-sm" icon={SkipForward} iconSize={18}>TERMINAR TURNO AHORA</ActionButton>
        </>
      )}

      {fase === 'turno_fin' && (
        <>
          <Panel>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">{appState.avEtapaNombre}</p>
            <h3 className="text-white text-xl font-black uppercase italic">Turno terminado</h3>
            <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mt-2">Puntajes ocultos hasta el final</p>
          </Panel>
          <ActionButton onClick={() => sendAction("AV_SIGUIENTE")} bg="bg-blue-600" border="border-blue-900" py="py-8" icon={SkipForward} iconSize={26}>
            {appState.avSiguiente || 'SIGUIENTE'}
          </ActionButton>
        </>
      )}

      {fase === 'final' && (
        <>
          <div className="grid grid-cols-2 gap-3">
            {[0, 1].map(t => (
              <div key={t} className={`${EQUIPO_UI[t].bg} rounded-3xl p-5 text-center`}>
                <p className="text-white/80 text-[10px] font-black uppercase tracking-widest">{EQUIPO_UI[t].nombre}</p>
                <p className="text-white text-5xl font-mono font-black">{totales[t] ?? 0}</p>
              </div>
            ))}
          </div>
          <ActionButton onClick={() => sendAction("AV_NUEVA_PARTIDA")} bg="bg-blue-600" border="border-blue-900" py="py-8" icon={Swords} iconSize={26}>NUEVA PARTIDA</ActionButton>
        </>
      )}
    </div>
  );
};
