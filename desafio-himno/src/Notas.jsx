// ==========================================
// JUEGO: NOTAS EN EL PENTAGRAMA (6° Básico)
// Aparece una redonda en una posición al azar del pentagrama (llave de Sol)
// y el equipo elige el nombre de la nota.
// Cada equipo lee las 7 notas (Do a Si) una vez, en orden y registro al azar,
// sacadas de un mazo sin repetición: cada equipo recibe una lectura distinta.
// ==========================================
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ref, onValue, update, remove } from "firebase/database";
import { Music, Trophy, Users, Medal, Eye, RefreshCw, Rocket } from 'lucide-react';
import {
  db, NOMBRES_ESTUDIANTES, NOTAS_LLAVE_SOL, NOMBRES_NOTAS, TAMANO_EQUIPO,
  shuffleArray, sacarDelMazo, suscribirEstudiantes
} from './shared.js';
import { ActionButton, Pentagrama } from './components.jsx';

const RONDAS = NOMBRES_NOTAS.length; // 7 lecturas por equipo, una por cada nota

// Todas las formas de elegir una altura para cada nota (Do grave o agudo, etc.):
// 2^6 = 64 combinaciones. Salen de un mazo sin repetición, así que los 11
// equipos de 6° reciben lecturas distintas (y además en orden al azar).
const COMBINACIONES = NOMBRES_NOTAS.reduce((combos, nombre) => {
  const opciones = NOTAS_LLAVE_SOL.filter(n => n.nombre === nombre);
  return combos.flatMap(c => opciones.map(o => [...c, o]));
}, [[]]);
const PAUSA_RESPUESTA = 1700;

const porcentaje = (a, t) => (t > 0 ? Math.round((a / t) * 100) : 0);

export const NotasDisplay = ({ curso }) => {
  const [students, setStudents] = useState([]);
  const [fase, setFase] = useState('lobby'); // lobby → spinning → equipo → jugando → final
  const [equipo, setEquipo] = useState([]);
  const [rondas, setRondas] = useState([]);
  const [idx, setIdx] = useState(0);
  const [pick, setPick] = useState(null);
  const [aciertos, setAciertos] = useState(0);
  const [puntaje, setPuntaje] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);

  const timerRef = useRef(null);
  const lastMsgId = useRef("");
  const yaSincronizo = useRef(false);

  const nota = rondas[idx];
  const equipoIds = new Set(equipo.map(s => s.id));

  useEffect(() => () => clearTimeout(timerRef.current), []);

  useEffect(() => {
    update(ref(db, 'estado'), { cursoActual: curso, modoActual: 'notas', gameState: 'lobby' });
    remove(ref(db, 'remoto/mensaje'));
    if (!curso) return;
    const unsub = suscribirEstudiantes(curso, setStudents);
    return () => unsub();
  }, [curso]);

  // ── Ruleta: arma el equipo de 4, priorizando a quienes no han jugado ──
  const girarRuleta = useCallback(() => {
    if (isSpinning || students.length === 0) return;
    remove(ref(db, 'remoto/mensaje'));
    setIsSpinning(true);
    setFase('spinning');
    let ticks = 0;
    const interval = setInterval(() => {
      setEquipo(shuffleArray([...students]).slice(0, TAMANO_EQUIPO));
      if (ticks >= 30) {
        clearInterval(interval);
        const pendientes = shuffleArray(students.filter(s => !s.played));
        const resto = shuffleArray(students.filter(s => s.played));
        setEquipo([...pendientes, ...resto].slice(0, TAMANO_EQUIPO));
        setFase('equipo');
        setIsSpinning(false);
      }
      ticks++;
    }, 80);
  }, [students, isSpinning]);

  const comenzar = useCallback(() => {
    clearTimeout(timerRef.current);
    remove(ref(db, 'remoto/mensaje'));
    const [tanda] = sacarDelMazo(`${curso}:notas`, COMBINACIONES, 1);
    setRondas(shuffleArray([...tanda]));
    setIdx(0); setPick(null); setAciertos(0); setPuntaje(0);
    setFase('jugando');
  }, [curso]);

  const guardarPuntajes = useCallback((score) => {
    const cursoPath = curso.replace(/ /g, "_").toLowerCase();
    equipo.forEach(m => {
      const i = NOMBRES_ESTUDIANTES[curso].indexOf(m.name);
      if (i !== -1) update(ref(db, `cursos/${cursoPath}/estudiantes/${i}`), { points: score, played: true });
    });
  }, [curso, equipo]);

  const responder = useCallback((nombre) => {
    if (fase !== 'jugando' || pick !== null || !nota) return;
    const ok = nombre === nota.nombre;
    const total = aciertos + (ok ? 1 : 0);
    setPick(nombre);
    setAciertos(total);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (idx >= rondas.length - 1) {
        const score = porcentaje(total, rondas.length);
        setPuntaje(score);
        guardarPuntajes(score);
        setFase('final');
      } else {
        setIdx(i => i + 1);
        setPick(null);
      }
    }, PAUSA_RESPUESTA);
  }, [fase, pick, nota, aciertos, idx, rondas, guardarPuntajes]);

  const nuevoEquipo = useCallback(() => {
    clearTimeout(timerRef.current);
    remove(ref(db, 'remoto/mensaje'));
    setEquipo([]); setRondas([]); setIdx(0); setPick(null); setAciertos(0); setPuntaje(0);
    setFase('lobby');
  }, []);

  // ── Estado para el celular ──
  useEffect(() => {
    update(ref(db, 'estado'), {
      cursoActual: curso || "",
      modoActual: 'notas',
      gameState: fase,
      ntEquipo: equipo.map(s => s.name).join(' · ') || "",
      ntRonda: fase === 'jugando' ? `${idx + 1}/${rondas.length}` : "",
      ntRespuesta: fase === 'jugando' && nota ? nota.nombre : "",
      ntLugar: fase === 'jugando' && nota ? nota.lugar : "",
      ntRespondida: pick !== null,
      ntPuntaje: puntaje
    });
  }, [fase, equipo, idx, rondas, nota, pick, puntaje, curso]);

  // ── Control remoto (refs para no leer closures viejas) ──
  const acciones = { girarRuleta, comenzar, responder, nuevoEquipo };
  const accionesRef = useRef(acciones);
  accionesRef.current = acciones;

  useEffect(() => {
    const unsub = onValue(ref(db, 'remoto/mensaje'), (snapshot) => {
      const data = snapshot.val();
      if (!yaSincronizo.current) {
        yaSincronizo.current = true;
        lastMsgId.current = data?.timestamp || "";
        return;
      }
      if (!data?.timestamp || data.timestamp === lastMsgId.current) return;
      lastMsgId.current = data.timestamp;
      const a = accionesRef.current;
      const texto = data.texto || "";
      if (texto === 'NT_GIRAR') a.girarRuleta();
      else if (texto === 'NT_COMENZAR') a.comenzar();
      else if (texto === 'NT_NUEVO_EQUIPO') a.nuevoEquipo();
      else if (texto.startsWith('NT_NOTA_')) a.responder(texto.slice('NT_NOTA_'.length));
    });
    return () => unsub();
  }, []);

  const acerto = pick !== null && nota && pick === nota.nombre;

  return (
    <div className="flex flex-col h-full text-slate-900">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 w-full px-2">
        <div className="lg:col-span-8 order-1 space-y-8">

          {fase === 'lobby' && (
            <div className="bg-white rounded-4rem p-16 sm:p-24 text-center shadow-2xl border flex flex-col items-center justify-center min-h-[600px] animate-in zoom-in">
              <div className="bg-teal-100 p-12 rounded-full mb-10 text-teal-600"><Music size={110} /></div>
              <h2 className="text-5xl font-black text-slate-900 mb-4 uppercase italic">Notas en el pentagrama</h2>
              <p className="text-slate-400 font-black uppercase tracking-[0.3em] text-xs italic mb-6">
                Llave de Sol · {RONDAS} notas por equipo · equipos de {TAMANO_EQUIPO}
              </p>
              <p className="text-lg font-bold text-slate-500 max-w-2xl mb-12">
                Aparece una redonda en el pentagrama. El equipo conversa y elige qué nota es.
                Cada equipo lee Do, Re, Mi, Fa, Sol, La y Si en un orden y una altura distintos.
              </p>
              <button
                onClick={girarRuleta}
                disabled={students.length === 0}
                className={`text-white text-3xl font-black px-20 py-10 rounded-3rem border-b-18 shadow-2xl transition-all uppercase italic ${
                  students.length === 0 ? 'bg-slate-300 border-slate-400 cursor-wait animate-pulse' : 'bg-teal-600 border-teal-900 active:scale-95'
                }`}
              >
                {students.length === 0 ? 'CARGANDO CURSO...' : 'GIRAR RULETA DE EQUIPOS'}
              </button>
            </div>
          )}

          {fase === 'spinning' && (
            <div className="bg-slate-900 rounded-4rem p-16 text-center flex flex-col items-center justify-center min-h-[600px] border-15 border-slate-800 text-white">
              <Users size={60} className="mb-10 text-teal-400 animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full">
                {equipo.map((s, i) => (
                  <div key={`${s.id}-${i}`} className="bg-slate-800 rounded-3xl py-8 px-6 animate-in fade-in zoom-in duration-75">
                    <span className="text-2xl sm:text-3xl font-black italic uppercase truncate block">{s.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {fase === 'equipo' && (
            <div className="bg-teal-600 border-teal-900 rounded-4rem p-14 text-center text-white shadow-2xl flex flex-col items-center justify-center min-h-[600px] border-b-20 animate-in zoom-in">
              <p className="text-2xl font-bold opacity-70 uppercase tracking-widest mb-10 italic">Equipo lector</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 w-full mb-14">
                {equipo.map((s, i) => (
                  <div key={s.id} className="bg-white/10 rounded-3xl py-7 px-6 flex items-center gap-4 border-b-4 border-white/10">
                    <span className="bg-white text-teal-700 w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center font-black text-xl">{i + 1}</span>
                    <span className="text-2xl font-black italic uppercase truncate">{s.name}</span>
                  </div>
                ))}
              </div>
              <button onClick={comenzar} className="bg-white text-teal-700 px-16 py-10 rounded-3xl font-black text-4xl sm:text-5xl shadow-2xl hover:scale-105 transition-all italic uppercase">¡A LEER!</button>
            </div>
          )}

          {fase === 'jugando' && nota && (
            <div className="bg-white p-8 sm:p-14 rounded-4rem shadow-2xl border flex flex-col items-center animate-in fade-in">
              <div className="w-full flex items-center justify-between mb-6">
                <span className="bg-teal-100 text-teal-700 px-6 py-3 rounded-full font-black uppercase italic text-xs tracking-widest">¿Qué nota es?</span>
                <span className="font-mono font-black text-slate-300 text-2xl">{idx + 1}/{rondas.length}</span>
              </div>

              <div key={idx} className="w-full flex justify-center mb-8 animate-in zoom-in">
                <Pentagrama
                  pos={nota.pos}
                  figura="redonda"
                  className="w-full max-w-3xl"
                  color={pick === null ? '#0f172a' : acerto ? '#16a34a' : '#dc2626'}
                />
              </div>

              {pick === null ? (
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-3 w-full">
                  {NOMBRES_NOTAS.map(n => (
                    <button key={n} onClick={() => responder(n)} className="bg-teal-600 border-teal-900 text-white py-8 rounded-3xl font-black text-2xl sm:text-3xl border-b-8 shadow-xl active:scale-95 transition-all uppercase italic">
                      {n}
                    </button>
                  ))}
                </div>
              ) : (
                <div className={`w-full py-10 rounded-3rem text-center text-white font-black uppercase italic shadow-2xl animate-in zoom-in ${acerto ? 'bg-green-600' : 'bg-red-600'}`}>
                  <div className="text-6xl mb-3">{acerto ? '✅' : '❌'}</div>
                  <p className="text-3xl">Es {nota.nombre}</p>
                  <p className="text-lg opacity-80 mt-2 normal-case not-italic">({nota.lugar})</p>
                </div>
              )}

              <div className="flex gap-2 mt-8">
                {rondas.map((_, i) => (
                  <span key={i} className={`w-4 h-4 rounded-full ${i < idx ? 'bg-teal-500' : i === idx ? 'bg-teal-700 scale-125' : 'bg-slate-200'}`} />
                ))}
              </div>
            </div>
          )}

          {fase === 'final' && (
            <div className="bg-white rounded-5rem p-14 text-center shadow-2xl border border-slate-100 animate-in zoom-in">
              <div className="text-[8rem] leading-none mb-4">{puntaje >= 90 ? '🥇' : puntaje >= 70 ? '🥈' : puntaje >= 60 ? '🥉' : '💪'}</div>
              <p className="text-slate-400 font-black uppercase tracking-[0.3em] text-xs italic mb-4">{aciertos} de {rondas.length} notas correctas</p>
              <div className={`text-white px-16 py-8 rounded-4rem text-[7rem] font-mono font-black mb-10 shadow-2xl leading-none ${puntaje >= 60 ? 'bg-green-600' : 'bg-red-600'}`}>{puntaje}</div>
              <div className="bg-teal-50 rounded-3rem p-8 mb-10">
                <p className="text-teal-500 font-black uppercase tracking-[0.3em] text-[10px] italic mb-4">Puntos guardados para el equipo</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {equipo.map(s => (
                    <div key={s.id} className="bg-white rounded-2xl py-4 px-5 font-black uppercase italic text-slate-700 truncate flex items-center gap-3">
                      <Medal size={18} className="text-teal-500 shrink-0" /> {s.name}
                    </div>
                  ))}
                </div>
              </div>
              <button onClick={nuevoEquipo} className="w-full bg-teal-600 text-white px-10 py-9 rounded-3rem font-black text-3xl sm:text-4xl italic uppercase border-b-12 border-teal-900 hover:scale-105 transition-all flex items-center justify-center gap-4">
                <Users size={38} /> NUEVO EQUIPO
              </button>
            </div>
          )}
        </div>

        {/* Ranking */}
        <div className="lg:col-span-4 order-2 text-slate-900">
          <div className="bg-white rounded-3rem shadow-2xl border border-slate-100 overflow-hidden lg:sticky lg:top-32">
            <div className="p-8 bg-slate-900 text-white flex justify-between items-center border-b-8 border-teal-600">
              <h3 className="font-black uppercase text-xl italic flex items-center gap-4"><Trophy className="text-yellow-400" size={32} /> RANKING</h3>
            </div>
            <div className="max-h-125 lg:max-h-[750px] overflow-y-auto scrollbar-hide bg-white">
              {[...students].sort((a, b) => (b.points || 0) - (a.points || 0) || a.id - b.id).map((s, i) => (
                <div key={s.id} className={`px-10 py-6 border-b flex items-center justify-between transition-all ${equipoIds.has(s.id) ? 'bg-teal-50 scale-105 z-10 shadow-xl' : 'hover:bg-slate-50'}`}>
                  <div className="flex items-center gap-6">
                    <span className={`text-2xl font-black w-10 ${i < 3 ? 'text-teal-600 text-4xl' : 'text-slate-100'}`}>{i + 1}</span>
                    <div className="flex flex-col">
                      <span className="font-black uppercase text-lg truncate w-32 leading-none mb-1 italic">{s.name}</span>
                      <span className={`text-[9px] font-black tracking-widest ${s.played ? 'text-green-500' : 'text-slate-400'}`}>{s.played ? 'PARTICIPÓ ✓' : 'PENDIENTE'}</span>
                    </div>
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

// ==========================================
// CELULAR: el profe toca la nota que dice el equipo
// ==========================================
export const NotasRemote = ({ appState, sendAction }) => {
  const fase = appState.gameState;
  return (
    <div className="space-y-5">
      <div className="bg-teal-600/20 border border-teal-500/40 rounded-2xl px-5 py-3 flex items-center justify-between">
        <span className="text-teal-300 text-[10px] font-black uppercase tracking-widest">Notas</span>
        <span className="text-white text-[10px] font-black uppercase italic truncate ml-3">{appState.ntEquipo || 'Sin equipo'}</span>
      </div>

      {fase === 'lobby' && (
        <ActionButton onClick={() => sendAction("NT_GIRAR")} bg="bg-teal-600" border="border-teal-900" py="py-10" fontSize="text-2xl" icon={Users} iconSize={30}>GIRAR RULETA DE EQUIPOS</ActionButton>
      )}

      {fase === 'spinning' && (
        <p className="text-center text-slate-500 font-black uppercase text-[10px] tracking-widest italic py-10 animate-pulse">Sorteando equipo...</p>
      )}

      {fase === 'equipo' && (
        <>
          <ActionButton onClick={() => sendAction("NT_COMENZAR")} bg="bg-teal-600" border="border-teal-900" py="py-8" icon={Rocket} iconSize={26}>¡A LEER!</ActionButton>
          <ActionButton onClick={() => sendAction("NT_GIRAR")} bg="bg-slate-700" border="border-slate-900" py="py-5" fontSize="text-sm" icon={RefreshCw} iconSize={18}>SORTEAR OTRO EQUIPO</ActionButton>
        </>
      )}

      {fase === 'jugando' && (
        <>
          <div className="bg-white/5 border-2 border-dashed border-white/20 p-6 rounded-3xl text-left">
            <div className="flex items-center justify-between mb-3">
              <p className="text-green-400 text-[10px] font-black uppercase tracking-widest flex items-center gap-2"><Eye size={12} /> Para el profe</p>
              <span className="text-white/50 text-[10px] font-mono font-black">{appState.ntRonda}</span>
            </div>
            <h3 className="text-green-300 text-4xl font-black uppercase italic">{appState.ntRespuesta}</h3>
            <p className="text-slate-400 text-xs font-bold mt-1">{appState.ntLugar}</p>
          </div>
          <p className="text-center text-slate-500 font-black uppercase text-[10px] tracking-widest italic">Toca la nota que dice el equipo</p>
          <div className="grid grid-cols-4 gap-2">
            {NOMBRES_NOTAS.map(n => (
              <button
                key={n}
                disabled={appState.ntRespondida}
                onClick={() => sendAction(`NT_NOTA_${n}`)}
                className={`py-6 rounded-2xl font-black text-lg border-b-4 ${appState.ntRespondida ? 'bg-slate-800 border-slate-900 text-slate-600' : 'bg-teal-600 border-teal-900 text-white active:scale-95'}`}
              >
                {n}
              </button>
            ))}
          </div>
        </>
      )}

      {fase === 'final' && (
        <>
          <div className="bg-white/5 border-2 border-dashed border-white/20 p-6 rounded-3xl text-left">
            <p className="text-yellow-400 text-[10px] font-black uppercase tracking-widest mb-1">Lectura completa</p>
            <h3 className="text-white text-5xl font-mono font-black">{appState.ntPuntaje}</h3>
          </div>
          <ActionButton onClick={() => sendAction("NT_NUEVO_EQUIPO")} bg="bg-teal-600" border="border-teal-900" py="py-8" icon={Users} iconSize={26}>NUEVO EQUIPO</ActionButton>
        </>
      )}
    </div>
  );
};
