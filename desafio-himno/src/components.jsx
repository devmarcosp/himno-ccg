// ==========================================
// COMPONENTES COMPARTIDOS
// Piezas de UI que usan más de una actividad.
// ==========================================
import React from 'react';

export const MusicNote = ({ type, color = "currentColor" }) => {
  const baseClass = "flex items-center justify-center p-1";
  switch (type) {
    case 'Redonda': return (<div className={baseClass}><svg viewBox="0 0 100 60" className="w-14 h-8"><ellipse cx="50" cy="30" rx="35" ry="22" fill="none" stroke={color} strokeWidth="12" transform="rotate(-20 50 30)" /></svg></div>);
    case 'Blanca': return (<div className={baseClass}><svg viewBox="0 0 80 140" className="w-10 h-16"><ellipse cx="30" cy="110" rx="22" ry="16" fill="none" stroke={color} strokeWidth="12" transform="rotate(-20 30 110)" /><path d="M52 10 L52 105" stroke={color} strokeWidth="12" strokeLinecap="round" /></svg></div>);
    case 'Negra': return (<div className={baseClass}><svg viewBox="0 0 80 140" className="w-10 h-16"><ellipse cx="30" cy="110" rx="22" ry="16" fill={color} transform="rotate(-20 30 110)" /><path d="M52 10 L52 105" stroke={color} strokeWidth="12" strokeLinecap="round" /></svg></div>);
    case 'Corcheas': return (<div className={baseClass}><svg viewBox="0 0 140 140" className="w-16 h-16"><ellipse cx="25" cy="110" rx="18" ry="12" fill={color} transform="rotate(-20 25 110)" /><path d="M42 20 L42 105" stroke={color} strokeWidth="12" /><ellipse cx="95" cy="110" rx="18" ry="12" fill={color} transform="rotate(-20 95 110)" /><path d="M112 20 L112 105" stroke={color} strokeWidth="12" /><path d="M42 25 L112 25" stroke={color} strokeWidth="16" /></svg></div>);
    // 4 semicorcheas (1 tiempo): doble barra
    case 'Semicorcheas': return (<div className={baseClass}><svg viewBox="0 0 230 140" className="w-24 h-16">{[20, 75, 130, 185].map(x => (<g key={x}><ellipse cx={x} cy="112" rx="16" ry="11" fill={color} transform={`rotate(-20 ${x} 112)`} /><path d={`M${x + 15} 20 L${x + 15} 108`} stroke={color} strokeWidth="10" /></g>))}<path d="M35 25 L200 25" stroke={color} strokeWidth="14" /><path d="M35 50 L200 50" stroke={color} strokeWidth="14" /></svg></div>);
    // 1 corchea + 2 semicorcheas (1 tiempo)
    case 'CorcheaSemis': return (<div className={baseClass}><svg viewBox="0 0 175 140" className="w-20 h-16">{[20, 75, 130].map(x => (<g key={x}><ellipse cx={x} cy="112" rx="16" ry="11" fill={color} transform={`rotate(-20 ${x} 112)`} /><path d={`M${x + 15} 20 L${x + 15} 108`} stroke={color} strokeWidth="10" /></g>))}<path d="M35 25 L145 25" stroke={color} strokeWidth="14" /><path d="M90 50 L145 50" stroke={color} strokeWidth="14" /></svg></div>);
    // Silencio de negra (1 tiempo)
    case 'SilencioNegra': return (<div className={baseClass}><svg viewBox="0 0 80 140" className="w-10 h-16"><path d="M30 15 L52 45 L32 70 L54 98 C40 92 26 98 36 125" fill="none" stroke={color} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" /></svg></div>);
    // Figuras sueltas con corchetes: corchea (1), semicorchea (2), fusa (3), semifusa (4)
    case 'Corchea': case 'Semicorchea': case 'Fusa': case 'Semifusa': {
      const n = { Corchea: 1, Semicorchea: 2, Fusa: 3, Semifusa: 4 }[type];
      return (<div className={baseClass}><svg viewBox="0 0 100 140" className="w-12 h-16"><ellipse cx="30" cy="110" rx="22" ry="16" fill={color} transform="rotate(-20 30 110)" /><path d="M50 8 L50 105" stroke={color} strokeWidth="10" strokeLinecap="round" />{Array.from({ length: n }, (_, k) => (<path key={k} d={`M50 ${10 + k * 17} C 62 ${22 + k * 17}, 84 ${30 + k * 17}, 76 ${56 + k * 17}`} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" />))}</svg></div>);
    }
    default: return null;
  }
};

// Cifra indicadora de compás (2/4, 4/4, 6/4)
export const CifraCompas = ({ beats, className = "" }) => (
  <div className={`flex flex-col items-center justify-center font-black font-serif leading-none text-slate-900 ${className}`}>
    <span className="text-3xl sm:text-4xl">{beats}</span>
    <span className="w-8 h-[3px] bg-slate-900 my-0.5" />
    <span className="text-3xl sm:text-4xl">4</span>
  </div>
);

// Pentagrama en llave de Sol con una nota.
// `pos` = posición desde la 1ª línea (Mi4 = 0, Fa4 = 1, Sol4 = 2 ... ; Do4 = -2).
// `figura`: 'negra' (con plica) o 'redonda' (cabeza hueca, sin plica).
export const Pentagrama = ({ pos, color = "#0f172a", figura = "negra", className = "w-full max-w-xl" }) => {
  const base = 120, paso = 9;               // 1ª línea en y=120, medio espacio = 9px
  const y = base - pos * paso;
  const x = 235;
  const lineas = [0, 2, 4, 6, 8].map(p => base - p * paso);
  const adicionales = [];
  for (let p = -2; p >= pos; p -= 2) adicionales.push(base - p * paso);
  for (let p = 10; p <= pos; p += 2) adicionales.push(base - p * paso);
  const plicaArriba = pos < 4;
  return (
    <svg viewBox="0 0 360 190" className={className} role="img" aria-label="Nota en el pentagrama">
      {lineas.map(ly => <line key={ly} x1="10" x2="350" y1={ly} y2={ly} stroke="#334155" strokeWidth="2.5" />)}
      <text x="14" y={base + 21} fontSize="168" fill="#0f172a" fontFamily="'Noto Music','Bravura','Segoe UI Symbol','Apple Symbols',serif">𝄞</text>
      {adicionales.map(ly => <line key={`a${ly}`} x1={x - 24} x2={x + 24} y1={ly} y2={ly} stroke="#334155" strokeWidth="2.5" />)}
      {figura === 'redonda'
        ? <ellipse cx={x} cy={y} rx="13.5" ry="8.5" fill="none" stroke={color} strokeWidth="5" transform={`rotate(-25 ${x} ${y})`} />
        : <ellipse cx={x} cy={y} rx="13" ry="9.5" fill={color} transform={`rotate(-20 ${x} ${y})`} />}
      {figura === 'redonda' ? null : plicaArriba
        ? <line x1={x + 12} x2={x + 12} y1={y - 3} y2={y - 62} stroke={color} strokeWidth="3.5" />
        : <line x1={x - 12} x2={x - 12} y1={y + 3} y2={y + 62} stroke={color} strokeWidth="3.5" />}
    </svg>
  );
};

export const ActionButton = ({
  onClick,
  bg,
  border,
  textColor = "text-white",
  py = "py-8",
  rounded = "rounded-3xl",
  fontSize = "text-2xl",
  shadow = "shadow-lg",
  borderSize = "border-b-8",
  icon,
  iconSize = 20,
  gap = "gap-3",
  children,
}) => {
  const I = icon;
  return (
    <button
      onClick={onClick}
      className={`w-full ${bg} ${textColor} ${py} ${rounded} font-black ${fontSize} ${shadow} ${borderSize} ${border} active:scale-95 flex items-center justify-center ${gap}`}
    >
      {I && <I size={iconSize} />}
      {children}
    </button>
  );
};
