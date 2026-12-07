import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Music, Star, Trophy, RotateCcw, Award, Wifi, 
  ChevronRight, School, Drum, Hand, LayoutGrid, Home,
  Square, PlayCircle, RefreshCw, ArrowLeft, Mic2, Check, X, Mic, ExternalLink, SkipBack, ListMusic, FileText, ThumbsUp, ThumbsDown, Minimize2, Globe, Eye, Flag, Presentation, Link2, Upload, Maximize2, Rocket
} from 'lucide-react';
import { ref, onValue, set, update, remove } from "firebase/database";
import {
  db, CURSO_CON_POLIRRITMIA, NOMBRES_ESTUDIANTES, CURSOS,
  HIMNO_ESTRUCTURA, KARAOKE_ESTRUCTURA,
  MUSICAL_FIGURES_6BASICO, COMPASES_6BASICO, esSexto, sacarDelMazo,
  shuffleArray, generateBeatSequence, suscribirEstudiantes
} from './shared.js';
import { MusicNote, ActionButton, CifraCompas } from './components.jsx';
import { AventuraDisplay, AventuraRemote } from './Aventura.jsx';
import { NotasDisplay, NotasRemote } from './Notas.jsx';

// ==========================================
// 1. CONSTANTES DE ESTA VISTA
// ==========================================
const YOUTUBE_ID_KARAOKE = "qt_U4mFJHUU"; 

const MUNDIAL_QUESTIONS = [
  { flag: '🇨🇱', country: 'Chile', question: '¿Cuántas líneas y cuántos espacios tiene un pentagrama?', answer: '5 líneas y 4 espacios' },
  { flag: '🇦🇷', country: 'Argentina', question: '¿Para qué sirve la Llave de Sol?', answer: 'Para dar nombre a las notas, ubicando el Sol en la 2da línea (registro agudo).' },
  { flag: '🇧🇷', country: 'Brasil', question: '¿Cuál es la diferencia entre el Ritmo y el Pulso?', answer: 'El pulso es el latido constante, el ritmo es la combinación de diferentes duraciones.' },
  { flag: '🇩🇪', country: 'Alemania', question: '¿Cuántos tiempos dura una figura Redonda?', answer: '4 tiempos' },
  { flag: '🇫🇷', country: 'Francia', question: '¿Qué figura musical dura exactamente 2 tiempos?', answer: 'La Blanca' },
  { flag: '🇮🇹', country: 'Italia', question: '¿A qué llamamos "Tempo" en la música?', answer: 'A la velocidad a la que se interpreta o toca una obra musical.' },
  { flag: '🇪🇸', country: 'España', question: '¿Qué es un Ostinato?', answer: 'Un patrón rítmico o melódico que se repite constantemente en una canción.' },
  { flag: '🇺🇾', country: 'Uruguay', question: 'Si vemos una nota en la primera línea del pentagrama (con Llave de Sol), ¿qué nota es?', answer: 'Nota Mi' },
  { flag: '🇨🇴', country: 'Colombia', question: 'Nombra 2 instrumentos que pertenezcan a la familia de percusión.', answer: 'Batería, pandero, xilófono, tambor, etc.' },
  { flag: '🇲🇽', country: 'México', question: '¿Cómo puede la música transmitir la emoción de "tristeza"?', answer: 'Usando tempos lentos, tonalidades menores o instrumentos suaves.' },
  { flag: '🇯🇵', country: 'Japón', question: '¿Para qué se utiliza la Llave de Fa?', answer: 'Para escribir y leer los sonidos o registros más graves.' },
  { flag: '🇰🇷', country: 'Corea del Sur', question: '¿Qué nos indica la cifra indicadora de compás (ej. 4/4)?', answer: 'La cantidad de tiempos o pulsos que caben dentro de cada compás.' },
  { flag: '🇺🇸', country: 'EE.UU.', question: '¿Cuántas corcheas equivalen al mismo tiempo que una Negra?', answer: '2 corcheas' },
  { flag: '🇬🇧', country: 'Inglaterra', question: 'Si una canción acelera su velocidad, ¿qué elemento musical está cambiando?', answer: 'El Tempo' },
  { flag: '🇵🇹', country: 'Portugal', question: '¿Qué familia de instrumentos usa cuerdas frotadas con un arco para generar sonido?', answer: 'Cuerdas frotadas (Ej: Violín, Violonchelo)' }
];

const MUNDIAL_QUESTIONS_1BASICO = [
  { flag: '🇨🇱', country: 'Chile', question: 'Cuando un ritmo es LENTO, ¿qué emoción puede estar transmitiendo? Dibújala.', answer: 'Calma, tristeza o tranquilidad (dibujo libre).' },
  { flag: '🇦🇷', country: 'Argentina', question: 'Cuando un ritmo es RÁPIDO, ¿qué emoción puede estar transmitiendo? Dibújala.', answer: 'Alegría, emoción o energía (dibujo libre).' },
  { flag: '🇧🇷', country: 'Brasil', question: 'Dibuja algo que suene FUERTE (forte).', answer: 'Un trueno, tambores, algo grande y ruidoso (dibujo libre).' },
  { flag: '🇩🇪', country: 'Alemania', question: 'Dibuja algo que suene SUAVE (piano).', answer: 'Un susurro, una pluma cayendo, algo delicado (dibujo libre).' },
  { flag: '🇫🇷', country: 'Francia', question: 'Dibuja un patrón: círculo, cuadrado, círculo, cuadrado... ¿qué sigue?', answer: 'Círculo (el patrón se repite).' },
  { flag: '🇮🇹', country: 'Italia', question: 'Si la música suena triste, ¿qué color usarías para dibujar esa emoción?', answer: 'Colores fríos: azul, gris, morado (respuesta libre).' },
  { flag: '🇪🇸', country: 'España', question: 'Si la música suena alegre, ¿qué color usarías para dibujar esa emoción?', answer: 'Colores cálidos: amarillo, naranjo, rojo (respuesta libre).' },
  { flag: '🇺🇾', country: 'Uruguay', question: 'Dibuja un patrón de palmadas: fuerte, suave, fuerte, suave... ¿qué sigue?', answer: 'Suave (el patrón se repite).' },
  { flag: '🇨🇴', country: 'Colombia', question: 'Dibuja un animal que camine LENTO como un ritmo lento.', answer: 'Tortuga, caracol, elefante (dibujo libre).' },
  { flag: '🇲🇽', country: 'México', question: 'Dibuja un animal que se mueva RÁPIDO como un ritmo rápido.', answer: 'Conejo, guepardo, colibrí (dibujo libre).' },
  { flag: '🇯🇵', country: 'Japón', question: 'Dibuja cómo te sientes cuando escuchas una canción de cumpleaños.', answer: 'Felicidad, fiesta (dibujo libre).' },
  { flag: '🇰🇷', country: 'Corea del Sur', question: 'Dibuja una cara feliz y una cara triste. ¿Cuál va con un ritmo lento?', answer: 'La cara triste va con el ritmo lento.' },
  { flag: '🇺🇸', country: 'EE.UU.', question: 'Dibuja un patrón de figuras: estrella, luna, estrella, luna... ¿qué sigue?', answer: 'Estrella (el patrón se repite).' },
  { flag: '🇬🇧', country: 'Inglaterra', question: 'Si la música da miedo, ¿qué dibujarías?', answer: 'Algo oscuro, una tormenta, un monstruo (dibujo libre).' },
  { flag: '🇵🇹', country: 'Portugal', question: 'Dibuja algo que represente el silencio.', answer: 'Un dedo en la boca (shh), la noche, algo quieto (dibujo libre).' }
];

// 6° Básico: figuras, pentagrama, compases (La caja del tiempo / Organización de
// secuencias), elementos de la música y emociones, Festival rítmico e improvisación.
const MUNDIAL_QUESTIONS_6BASICO = [
  { flag: '🇨🇱', country: 'Chile', question: 'Ordena de MAYOR a MENOR duración: negra, redonda, corchea, blanca.', answer: 'Redonda (4) → Blanca (2) → Negra (1) → Corchea (½)' },
  { flag: '🇦🇷', country: 'Argentina', question: '¿Cuántas semicorcheas caben en el tiempo de una NEGRA?', answer: '4 semicorcheas' },
  { flag: '🇧🇷', country: 'Brasil', question: '¿Qué valor tiene una SEMIFUSA si la redonda vale 4?', answer: '1/16 de tiempo (la figura más corta que vimos)' },
  { flag: '🇩🇪', country: 'Alemania', question: '¿Cuántas corcheas necesito para llenar un compás de 2/4?', answer: '4 corcheas (2 tiempos × 2 corcheas)' },
  { flag: '🇫🇷', country: 'Francia', question: 'En un compás de 6/4, ya escribí una redonda. ¿Qué UNA figura me falta para completarlo?', answer: 'Una blanca (4 + 2 = 6 tiempos)' },
  { flag: '🇮🇹', country: 'Italia', question: 'Escribe en tu cuaderno un compás de 4/4 usando una blanca, una negra y dos corcheas. ¿Suma 4?', answer: 'Sí: 2 + 1 + ½ + ½ = 4 tiempos' },
  { flag: '🇪🇸', country: 'España', question: '¿Qué nos dice el número de ARRIBA en la cifra 6/4?', answer: 'Que en cada compás caben 6 tiempos (pulsos)' },
  { flag: '🇺🇾', country: 'Uruguay', question: '¿Para qué sirve el METRÓNOMO?', answer: 'Para marcar el pulso de forma constante y medir el tempo' },
  { flag: '🇨🇴', country: 'Colombia', question: 'Con llave de Sol, ¿qué nota está en la SEGUNDA línea del pentagrama?', answer: 'Sol' },
  { flag: '🇲🇽', country: 'México', question: 'Con llave de Sol, ¿qué notas están en los 4 ESPACIOS (de abajo hacia arriba)?', answer: 'Fa – La – Do – Mi' },
  { flag: '🇯🇵', country: 'Japón', question: 'Con llave de Sol, ¿qué nota se escribe en la línea adicional de ABAJO del pentagrama?', answer: 'Do (Do central)' },
  { flag: '🇰🇷', country: 'Corea del Sur', question: 'Escribe la escala de Do en tu cuaderno. ¿Cuál es la nota que viene después de SI?', answer: 'Do (la escala vuelve a empezar una octava más arriba)' },
  { flag: '🇺🇸', country: 'EE.UU.', question: 'Nombra los 5 elementos de la música que trabajamos en «Explorando la música y las emociones».', answer: 'Altura, intensidad, duración, pulso y compás' },
  { flag: '🇬🇧', country: 'Inglaterra', question: '¿Qué elemento de la música cambia si una canción pasa de FORTE a PIANO?', answer: 'La intensidad (de fuerte a suave)' },
  { flag: '🇵🇹', country: 'Portugal', question: 'Una canción tiene tempo LENTO, notas GRAVES e intensidad SUAVE. ¿Qué emoción podría transmitir? Justifica.', answer: 'Tristeza, calma o nostalgia (respuesta justificada con los elementos)' },
  { flag: '🇳🇱', country: 'Países Bajos', question: 'Una música tiene tempo RÁPIDO, notas AGUDAS y suena FORTE. ¿Qué emoción podría transmitir? Justifica.', answer: 'Alegría, euforia o energía (respuesta justificada con los elementos)' },
  { flag: '🇧🇪', country: 'Bélgica', question: '¿Qué es un OSTINATO y qué rol cumple en el Festival rítmico?', answer: 'Un patrón que se repite una y otra vez; acompaña la secuencia del equipo' },
  { flag: '🇭🇷', country: 'Croacia', question: 'En el Festival rítmico, ¿cuáles son los 4 pasos para preparar la presentación?', answer: 'Elegir → Ordenar → Ensayar → Presentar' },
  { flag: '🇸🇳', country: 'Senegal', question: '¿Cuáles son las 3 partes que debe tener una improvisación en ensamble?', answer: 'Inicio, desarrollo y cierre' },
  { flag: '🇲🇦', country: 'Marruecos', question: '¿Qué diferencia hay entre PULSO y RITMO?', answer: 'El pulso es el latido constante; el ritmo es la combinación de duraciones largas y cortas sobre ese pulso' },
  { flag: '🇨🇦', country: 'Canadá', question: '¿Cuánto dura un SILENCIO de negra y qué hacemos en ese tiempo?', answer: '1 tiempo; no tocamos, pero seguimos contando el pulso' },
  { flag: '🇦🇺', country: 'Australia', question: 'Describe la canción que más te gusta usando 3 elementos de la música (altura, intensidad, duración, pulso o compás).', answer: 'Respuesta libre: debe nombrar y describir 3 elementos (OA 1)' },
  { flag: '🇵🇪', country: 'Perú', question: '¿Cuántas corcheas caben en una REDONDA?', answer: '8 corcheas' },
  { flag: '🇪🇨', country: 'Ecuador', question: '¿Cuántos corchetes (banderitas) tiene una FUSA? ¿Y una SEMIFUSA?', answer: 'Fusa: 3 corchetes · Semifusa: 4 corchetes' },
  { flag: '🇵🇾', country: 'Paraguay', question: 'Dibuja en tu cuaderno un silencio de negra y uno de blanca. ¿Cuánto dura cada uno?', answer: 'Silencio de negra: 1 tiempo · Silencio de blanca: 2 tiempos' },
  { flag: '🇧🇴', country: 'Bolivia', question: 'Escribe un compás de 2/4 con 4 semicorcheas y una negra. ¿Suma 2 tiempos?', answer: 'Sí: 4 semicorcheas = 1 tiempo + negra = 1 tiempo → 2' },
  { flag: '🇻🇪', country: 'Venezuela', question: 'Crea un compás de 6/4 usando sólo negras y blancas.', answer: 'Ej: blanca + blanca + negra + negra (2 + 2 + 1 + 1 = 6)' },
  { flag: '🇨🇷', country: 'Costa Rica', question: '¿Qué falta para completar este compás de 4/4: blanca + negra + ___?', answer: 'Una negra (o 2 corcheas, o un silencio de negra)' },
  { flag: '🇨🇺', country: 'Cuba', question: 'Con llave de Sol, nombra las notas de las 5 LÍNEAS, de abajo hacia arriba.', answer: 'Mi – Sol – Si – Re – Fa' },
  { flag: '🇳🇴', country: 'Noruega', question: 'Con llave de Sol, ¿qué nota va en la 4ª línea?', answer: 'Re' },
  { flag: '🇸🇪', country: 'Suecia', question: 'Con llave de Sol, ¿qué nota va en el 2º espacio?', answer: 'La' },
  { flag: '🇩🇰', country: 'Dinamarca', question: 'Escribe Do – Mi – Sol en el pentagrama (llave de Sol). ¿Dónde va cada una?', answer: 'Do: línea adicional de abajo · Mi: 1ª línea · Sol: 2ª línea' },
  { flag: '🇨🇭', country: 'Suiza', question: '¿Por qué la llave de Sol se llama así?', answer: 'Porque se enrosca en la 2ª línea e indica que ahí va la nota Sol' },
  { flag: '🇦🇹', country: 'Austria', question: 'Si una nota está más ARRIBA en el pentagrama, ¿suena más aguda o más grave?', answer: 'Más aguda' },
  { flag: '🇵🇱', country: 'Polonia', question: '¿Qué es el TIMBRE? Da un ejemplo.', answer: 'El color del sonido, lo que nos permite reconocer quién suena (ej. la voz de un amigo, una flauta)' },
  { flag: '🇬🇷', country: 'Grecia', question: '¿Qué significan FORTE (f) y PIANO (p) en una partitura?', answer: 'Forte: fuerte · Piano: suave' },
  { flag: '🇹🇷', country: 'Turquía', question: '¿Qué es un CRESCENDO y qué emoción puede producir?', answer: 'Subir la intensidad poco a poco; tensión o emoción que va creciendo' },
  { flag: '🇪🇬', country: 'Egipto', question: '¿Qué es el TEMPO? Nombra un tempo lento y uno rápido.', answer: 'La velocidad de la música; Adagio (lento) y Allegro (rápido)' },
  { flag: '🇳🇬', country: 'Nigeria', question: '¿Cuántos pulsos agrupa un compás de 4/4? Márcalos con palmas.', answer: '4 pulsos' },
  { flag: '🇬🇭', country: 'Ghana', question: 'Inventa un OSTINATO de un compás de 4/4 y escríbelo con figuras.', answer: 'Respuesta libre: debe sumar 4 tiempos y poder repetirse' },
  { flag: '🇨🇳', country: 'China', question: 'Nombra 3 instrumentos de percusión que podrían usar en el Festival rítmico.', answer: 'Ej: tambor, pandero, claves, maracas, cajón, palmas' },
  { flag: '🇮🇳', country: 'India', question: 'En una improvisación en ensamble, ¿qué debería pasar en el CIERRE?', answer: 'Terminar todos juntos, de forma clara y acordada' },
  { flag: '🇸🇦', country: 'Arabia Saudita', question: 'Una música de TERROR: ¿cómo serían su altura, su intensidad y su tempo?', answer: 'Ej: sonidos graves, intensidad que crece, tempo lento (respuesta justificada)' },
  { flag: '🇮🇪', country: 'Irlanda', question: 'Elige una canción que conozcas y describe su TEMPO y su INTENSIDAD.', answer: 'Respuesta libre usando tempo e intensidad (OA 1)' },
  { flag: '🇳🇿', country: 'Nueva Zelanda', question: '¿Qué diferencia hay entre un compás de 2/4 y uno de 6/4?', answer: '2/4 tiene 2 tiempos por compás; 6/4 tiene 6' },
  { flag: '🇯🇲', country: 'Jamaica', question: 'En el Festival rítmico, ¿qué hace quien tiene el rol de OSTINATO?', answer: 'Repite un patrón rítmico que acompaña la secuencia del equipo' }
];

const MUNDIAL_SLIDES = [
  {
    title: 'Objetivo',
    body: 'Repasar y aplicar los elementos del lenguaje musical (figuras rítmicas, notas en el pentagrama y compases de 4/4).'
  },
  {
    title: 'Actividad 1',
    body: 'Dibuja 5 pentagramas en tu cuaderno y trabaja en cada uno según las instrucciones:'
  },
  {
    title: 'Pentagrama 1',
    body: 'En llave de sol escribe las siguientes notas, (en este orden): si – la – re – mi – mi – do – fa – si. Debajo de cada nota, escribe su nombre.'
  },
  {
    title: 'Pentagrama 2',
    body: 'En llave de sol crea 6 compases de 4/4 (4 tiempos cada uno) usando las notas del pentagrama 1. Recuerda que las figuras de cada compás deben sumar exactamente 4 tiempos.'
  },
  {
    title: 'Pentagrama 3',
    body: 'En llave de sol crea otros 6 compases de 4/4 (4 tiempos cada uno), distintos a los anteriores, usando las mismas notas. En cada compás debes usar al menos dos figuras diferentes (por ejemplo, una blanca y dos negras).'
  },
  {
    title: 'Pentagrama 4',
    body: 'En llave de fa escribe la escala de Do completa (do – re – mi – fa – sol – la – si – do).'
  },
  {
    title: 'Pentagrama 5',
    body: 'En llave de Fa escribe las siguientes notas, en este orden: fa – do – sol – re – la – mi – si. Debajo de cada nota, escribe su nombre.'
  }
];

// ==========================================
// 3. COMPONENTES VISUALES
// ==========================================
const GlobalNavbar = ({ curso, actividad, onBack, onHome }) => (
  <nav className="max-w-7xl mx-auto bg-white border-b-8 border-red-600 p-6 rounded-3rem flex flex-col sm:flex-row justify-between items-center shadow-2xl mb-8 gap-6 mt-6 animate-in slide-in-from-top duration-500">
    <div className="flex items-center gap-6">
      <div className="bg-slate-900 p-4 rounded-3xl text-white shadow-xl">
        {actividad === 'polirritmia' ? <Drum size={32}/> : <Music size={32} />}
      </div>
      <div>
        <h1 className="text-2xl sm:text-4xl font-black uppercase italic tracking-tighter leading-none text-slate-900">CCG-INTERACTIVO</h1>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.5em] italic mt-1">
          {curso} {actividad ? `| ${actividad.toUpperCase()}` : ''}
        </p>
      </div>
    </div>
    <div className="flex items-center gap-4">
        <button onClick={onHome} className="bg-slate-100 p-4 rounded-full text-slate-600 hover:bg-red-600 hover:text-white transition-all shadow-sm flex items-center gap-2 px-6 font-black uppercase text-xs">
            <Home size={20}/> Inicio
        </button>
        <button onClick={onBack} className="bg-slate-100 p-4 rounded-full text-slate-600 hover:bg-slate-900 hover:text-white transition-all shadow-sm flex items-center gap-2 px-6 font-black uppercase text-xs">
            <ArrowLeft size={20}/> Atrás
        </button>
        <div className="w-[2px] h-8 bg-slate-200 mx-2"></div>
        <button onClick={() => window.location.reload()} className="bg-slate-50 p-4 rounded-full text-slate-300 hover:text-red-600 border border-slate-200 transition-all shadow-sm"><RotateCcw size={28}/></button>
    </div>
  </nav>
);

const CourseSelector = ({ onSelect }) => (
  <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-6 font-sans">
    <div className="bg-slate-800 p-12 rounded-3rem border-2 border-slate-700 shadow-2xl max-w-4xl w-full text-center text-white">
      <div className="bg-red-600/10 w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-inner text-red-500"><School size={40} /></div>
      <h2 className="text-3xl sm:text-5xl font-black mb-10 uppercase italic tracking-tighter text-white">CCG-INTERACTIVO</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
        {CURSOS.map(curso => (
          <button key={curso} onClick={() => onSelect(curso)} className="bg-slate-700 hover:bg-red-600 text-white py-5 px-8 rounded-2xl transition-all border-b-4 border-slate-900 flex items-center justify-between group">
            <span className="text-xl italic font-black">{curso}</span>
            <ChevronRight className="group-hover:translate-x-2 transition-transform" />
          </button>
        ))}
      </div>
    </div>
  </div>
);

const CategoryCard = ({ onClick, iconBg, iconBgDeep, icon, label }) => {
  const I = icon;
  return (
    <button
      onClick={onClick}
      className={`${iconBgDeep} p-10 rounded-3rem shadow-2xl hover:scale-105 transition-all border-b-12 border-slate-200`}
    >
      <div className={`${iconBg} p-6 rounded-full mb-6 mx-auto w-fit`}>
        <I size={60} />
      </div>
      <span className="text-3xl uppercase italic tracking-tighter text-slate-900 block">{label}</span>
    </button>
  );
};

const CategorySelector = ({ curso, onSelectCategory }) => (
  <div className="flex flex-col items-center justify-center p-6 text-slate-900 font-sans text-center">
    <h2 className="text-5xl font-black mb-4 italic uppercase tracking-tighter text-slate-900">{curso}</h2>
    <p className="text-red-500 font-black uppercase tracking-[0.5em] text-xs mb-16 italic underline decoration-red-600 underline-offset-8">Actividad</p>
    <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-6 max-w-7xl w-full text-slate-900 font-black">
      <CategoryCard onClick={() => onSelectCategory('himno')} iconBg="bg-red-100 text-red-600" iconBgDeep="bg-white" icon={Music} label="HIMNO" />
      <CategoryCard onClick={() => onSelectCategory('karaoke')} iconBg="bg-green-100 text-green-600" iconBgDeep="bg-white" icon={Mic} label="KARAOKE" />
      <CategoryCard onClick={() => onSelectCategory('mundial')} iconBg="bg-yellow-100 text-yellow-600" iconBgDeep="bg-white" icon={Globe} label="MUNDIAL" />
      <CategoryCard onClick={() => onSelectCategory('aventura')} iconBg="bg-blue-100 text-blue-600" iconBgDeep="bg-white" icon={Rocket} label="AVENTURA" />
      <CategoryCard onClick={() => onSelectCategory('clases')} iconBg="bg-purple-100 text-purple-600" iconBgDeep="bg-white" icon={Presentation} label="CLASES" />
      {esSexto(curso) && (
        <CategoryCard onClick={() => onSelectCategory('notas')} iconBg="bg-teal-100 text-teal-600" iconBgDeep="bg-white" icon={Music} label="NOTAS" />
      )}
      {curso === CURSO_CON_POLIRRITMIA && (
        <button
          onClick={() => onSelectCategory('polirritmia')}
          className="bg-slate-800 text-white p-10 rounded-3rem shadow-2xl hover:scale-105 transition-all border-b-12 border-slate-950 border-2 border-slate-700"
        >
          <div className="bg-blue-600 text-white p-6 rounded-full mb-6 mx-auto w-fit">
            <LayoutGrid size={60} />
          </div>
          <span className="text-3xl uppercase italic tracking-tighter text-white block">POLIRRITMIA</span>
        </button>
      )}
    </div>
  </div>
);

const ModeCard = ({ onClick, iconBg, icon, title, subtitle }) => {
  const I = icon;
  return (
    <button
      onClick={onClick}
      className="bg-white p-12 rounded-3rem shadow-2xl hover:scale-105 transition-all border-b-12 border-slate-200"
    >
      <div className={`${iconBg} p-6 rounded-full mx-auto mb-6`}>
        <I size={80} />
      </div>
      <span className="text-4xl uppercase italic tracking-tighter block mb-2 text-slate-900">{title}</span>
      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">{subtitle}</p>
    </button>
  );
};

const ModeSelector = ({ onSelect }) => (
  <div className="flex flex-col items-center justify-center p-6 text-slate-900 font-sans text-center">
    <h2 className="text-5xl font-black mb-16 italic uppercase tracking-tighter text-slate-900">Configuración</h2>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-10 max-w-4xl w-full text-slate-900 font-black">
      <ModeCard onClick={() => onSelect('completo')} iconBg="bg-indigo-100 text-indigo-600" icon={ListMusic} title="CANTO COMPLETO" subtitle="Avance por evaluación" />
      <ModeCard onClick={() => onSelect('seccion')} iconBg="bg-orange-100 text-orange-600" icon={FileText} title="CANTA SECCIÓN" subtitle="Estrofa al azar" />
    </div>
  </div>
);

// ==========================================
// VISTA: CLASES (CANVA / ARCHIVO PARA PROYECTAR)
// ==========================================
const ClasesDisplay = () => {
  const [canvaUrl, setCanvaUrl] = useState('');
  const [embedUrl, setEmbedUrl] = useState('');
  const [file, setFile] = useState(null);
  const [fileUrl, setFileUrl] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toEmbedUrl = (url) => {
    if (!url) return '';
    if (url.includes('/embed')) return url;
    const cleaned = url.split('?')[0].replace(/\/view$/, '').replace(/\/watch$/, '');
    return `${cleaned}/embed`;
  };

  const handleLoadCanva = (e) => {
    e.preventDefault();
    if (!canvaUrl.trim()) return;
    setFile(null);
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    setFileUrl('');
    setEmbedUrl(toEmbedUrl(canvaUrl.trim()));
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    setEmbedUrl('');
    setCanvaUrl('');
    setFile(selected);
    setFileUrl(URL.createObjectURL(selected));
  };

  const clearContent = () => {
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    setEmbedUrl('');
    setFile(null);
    setFileUrl('');
    setCanvaUrl('');
    setIsFullscreen(false);
  };

  const hasContent = Boolean(embedUrl || fileUrl);
  const isImage = file && file.type.startsWith('image/');

  const content = embedUrl ? (
    <iframe
      title="Presentación de Canva"
      src={embedUrl}
      allow="fullscreen"
      allowFullScreen
      className="w-full h-full border-0"
    />
  ) : isImage ? (
    <img src={fileUrl} alt={file.name} className="w-full h-full object-contain bg-slate-950" />
  ) : fileUrl ? (
    <iframe title={file.name} src={fileUrl} className="w-full h-full border-0" />
  ) : null;

  if (isFullscreen && hasContent) {
    return (
      <div className="fixed inset-0 z-[9999] bg-slate-950 flex flex-col">
        <button onClick={() => setIsFullscreen(false)} className="absolute top-6 right-6 z-10 bg-white/10 hover:bg-white/20 text-white p-4 rounded-full transition-all"><Minimize2 size={28} /></button>
        <div className="flex-1">{content}</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center p-6 text-slate-900 font-sans">
      <div className="max-w-5xl w-full">
        <div className="bg-white rounded-3rem shadow-2xl border p-10 sm:p-14 mb-10">
          <div className="bg-purple-100 p-6 rounded-full text-purple-600 mb-8 mx-auto w-fit"><Presentation size={56} /></div>
          <h2 className="text-4xl font-black uppercase italic tracking-tighter text-center mb-10">Clases</h2>

          <form onSubmit={handleLoadCanva} className="flex flex-col sm:flex-row gap-4 mb-8">
            <div className="flex-1 flex items-center gap-3 bg-slate-100 rounded-2xl px-6 py-4">
              <Link2 className="text-slate-400 shrink-0" size={24} />
              <input
                type="url"
                required
                placeholder="Pega aquí el link de la presentación de Canva"
                value={canvaUrl}
                onChange={(e) => setCanvaUrl(e.target.value)}
                className="bg-transparent flex-1 outline-none text-slate-800 font-bold placeholder:text-slate-400 placeholder:font-normal"
              />
            </div>
            <button type="submit" className="bg-purple-600 text-white px-8 py-4 rounded-2xl font-black uppercase italic tracking-wide shadow-lg border-b-4 border-purple-800 hover:scale-105 transition-all">Proyectar Link</button>
          </form>

          <div className="flex items-center gap-4 mb-8">
            <div className="h-px flex-1 bg-slate-200"></div>
            <span className="text-slate-400 font-black uppercase text-xs tracking-widest">o</span>
            <div className="h-px flex-1 bg-slate-200"></div>
          </div>

          <label className="flex items-center justify-center gap-3 bg-slate-100 hover:bg-slate-200 transition-all rounded-2xl px-6 py-8 cursor-pointer font-black uppercase text-slate-600">
            <Upload size={24} />
            Subir un archivo (PDF o imagen) para proyectar
            <input type="file" accept=".pdf,image/*" onChange={handleFileChange} className="hidden" />
          </label>
          <p className="text-center text-slate-400 text-xs font-bold uppercase tracking-widest mt-4">El archivo solo se muestra en esta sesión, no se guarda</p>
        </div>

        {hasContent && (
          <div className="bg-white rounded-3rem shadow-2xl border overflow-hidden">
            <div className="flex justify-between items-center px-8 py-5 border-b bg-slate-900 text-white">
              <span className="font-black uppercase italic text-sm truncate">{file ? file.name : 'Presentación Canva'}</span>
              <div className="flex items-center gap-3">
                <button onClick={() => setIsFullscreen(true)} className="bg-white/10 hover:bg-white/20 p-3 rounded-full transition-all"><Maximize2 size={20} /></button>
                <button onClick={clearContent} className="bg-white/10 hover:bg-red-600 p-3 rounded-full transition-all"><X size={20} /></button>
              </div>
            </div>
            <div className="h-[70vh]">{content}</div>
          </div>
        )}
      </div>
    </div>
  );
};

// ==========================================
// VISTA: CONTROL REMOTO (CELULAR)
// ==========================================
const RemoteControl = () => {
  const [appState, setAppState] = useState(null);
  const [evalPol, setEvalPol] = useState(Array(4).fill(null).map(() => ({ L: true, R: true })));
  const [status, setStatus] = useState("Conectado");

  useEffect(() => {
    onValue(ref(db, 'estado'), (snap) => setAppState(snap.val()));
    onValue(ref(db, 'remoto/evalPol'), (snap) => { if(snap.val()) setEvalPol(snap.val()); });
  }, []);

  const sendAction = (action) => {
    setStatus("Enviando...");
    const messageId = Date.now() + "_" + Math.random().toString(36).substr(2, 5);
    set(ref(db, 'remoto/mensaje'), { texto: action, timestamp: messageId })
      .then(() => { setStatus("OK ✓"); setTimeout(() => setStatus("Conectado"), 800); });
  };

  const toggleEval = (rowIdx, hand) => {
    const newVal = [...evalPol];
    newVal[rowIdx][hand] = !newVal[rowIdx][hand]; 
    setEvalPol(newVal);
    update(ref(db, 'remoto'), { evalPol: newVal });
  };

  if (!appState) return <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white p-10 font-sans text-center"><Wifi size={40} className="mb-4 animate-pulse" /><p className="italic text-slate-500 font-black uppercase text-xs">Conectando...</p></div>;

  return (
    <div className="min-h-screen bg-slate-950 text-white p-4 flex flex-col items-center justify-center font-sans overflow-hidden">
      <div className="w-full max-w-md bg-slate-900 p-6 rounded-3xl border-2 border-slate-800 shadow-2xl relative text-center">
        <div className="flex justify-between items-center mb-8 border-b border-slate-800 pb-4">
          <div className="text-[10px] font-black text-green-400 bg-green-950 px-4 py-2 rounded-full flex items-center gap-2 animate-pulse"><Wifi size={12}/> {status}</div>
          <p className="text-[10px] font-black text-slate-500 uppercase italic">REMOTO MARQUITO</p>
        </div>

        <div className="space-y-8 animate-in fade-in">
          {appState.modoActual === 'aventura' ? (
              <AventuraRemote appState={appState} sendAction={sendAction} />
          ) : appState.modoActual === 'notas' ? (
              <NotasRemote appState={appState} sendAction={sendAction} />
          ) : appState.modoActual === 'mundial' ? (
              <div className="space-y-6">
                  {appState.gameState === 'slides' && (
                      <>
                          <div className="bg-white/5 border-2 border-dashed border-white/20 p-6 rounded-3xl mb-4 text-center">
                              <Presentation size={40} className="mx-auto mb-4 text-yellow-400" />
                              <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Diapositiva</p>
                              <h3 className="text-white text-2xl font-black">{appState.slideActual} / {appState.slideTotal}</h3>
                          </div>
                          <ActionButton onClick={() => sendAction("AVANZAR_SLIDE")} bg="bg-yellow-500" border="border-yellow-700">SIGUIENTE DIAPOSITIVA</ActionButton>
                          <ActionButton onClick={() => sendAction("RETROCEDER_SLIDE")} bg="bg-slate-700" border="border-slate-900" py="py-5" fontSize="text-lg" icon={SkipBack}>DIAPOSITIVA ANTERIOR</ActionButton>
                          <ActionButton onClick={() => sendAction("FINALIZAR_SLIDES")} bg="bg-red-600" border="border-red-800" py="py-5" fontSize="text-lg" icon={X}>FINALIZAR PRESENTACIÓN</ActionButton>
                      </>
                  )}
                  {appState.gameState === 'question_active' && (
                      <>
                          <div className="bg-white/5 border-2 border-dashed border-white/20 p-6 rounded-3xl mb-4 text-left">
                              <span className="text-6xl mb-4 block text-center animate-bounce">{appState.flagActual}</span>
                              <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Pregunta:</p>
                              <h3 className="text-white text-xl font-bold mb-6">{appState.preguntaActual}</h3>
                              <p className="text-green-400 text-[10px] font-black uppercase tracking-widest mb-1">Respuesta Esperada:</p>
                              <h3 className="text-green-300 text-lg font-bold">{appState.respuestaActual}</h3>
                          </div>
                          <ActionButton onClick={() => sendAction("TERMINAR_JUEGO")} bg="bg-blue-600" border="border-blue-800" py="py-6" fontSize="text-xl" icon={Flag} iconSize={24}>TERMINAR JUEGO Y SORTEAR PENAL</ActionButton>
                      </>
                  )}
                  {appState.gameState === 'answering' && (
                      <>
                          <div className="bg-white/5 border-2 border-dashed border-white/20 p-6 rounded-3xl mb-4 text-left">
                              <p className="text-blue-400 text-[10px] font-black uppercase tracking-widest mb-1">Pateando el penal:</p>
                              <h3 className="text-white text-2xl font-black uppercase italic mb-4">{appState.estudianteActual}</h3>
                              <p className="text-green-400 text-[10px] font-black uppercase tracking-widest mb-1">Respuesta Esperada:</p>
                              <h3 className="text-green-300 text-lg font-bold">{appState.respuestaActual}</h3>
                          </div>
                          <div className="grid grid-cols-1 gap-4">
                              <ActionButton onClick={() => sendAction("REVELAR")} bg="bg-slate-100" border="border-slate-300" textColor="text-slate-900" py="py-5" fontSize="text-lg" icon={Eye} iconSize={22}>MOSTRAR RESPUESTA</ActionButton>
                              <div className="grid grid-cols-2 gap-4">
                                  <ActionButton onClick={() => sendAction("GOL")} bg="bg-green-600" border="border-green-800" gap="gap-2">⚽ ¡GOL!</ActionButton>
                                  <ActionButton onClick={() => sendAction("PALO")} bg="bg-red-600" border="border-red-800" gap="gap-2">🥅 AL PALO</ActionButton>
                              </div>
                          </div>
                      </>
                  )}
                  {(appState.gameState === 'result_mundial' || appState.gameState === 'summary') && (
                      <ActionButton onClick={() => sendAction("SIGUIENTE_PREGUNTA")} bg="bg-yellow-500" border="border-yellow-700" icon={Globe} iconSize={28}>SIGUIENTE PREGUNTA</ActionButton>
                  )}
              </div>
          ) : appState.modoActual === 'polirritmia' ? (
              <div className="space-y-4">
                 <p className="text-center text-slate-500 font-black uppercase text-[10px] tracking-widest italic">EVALUACIÓN RÍTMICA</p>
                 <div className="grid grid-cols-2 gap-3">
                    {evalPol.map((row, idx) => (
                       <React.Fragment key={idx}>
                           <button onClick={() => toggleEval(idx, 'L')} className={`py-6 rounded-2xl font-black border-b-8 ${row.L ? 'bg-green-600 border-green-800' : 'bg-red-600 border-red-800'}`}>IZQ {idx + 1}</button>
                           <button onClick={() => toggleEval(idx, 'R')} className={`py-6 rounded-2xl font-black border-b-8 ${row.R ? 'bg-green-600 border-green-800' : 'bg-red-600 border-red-800'}`}>DER {idx + 1}</button>
                       </React.Fragment>
                    ))}
                 </div>
              </div>
          ) : (
              <div className="space-y-6">
                  {appState.palabraActual && appState.palabraActual !== "..." && (
                      <div className="bg-white/5 border-2 border-dashed border-white/20 p-6 rounded-3xl mb-4 animate-bounce">
                          <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mb-2">SOPLO (Palabra oculta):</p>
                          <h3 className="text-white text-5xl font-black italic tracking-tighter uppercase">{appState.palabraActual}</h3>
                      </div>
                  )}
                  <div className="grid grid-cols-1 gap-6">
                      <ActionButton onClick={() => sendAction("CORRECTO")} bg="bg-green-600" border="border-green-800" py="py-14" rounded="rounded-5xl" fontSize="text-4xl" shadow="shadow-2xl" borderSize="border-b-20" icon={ThumbsUp} iconSize={64} gap="gap-4">¡BIEN!</ActionButton>
                      <ActionButton onClick={() => sendAction("ERROR")} bg="bg-red-600" border="border-red-800" py="py-14" rounded="rounded-5xl" fontSize="text-4xl" shadow="shadow-2xl" borderSize="border-b-20" icon={ThumbsDown} iconSize={64} gap="gap-4">ERROR</ActionButton>
                  </div>
              </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// VISTA: PANTALLA PRINCIPAL PROYECTOR
// ==========================================
const MainDisplay = ({ curso, modo = 'himno', singingMode = 'seccion', onBack, onHome }) => {
  const [students, setStudents] = useState([]);
  const [gameState, setGameState] = useState('lobby'); 
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [currentSectionData, setCurrentSectionData] = useState(null);
  const [activeLineIdx, setActiveLineIdx] = useState(0); 
  const [sessionPoints, setSessionPoints] = useState(0);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [polyrhythmRows, setPolyrhythmRows] = useState([]);
  const [polyCompas, setPolyCompas] = useState(4);
  const [evalPol, setEvalPol] = useState(Array(4).fill(null).map(() => ({ L: true, R: true })));
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(false);
  const [mundialResultType, setMundialResultType] = useState(null);
  const [slideMode, setSlideMode] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);

  const audioRef = useRef(null);
  const lastProcessedMsgId = useRef(""); 
  const turnStartTime = useRef(Date.now());
  const lyricsContainerRef = useRef(null);

  // Auto-scroll basado en la LÍNEA activa
  useEffect(() => {
      const activeElement = document.getElementById(`line-${activeLineIdx}`);
      if (activeElement && lyricsContainerRef.current) {
          activeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
  }, [activeLineIdx]);

  // Soplo al Celular
  useEffect(() => {
    if (modo === 'mundial' && slideMode) {
        update(ref(db, 'estado'), { gameState: 'slides', slideActual: slideIndex + 1, slideTotal: MUNDIAL_SLIDES.length });
    } else if (modo === 'mundial' && ['question_active', 'answering', 'result_mundial', 'summary'].includes(gameState)) {
        update(ref(db, 'estado'), {
            gameState,
            preguntaActual: currentQuestion?.question || "",
            respuestaActual: currentQuestion?.answer || "",
            flagActual: currentQuestion?.flag || "",
            estudianteActual: selectedStudent?.name || ""
        });
    } else if (gameState === 'playing' && currentSectionData && modo !== 'polirritmia') {
        let currentWord = "...";
        let found = false;
        currentSectionData.lines.forEach(line => {
            line.forEach(w => {
                if (!found && w.isHidden && !w.isRevealed) {
                    currentWord = w.text;
                    found = true;
                }
            });
        });
        update(ref(db, 'estado'), { palabraActual: currentWord });
    }
  }, [currentSectionData, gameState, modo, currentQuestion, slideMode, slideIndex]);

  const handleWordValidation = useCallback((input) => {
    if (!currentSectionData || gameState !== 'playing') return;
    
    let wordProcessed = false;

    setCurrentSectionData(prev => {
        if (!prev) return prev;
        
        let newLines = [...prev.lines];
        let foundInThisLine = false;

        newLines = newLines.map((line, lIdx) => {
            return line.map(w => {
                if (!wordProcessed && w.isHidden && !w.isRevealed) {
                    wordProcessed = true;
                    foundInThisLine = true;
                    let isCorrect = input === "CORRECTO";
                    return { ...w, isRevealed: true, status: isCorrect ? 'correct' : 'wrong' };
                }
                return w;
            });
        });

        // Verificamos si la línea actual se completó para mover el scroll
        const currentLine = newLines[activeLineIdx];
        const lineComplete = currentLine.every(w => !w.isHidden || w.isRevealed);
        
        if (lineComplete && activeLineIdx < newLines.length - 1) {
            setActiveLineIdx(prevIdx => prevIdx + 1);
        }

        return { ...prev, lines: newLines };
    });
  }, [currentSectionData, gameState, activeLineIdx]);

  const questionBank = curso === "1° Básico" ? MUNDIAL_QUESTIONS_1BASICO
    : esSexto(curso) ? MUNDIAL_QUESTIONS_6BASICO
    : MUNDIAL_QUESTIONS;

  const startSpinFlag = () => {
    if (isSpinning) return;
    remove(ref(db, 'remoto/mensaje'));
    setIsSpinning(true); setGameState('spinning_flag');
    let count = 0;
    const maxTicks = 30;
    const interval = setInterval(() => {
        setCurrentQuestion(questionBank[Math.floor(Math.random() * questionBank.length)]);
        if (count >= maxTicks) {
            clearInterval(interval);
            // La pregunta final sale de un mazo sin repetición (alcanza para todo el curso)
            setCurrentQuestion(sacarDelMazo(`${curso}:mundial`, questionBank, 1)[0]);
            setIsAnswerRevealed(false);
            setGameState('question_active');
            setIsSpinning(false);
        }
        count++;
    }, 80);
  };

  const startSpinStudent = useCallback(() => {
    const available = students.filter(s => !s.played);
    if (available.length === 0) return;
    remove(ref(db, 'remoto/mensaje'));
    setIsSpinning(true); setGameState('spinning_student');
    let count = 0;
    const maxTicks = 40;
    const pool = shuffleArray([...available]);
    const interval = setInterval(() => {
        const studentIndex = Math.floor(Math.random() * pool.length);
        setSelectedStudent(pool[studentIndex]);
        if (count >= maxTicks) {
            clearInterval(interval);
            setSelectedStudent(pool[Math.floor(Math.random() * pool.length)]);
            setIsAnswerRevealed(false);
            setGameState('answering');
            setIsSpinning(false);
        }
        count++;
    }, 70);
  }, [students]);

  const startSpin = () => {
    if (modo === 'mundial') { startSpinFlag(); return; }
    const available = students.filter(s => !s.played);
    if (isSpinning || available.length === 0) return;
    setIsSpinning(true); setGameState('spinning');
    let count = 0;
    const maxTicks = 40;

    // Barajado inicial para azar total REAL
    const pool = shuffleArray([...available]);

    const interval = setInterval(() => {
        const studentIndex = Math.floor(Math.random() * pool.length);
        setSelectedStudent(pool[studentIndex]);
        if (count >= maxTicks) {
            clearInterval(interval);
            // Selección final pura aleatoria
            setSelectedStudent(pool[Math.floor(Math.random() * pool.length)]);
            setGameState('announced');
            setIsSpinning(false);
        }
        count++;
    }, 70);
  };

  const startTurn = () => {
    turnStartTime.current = Date.now();
    remove(ref(db, 'remoto/mensaje'));
    setActiveLineIdx(0);
    setIsAudioPlaying(false);

    if (modo === 'polirritmia') {
        // 6° Básico: compás al azar (2/4, 4/4, 6/4) y figuras del curso (semicorcheas, silencios)
        const sexto = esSexto(curso);
        const beats = sexto ? COMPASES_6BASICO[Math.floor(Math.random() * COMPASES_6BASICO.length)] : 4;
        const figuras = sexto ? MUSICAL_FIGURES_6BASICO : undefined;
        setPolyCompas(beats);
        setPolyrhythmRows(Array.from({ length: 4 }, () => ({ left: generateBeatSequence(beats, figuras), right: generateBeatSequence(beats, figuras) })));
        const reset = Array(4).fill(null).map(() => ({ L: true, R: true }));
        set(ref(db, 'remoto/evalPol'), reset);
    } else {
        const source = modo === 'himno' ? HIMNO_ESTRUCTURA : KARAOKE_ESTRUCTURA;
        let targetSections = singingMode === 'completo' ? source : [shuffleArray([...source])[0]];
        
        setCurrentSectionData({
            title: singingMode === 'completo' ? "CANTO COMPLETO" : targetSections[0].title,
            lines: targetSections.flatMap(s => s.lines).map(lineText => {
                const words = lineText.split(' ');
                const eligible = words.map((w, i) => (w.replace(/[¡!¿?.,;:"']/g, "").length >= 3 ? i : -1)).filter(i => i !== -1);
                const toHideCount = Math.ceil(eligible.length * 0.5);
                const toHideIndices = new Set(shuffleArray(eligible).slice(0, toHideCount));
                return words.map((text, idx) => ({ text, isHidden: toHideIndices.has(idx), isRevealed: false, status: null }));
            })
        });
    }
    setGameState('playing');
  };

  const savePoints = useCallback((overrideScore = null) => {
    let finalScore;
    if (overrideScore !== null) {
        finalScore = overrideScore;
    } else if (modo === 'polirritmia') {
        finalScore = Math.round((evalPol.reduce((acc, r) => acc + (r.L?1:0) + (r.R?1:0), 0) / 8) * 100);
    } else {
        let total = 0, correct = 0;
        currentSectionData?.lines.forEach(l => l.forEach(w => { if (w.isHidden) { total++; if (w.status === 'correct') correct++; } }));
        finalScore = total > 0 ? Math.round((correct / total) * 100) : 100;
    }
    const cursoPath = curso.replace(/ /g, "_").toLowerCase();
    const studentIdx = NOMBRES_ESTUDIANTES[curso].indexOf(selectedStudent.name);
    if (studentIdx !== -1) {
        update(ref(db, `cursos/${cursoPath}/estudiantes/${studentIdx}`), { points: finalScore, played: true });
    }
    setSessionPoints(finalScore); setGameState('summary');
  }, [modo, evalPol, currentSectionData, curso, selectedStudent]);

  const showResultMundial = useCallback((type) => {
    const finalScore = type === 'gol' ? 100 : 0;
    setMundialResultType(type);
    setGameState('result_mundial');

    const cursoPath = curso.replace(/ /g, "_").toLowerCase();
    const studentIdx = NOMBRES_ESTUDIANTES[curso].indexOf(selectedStudent.name);
    if (studentIdx !== -1) {
        update(ref(db, `cursos/${cursoPath}/estudiantes/${studentIdx}`), { points: finalScore, played: true });
    }
    setSessionPoints(finalScore);

    setTimeout(() => setGameState('summary'), 3000);
  }, [curso, selectedStudent]);

  useEffect(() => {
    update(ref(db, 'estado'), { cursoActual: curso, modoActual: modo, gameState: 'lobby' });
    remove(ref(db, 'remoto/mensaje'));
    if (!curso) return;
    const unsub = suscribirEstudiantes(curso, setStudents);
    return () => unsub();
  }, [curso, modo]);

  const startSlides = () => {
    remove(ref(db, 'remoto/mensaje'));
    setSlideIndex(0);
    setSlideMode(true);
  };

  const advanceSlide = useCallback(() => {
    setSlideIndex(prev => {
        if (prev >= MUNDIAL_SLIDES.length - 1) {
            setSlideMode(false);
            return 0;
        }
        return prev + 1;
    });
  }, []);

  const retreatSlide = useCallback(() => {
    setSlideIndex(prev => Math.max(0, prev - 1));
  }, []);

  const endSlides = useCallback(() => {
    remove(ref(db, 'remoto/mensaje'));
    setSlideMode(false);
    setSlideIndex(0);
  }, []);

  // Refs siempre actualizadas para evitar closures obsoletas dentro del listener único de abajo
  const modoRef = useRef(modo);
  const handleWordValidationRef = useRef(handleWordValidation);
  const showResultMundialRef = useRef(showResultMundial);
  const startSpinStudentRef = useRef(startSpinStudent);
  const startSpinFlagRef = useRef(startSpinFlag);
  const advanceSlideRef = useRef(advanceSlide);
  const retreatSlideRef = useRef(retreatSlide);
  const endSlidesRef = useRef(endSlides);
  useEffect(() => { modoRef.current = modo; }, [modo]);
  useEffect(() => { handleWordValidationRef.current = handleWordValidation; }, [handleWordValidation]);
  useEffect(() => { showResultMundialRef.current = showResultMundial; }, [showResultMundial]);
  useEffect(() => { startSpinStudentRef.current = startSpinStudent; }, [startSpinStudent]);
  useEffect(() => { startSpinFlagRef.current = startSpinFlag; });
  useEffect(() => { advanceSlideRef.current = advanceSlide; }, [advanceSlide]);
  useEffect(() => { retreatSlideRef.current = retreatSlide; }, [retreatSlide]);
  useEffect(() => { endSlidesRef.current = endSlides; }, [endSlides]);

  const hasSyncedInitialMsg = useRef(false);

  useEffect(() => {
    const unsubEval = onValue(ref(db, 'remoto/evalPol'), (snap) => { if(snap.val()) setEvalPol(snap.val()); });
    const unsubMsg = onValue(ref(db, 'remoto/mensaje'), (snapshot) => {
      const data = snapshot.val();

      // Al montar, ignora cualquier mensaje ya existente (de una sesión anterior) en vez de re-ejecutarlo.
      if (!hasSyncedInitialMsg.current) {
        hasSyncedInitialMsg.current = true;
        lastProcessedMsgId.current = data?.timestamp || "";
        return;
      }

      if (data && data.timestamp && data.timestamp !== lastProcessedMsgId.current) {
        lastProcessedMsgId.current = data.timestamp;
        if (modoRef.current === 'mundial') {
            if (data.texto === "AVANZAR_SLIDE") advanceSlideRef.current();
            else if (data.texto === "RETROCEDER_SLIDE") retreatSlideRef.current();
            else if (data.texto === "FINALIZAR_SLIDES") endSlidesRef.current();
            else if (data.texto === "TERMINAR_JUEGO") startSpinStudentRef.current();
            else if (data.texto === "REVELAR") setIsAnswerRevealed(true);
            else if (data.texto === "SIGUIENTE_PREGUNTA") { setSelectedStudent(null); startSpinFlagRef.current(); }
            else if (data.texto === "GOL") showResultMundialRef.current('gol');
            else if (data.texto === "PALO") showResultMundialRef.current('palo');
        } else {
            handleWordValidationRef.current(data.texto);
        }
      }
    });
    return () => { unsubEval(); unsubMsg(); };
  }, []);

  return (
    <div className="flex flex-col h-full text-slate-900">
      <audio ref={audioRef} src={modo === 'himno' ? "/himno.mp3" : "/Voy Navegando, Navegando.mp3"} onEnded={() => setIsAudioPlaying(false)} />
      
      {modo === 'mundial' && slideMode && (
          <div className="fixed inset-0 z-[9999] flex flex-col text-center overflow-hidden animate-in fade-in duration-300 bg-slate-950 p-6 sm:p-10">
              <div key={slideIndex} className="flex-1 min-h-0 flex flex-col items-center justify-center animate-in zoom-in">
                  <p className="text-yellow-500 text-lg sm:text-xl font-black uppercase tracking-[0.3em] italic mb-6 sm:mb-10">
                      {MUNDIAL_SLIDES[slideIndex]?.title}
                  </p>
                  <p className="text-3xl sm:text-5xl lg:text-6xl font-black text-white leading-tight tracking-tight max-w-6xl px-4">
                      {MUNDIAL_SLIDES[slideIndex]?.body}
                  </p>
              </div>
              <div className="pt-6 text-slate-500 text-sm font-black uppercase tracking-[0.4em] italic">
                  Diapositiva {slideIndex + 1} / {MUNDIAL_SLIDES.length}
              </div>
          </div>
      )}

      {modo === 'mundial' && ['question_active', 'answering', 'result_mundial'].includes(gameState) && (
          <div className={`fixed inset-0 z-[9999] flex flex-col text-center overflow-hidden animate-in fade-in duration-300 ${gameState === 'result_mundial' ? (mundialResultType === 'gol' ? 'bg-green-600' : 'bg-red-600') : 'bg-slate-950'}`}>
              <div className="flex-1 flex flex-col items-center justify-center py-[10vh] px-6">
                  {gameState === 'result_mundial' ? (
                      <div className="animate-in zoom-in text-white">
                          <div className="text-[12rem] mb-10 drop-shadow-2xl animate-bounce leading-none">{mundialResultType === 'gol' ? '⚽' : '🥅'}</div>
                          <h2 className="text-6xl sm:text-[8rem] font-black uppercase italic tracking-tighter drop-shadow-2xl">{mundialResultType === 'gol' ? '¡GOLAZO!' : '¡AL PALO!'}</h2>
                          <p className="text-3xl font-black uppercase italic mt-8 opacity-80">{selectedStudent?.name}</p>
                      </div>
                  ) : (
                      <div className="max-w-5xl mx-auto animate-in zoom-in">
                          <div className="text-[10rem] mb-4 animate-bounce leading-none">{currentQuestion?.flag}</div>
                          {gameState === 'answering' && (
                              <div className="bg-blue-600/30 border-4 border-blue-500/50 rounded-full px-12 py-4 mb-8 inline-block animate-in slide-in-from-top">
                                  <span className="text-white text-2xl sm:text-3xl font-black uppercase italic tracking-widest">Penal para: <span className="text-yellow-400">{selectedStudent?.name}</span></span>
                              </div>
                          )}
                          <h2 className="text-5xl sm:text-6xl font-black text-white mb-16 leading-tight tracking-tight px-10">
                              {currentQuestion?.question}
                          </h2>
                          {gameState === 'question_active' && (
                              <div className="bg-white/5 border-4 border-dashed border-white/20 text-slate-400 p-12 rounded-3rem animate-pulse">
                                  <p className="text-2xl font-black uppercase tracking-widest italic">{curso === "1° Básico" ? "Dibuja tu respuesta en el cuaderno ✏️" : "Anota tu respuesta en el cuaderno 📝"}</p>
                              </div>
                          )}
                          {gameState === 'answering' && isAnswerRevealed && (
                              <div className="bg-green-500/20 border-4 border-green-500 text-green-300 p-10 rounded-3rem animate-in slide-in-from-bottom shadow-2xl">
                                  <h3 className="text-xl font-black uppercase tracking-[0.5em] mb-4 opacity-70">{curso === "1° Básico" ? "Idea de Respuesta" : "Respuesta Correcta"}</h3>
                                  <p className="text-4xl sm:text-5xl font-bold">{currentQuestion?.answer}</p>
                              </div>
                          )}
                      </div>
                  )}
              </div>
          </div>
      )}

      {isAudioPlaying && singingMode === 'completo' && (
          <div className="fixed inset-0 bg-slate-950 z-[9999] flex flex-col text-center overflow-hidden animate-in fade-in">
              <button onClick={() => { if(audioRef.current){audioRef.current.pause(); audioRef.current.currentTime=0;} setIsAudioPlaying(false); }} className="absolute top-8 right-8 text-white/20 hover:text-white p-4 z-[10001] transition-all"><X size={64}/></button>
              <div ref={lyricsContainerRef} className="flex-1 overflow-y-auto scrollbar-hide py-[45vh]">
                  <div className="max-w-7xl mx-auto space-y-12">
                  {currentSectionData?.lines.map((line, lIdx) => {
                      const active = lIdx === activeLineIdx;
                      return (
                          <div key={lIdx} id={`line-${lIdx}`} className={`transition-all duration-1000 px-10 ${active ? 'scale-110 opacity-100' : 'opacity-10'}`}>
                              <p className="text-4xl sm:text-[7vh] font-black flex flex-wrap gap-x-8 justify-center leading-tight tracking-tight text-white">
                                  {line.map((word, wIdx) => (
                                      <span key={wIdx} className={word.isHidden ? (word.isRevealed ? (word.status === 'correct' ? 'text-green-500' : 'text-red-500 opacity-50 line-through') : 'text-transparent border-b-10 border-white/20 min-w-[8rem]') : ''}>{word.text}</span>
                                  ))}
                              </p>
                          </div>
                      );
                  })}
                  </div>
              </div>
          </div>
      )}

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 order-1">
          {gameState === 'lobby' && modo === 'mundial' && (
            <div className="space-y-8 animate-in zoom-in">
              <button onClick={startSlides} className="w-full text-white text-xl sm:text-2xl font-black px-12 py-8 rounded-3rem border-b-8 shadow-2xl active:scale-95 transition-all bg-slate-800 border-slate-950 uppercase italic flex items-center justify-center gap-4"><Presentation size={32}/> VER DIAPOSITIVAS</button>
              <div className="bg-white rounded-4rem p-24 text-center shadow-2xl border flex flex-col items-center justify-center min-h-[600px]">
                <div className="bg-yellow-100 p-12 rounded-full mb-10 text-yellow-600"><Globe size={120} /></div>
                <h2 className="text-5xl font-black text-slate-900 mb-16 uppercase italic">¿Qué bandera sale?</h2>
                <button onClick={startSpin} className="text-white text-3xl font-black px-20 py-10 rounded-3rem border-b-18 shadow-2xl active:scale-95 transition-all bg-yellow-500 border-yellow-700 uppercase italic">GIRAR RULETA DE PREGUNTAS</button>
              </div>
            </div>
          )}

          {gameState === 'lobby' && modo !== 'mundial' && (
            <div className="bg-white rounded-4rem p-24 text-center shadow-2xl border flex flex-col items-center justify-center min-h-[600px] animate-in zoom-in">
              <Star size={120} className="text-red-600 animate-pulse mb-10" fill="currentColor" />
              <h2 className="text-5xl font-black text-slate-900 mb-16 uppercase italic">¿Quién pasa?</h2>
              <button onClick={startSpin} className="text-white text-3xl font-black px-20 py-10 rounded-3rem border-b-18 shadow-2xl active:scale-95 transition-all bg-red-600 border-red-900 uppercase italic">GIRAR RULETA</button>
            </div>
          )}

          {gameState === 'spinning' && (
            <div className="bg-slate-900 rounded-4rem p-24 text-center flex flex-col items-center justify-center min-h-[600px] border-15 border-slate-800 text-white">
              <h2 key={selectedStudent?.id} className="text-[6rem] font-black italic tracking-tighter animate-in fade-in zoom-in duration-75 uppercase truncate w-full px-10">{selectedStudent?.name}</h2>
            </div>
          )}

          {gameState === 'spinning_flag' && (
            <div className="bg-blue-950 rounded-4rem p-24 text-center flex flex-col items-center justify-center min-h-[600px] border-15 border-blue-900 text-white overflow-hidden">
              <h2 key={currentQuestion?.country} className="text-[10rem] animate-in fade-in zoom-in duration-75">{currentQuestion?.flag}</h2>
            </div>
          )}

          {gameState === 'spinning_student' && (
            <div className="bg-slate-900 rounded-4rem p-24 text-center flex flex-col items-center justify-center min-h-[600px] border-15 border-slate-800 text-white">
              <h2 key={selectedStudent?.id} className="text-[6rem] font-black italic tracking-tighter animate-in fade-in zoom-in duration-75 uppercase truncate w-full px-10">{selectedStudent?.name}</h2>
            </div>
          )}

          {gameState === 'announced' && (
            <div className={`rounded-4rem p-20 text-center text-white shadow-2xl flex flex-col items-center justify-center min-h-[600px] border-b-20 ${modo === 'himno' ? 'bg-red-600 border-red-900' : 'bg-green-600 border-green-900'}`}>
              <p className="text-2xl font-bold opacity-70 uppercase tracking-widest mb-16 italic">Turno de:</p>
              <h2 className="text-7xl font-black mb-20 drop-shadow-2xl uppercase italic">{selectedStudent?.name}</h2>
              <button onClick={startTurn} className="bg-white text-slate-900 px-16 py-10 rounded-3xl font-black text-5xl shadow-2xl hover:scale-105 transition-all italic uppercase">¡A JUGAR!</button>
            </div>
          )}

          {gameState === 'question_active' && modo === 'mundial' && (
            <div className="bg-white p-12 sm:p-20 rounded-4rem shadow-2xl border min-h-[600px] text-center flex flex-col items-center justify-center gap-10">
                <div className="bg-yellow-100 p-6 rounded-full text-yellow-600 mb-2 mx-auto w-fit"><Globe size={60} /></div>
                <h3 className="text-3xl font-black uppercase italic">Pregunta {currentQuestion?.flag} en pantalla grande</h3>
                <p className="text-2xl font-black uppercase tracking-widest italic text-slate-400">Cuando terminen de responder, presiona "Terminar Juego" en tu celular para sortear quién patea el penal.</p>
            </div>
          )}

          {gameState === 'answering' && modo === 'mundial' && (
            <div className="bg-white p-12 sm:p-20 rounded-4rem shadow-2xl border min-h-[600px] text-center flex flex-col items-center justify-center gap-10">
                <div className="bg-blue-100 p-6 rounded-full text-blue-600 mb-2 mx-auto w-fit"><Flag size={60} /></div>
                <h3 className="text-4xl sm:text-5xl font-black uppercase italic truncate">{selectedStudent?.name}</h3>
                <p className="text-2xl font-black uppercase tracking-widest italic text-slate-400">Pateando el penal en pantalla grande</p>
            </div>
          )}

          {gameState === 'result_mundial' && modo === 'mundial' && (
            <div className={`rounded-4rem p-20 text-center text-white shadow-2xl flex flex-col items-center justify-center min-h-[600px] border-b-20 ${mundialResultType === 'gol' ? 'bg-green-600 border-green-900' : 'bg-red-600 border-red-900'}`}>
              <div className="text-9xl mb-8">{mundialResultType === 'gol' ? '⚽' : '🥅'}</div>
              <h2 className="text-6xl font-black uppercase italic">{mundialResultType === 'gol' ? '¡GOLAZO!' : '¡AL PALO!'}</h2>
            </div>
          )}

          {gameState === 'playing' && modo !== 'mundial' && (
            <div className="space-y-12 animate-in fade-in">
              <div className={`p-10 rounded-[3.5rem] flex justify-between items-center border-b-8 shadow-2xl ${modo === 'himno' ? 'bg-slate-900 border-red-600' : 'bg-slate-900 border-green-600'}`}>
                <div className="flex items-center gap-10 text-white">
                    <div className={`${modo === 'himno' ? 'bg-red-600' : 'bg-green-600'} w-20 h-20 rounded-3xl flex items-center justify-center shadow-2xl`}>{(modo === 'himno' ? <Music size={56} /> : <Mic size={56}/>)}</div>
                    <div><h3 className="text-4xl sm:text-6xl font-black uppercase italic truncate">{selectedStudent?.name}</h3><span className="text-[10px] font-black uppercase opacity-60 tracking-widest">Control Manual de Avance</span></div>
                </div>
                {singingMode === 'completo' && (<button onClick={() => { if(audioRef.current) { audioRef.current.play(); setIsAudioPlaying(true); } }} className="bg-green-600 text-white p-8 rounded-full border-b-8 border-green-800 hover:scale-110 active:scale-95 transition-all"><PlayCircle size={48}/></button>)}
              </div>

              {modo === 'polirritmia' ? (
                <div className="bg-white p-12 sm:p-20 rounded-4rem shadow-2xl border flex flex-col gap-8 text-slate-900">
                    <div className="flex items-center justify-center gap-6 pb-6 border-b border-slate-100">
                        <CifraCompas beats={polyCompas} className="bg-slate-100 rounded-2xl px-5 py-3" />
                        <div className="text-left">
                            <p className="font-black uppercase italic text-2xl">Compás de {polyCompas}/4</p>
                            <p className="text-xs font-black uppercase tracking-widest text-slate-400">{polyCompas} tiempos por compás · cuenta el pulso en voz alta</p>
                        </div>
                    </div>
                    {polyrhythmRows.map((row, rIdx) => (
                        <div key={rIdx} className="flex gap-6 border-b border-slate-100 last:border-0 pb-8 last:pb-0 animate-in slide-in-from-bottom">
                            <div className="bg-slate-800 text-white w-12 h-12 flex items-center justify-center font-black rounded-2xl text-xl shadow-md">{rIdx + 1}</div>
                            <div className={`flex-1 p-6 rounded-[2.5rem] border-4 flex items-center gap-4 transition-all ${evalPol[rIdx]?.L === true ? 'bg-green-50 border-green-500' : evalPol[rIdx]?.L === false ? 'bg-red-50 border-red-500' : 'bg-slate-50 border-slate-200'}`}>
                                <Hand className="text-blue-600 -scale-x-100" size={40}/><div className="flex gap-2 overflow-x-auto">{row.left.map((fig, i) => <MusicNote key={i} type={fig.type} color="#2563eb" />)}</div>
                            </div>
                            <div className={`flex-1 p-6 rounded-[2.5rem] border-4 flex items-center gap-4 transition-all ${evalPol[rIdx]?.R === true ? 'bg-green-50 border-green-500' : evalPol[rIdx]?.R === false ? 'bg-red-50 border-red-500' : 'bg-slate-50 border-slate-200'}`}>
                                <Hand className="text-red-600" size={40}/><div className="flex gap-2 overflow-x-auto">{row.right.map((fig, i) => <MusicNote key={i} type={fig.type} color="#dc2626" />)}</div>
                            </div>
                        </div>
                    ))}
                </div>
              ) : (
                <div className="bg-white p-12 sm:p-20 rounded-4rem shadow-2xl border min-h-[450px] text-center">
                   <h4 className="font-black text-sm uppercase tracking-widest flex items-center gap-4 animate-pulse justify-center text-red-600 mb-10"><div className="w-3 h-3 rounded-full bg-red-600"></div> {currentSectionData?.title}</h4>
                   <div ref={lyricsContainerRef} className="max-h-[500px] overflow-y-auto scrollbar-hide space-y-12">
                   {currentSectionData?.lines.map((line, lIdx) => (
                      <div key={lIdx} id={`line-${lIdx}`} className={`transition-all duration-700 ${lIdx === activeLineIdx ? 'scale-105 opacity-100' : 'scale-90 opacity-20 blur-[1px]'}`}>
                          <p className="text-3xl sm:text-5xl font-black flex flex-wrap gap-x-6 justify-center leading-tight">
                              {line.map((word, wIdx) => (<span key={wIdx} className={word.isHidden ? (word.isRevealed ? (word.status === 'correct' ? 'text-green-600 bg-green-50' : 'text-red-500 bg-red-50 line-through opacity-50') : 'bg-slate-100 text-transparent border-b-4 border-slate-200 min-w-[5rem]') : 'text-slate-800'}>{word.text}</span>))}
                          </p>
                      </div>
                   ))}
                   </div>
                </div>
              )}

              <button onClick={() => savePoints()} className={`w-full py-10 rounded-3rem font-black text-3xl sm:text-5xl border-b-15 shadow-2xl transition-all italic uppercase text-white ${modo === 'himno' ? 'bg-red-600 border-red-900' : 'bg-blue-600 border-blue-900'}`}>Finalizar Turno</button>
            </div>
          )}

          {gameState === 'summary' && (
            <div className="bg-white rounded-5rem p-16 text-center shadow-2xl min-h-[600px] border animate-in zoom-in border-slate-100">
              <Award size={150} className="text-yellow-500 mb-12 mx-auto animate-bounce" />
              <h2 className="text-6xl font-black text-slate-900 mb-12 uppercase italic leading-none">{selectedStudent?.name}</h2>
              <div className="bg-red-600 text-white px-20 py-10 rounded-4rem text-[8rem] font-mono font-black mb-16 shadow-2xl leading-none">{sessionPoints}</div>
              {modo === 'mundial' ? (
                <button onClick={() => { setSelectedStudent(null); startSpinFlag(); }} className="bg-yellow-500 text-white px-20 py-10 rounded-2xl font-black text-4xl italic uppercase hover:scale-110 transition-transform border-b-8 border-yellow-700">Siguiente Pregunta</button>
              ) : (
                <button onClick={() => { setGameState('lobby'); setSelectedStudent(null); }} className="bg-slate-900 text-white px-20 py-10 rounded-2xl font-black text-4xl italic uppercase hover:scale-110 transition-transform">Siguiente</button>
              )}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 order-2 text-slate-900">
          <div className="bg-white rounded-3rem shadow-2xl border border-slate-100 overflow-hidden lg:sticky lg:top-32">
            <div className="p-8 bg-slate-900 text-white flex justify-between items-center border-b-8 border-red-600"><h3 className="font-black uppercase text-xl italic flex items-center gap-4"><Trophy className="text-yellow-400" size={32}/> RANKING</h3></div>
            <div className="max-h-125 lg:max-h-[750px] overflow-y-auto scrollbar-hide bg-white">
              {students.sort((a,b) => (b.points || 0) - (a.points || 0) || a.id - b.id).map((s, idx) => (
                <div key={s.id} className={`px-10 py-6 border-b flex items-center justify-between transition-all ${s.id === selectedStudent?.id ? 'bg-red-50 scale-105 z-10 shadow-xl' : 'hover:bg-slate-50'}`}>
                  <div className="flex items-center gap-6">
                    <span className={`text-2xl font-black w-10 ${idx < 3 ? 'text-red-600 text-4xl' : 'text-slate-100'}`}>{idx + 1}</span>
                    <div className="flex flex-col"><span className="font-black uppercase text-lg truncate w-32 leading-none mb-1 italic">{s.name}</span><span className={`text-[9px] font-black tracking-widest ${s.played ? 'text-green-500' : 'text-slate-400'}`}>{s.played ? 'PARTICIPÓ ✓' : 'PENDIENTE'}</span></div>
                  </div>
                  <div className="text-right font-mono font-black text-3xl text-slate-800">{s.played ? (s.points || 0) : 0}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const App = () => {
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedMode, setSelectedMode] = useState(null);
  const [role, setRole] = useState("display");
  const [juegoActivo, setJuegoActivo] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setRole(params.get("control") === "celular" ? "controller" : "display");
  }, []);

  if (role === "controller") return <RemoteControl />;
  if (!selectedCourse) return <CourseSelector onSelect={setSelectedCourse} />;
  
  return (
    <div className="min-h-screen bg-[#f1f5f9] flex flex-col">
      {!(juegoActivo && selectedCategory === 'aventura') && <GlobalNavbar 
        curso={selectedCourse} 
        actividad={selectedCategory} 
        onBack={() => {
            if (selectedMode) setSelectedMode(null);
            else if (selectedCategory) setSelectedCategory(null);
            else setSelectedCourse(null);
        }} 
        onHome={() => {
            setSelectedCourse(null);
            setSelectedCategory(null);
            setSelectedMode(null);
        }} 
      />}
      
      <main className="flex-1 overflow-y-auto">
        {!selectedCategory ? (
          <CategorySelector curso={selectedCourse} onSelectCategory={setSelectedCategory} />
        ) : selectedCategory === 'clases' ? (
          <ClasesDisplay />
        ) : selectedCategory === 'aventura' ? (
          <AventuraDisplay curso={selectedCourse} onJuegoActivo={setJuegoActivo} />
        ) : selectedCategory === 'notas' ? (
          <NotasDisplay curso={selectedCourse} />
        ) : (selectedCategory === 'himno' || selectedCategory === 'karaoke') && !selectedMode ? (
          <ModeSelector onSelect={setSelectedMode} />
        ) : (
          <MainDisplay
              curso={selectedCourse} 
              modo={selectedCategory} 
              singingMode={selectedMode} 
              onBack={() => setSelectedMode(null)}
              onHome={() => { setSelectedCourse(null); setSelectedCategory(null); setSelectedMode(null); }}
          />
        )}
      </main>
    </div>
  );
};

export default App;