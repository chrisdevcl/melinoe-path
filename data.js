const gods = {
  zeus:       { name: 'Zeus',      icon: '⚡', type: 'Golpes rápidos',       color: 'linear-gradient(135deg,#fde68a,#fbbf24)' },
  poseidon:   { name: 'Poseidón',  icon: '🌊', type: 'Control y limpieza',   color: 'linear-gradient(135deg,#bae6fd,#67e8f9)' },
  hestia:     { name: 'Hestia',    icon: '🔥', type: 'Daño constante',       color: 'linear-gradient(135deg,#fdba74,#f87171)' },
  hephaestus: { name: 'Hefesto',   icon: '🔨', type: 'Daño extra',           color: 'linear-gradient(135deg,#d6d3d1,#a8a29e)' },
  aphrodite:  { name: 'Afrodita',  icon: '💗', type: 'Golpes fuertes',       color: 'linear-gradient(135deg,#fbcfe8,#fda4af)' },
  demeter:    { name: 'Deméter',   icon: '❄️', type: 'Control y seguridad',  color: 'linear-gradient(135deg,#dbeafe,#c4b5fd)' },
  apollo:     { name: 'Apolo',     icon: '☀️', type: 'Espacio y consistencia',color: 'linear-gradient(135deg,#fef3c7,#fde68a)' },
  hera:       { name: 'Hera',      icon: '👑', type: 'Builds planificadas',  color: 'linear-gradient(135deg,#ddd6fe,#f5d0fe)' },
  ares:       { name: 'Ares',      icon: '🗡️', type: 'Agresión',             color: 'linear-gradient(135deg,#fecdd3,#fdba74)' },
  hermes:     { name: 'Hermes',    icon: '💨', type: 'Fluidez',              color: 'linear-gradient(135deg,#d1fae5,#99f6e4)' },
  selene:     { name: 'Selene',    icon: '🌙', type: 'Hex y magia',          color: 'linear-gradient(135deg,#e0e7ff,#e2e8f0)' },
};

const allGodKeys = ['zeus','poseidon','hestia','hephaestus','aphrodite','demeter','apollo','hera','ares','hermes','selene'];

const rewards = {
  dios:     { name: 'Dios',              icon: '✨', desc: 'Más bendiciones para fortalecer tu build.' },
  martillo: { name: 'Martillo de Dédalo',icon: '🔨', desc: 'Mejora fuerte del arma. Muy valioso.' },
  granada:  { name: 'Granada',           icon: '🍎', desc: 'Mejora una bendición que ya tienes.' },
  corazon:  { name: 'Corazón',           icon: '❤️', desc: 'Más vida máxima.' },
  mana:     { name: 'Magia',             icon: '🔵', desc: 'Más apoyo para omega y hexes.' },
  monedas:  { name: 'Monedas',           icon: '🪙', desc: 'Sirven para comprar mejoras.' },
  caos:     { name: 'Caos',              icon: '🌀', desc: 'Riesgo a corto plazo con recompensa fuerte.' },
  selene:   { name: 'Selene',            icon: '🌙', desc: 'Opciones ligadas a hexes y magia.' },
};

const rewardKeys = Object.keys(rewards);

const weapons = [
  {
    id: 'axe', icon: '🪓', name: 'Hacha de Piedra Lunar',
    category: 'Pesada / golpe fuerte',
    playstyle: 'Lenta, poderosa, castiga ventanas con mucha fuerza.',
    speed: 30, burst: 96, control: 72, comfort: 57, coreStyle: 'heavy',
    aspects: [{
      id: 'melinoe', name: 'Aspecto de Melínoe', style: 'Pesada clásica', focus: 'Golpes fuertes',
      topGods: ['aphrodite','demeter','apollo','hera','ares'],
      buildTypes: {
        attack: { gods: ['aphrodite','demeter','apollo'], duo: ['aphrodite','demeter'], avoid: ['zeus'] },
        special:{ gods: ['apollo','hera','demeter'],      duo: ['hera','apollo'],        avoid: ['poseidon'] },
        cast:   { gods: ['apollo','demeter'],             duo: ['demeter','apollo'],     avoid: ['hestia'] },
        omega:  { gods: ['hera','demeter','selene'],      duo: ['hera','demeter'],       avoid: ['zeus'] },
      }
    }]
  },
  {
    id: 'blades', icon: '🗡️', name: 'Hojas Hermanas',
    category: 'Rápida / agresiva',
    playstyle: 'Combate cercano veloz.',
    speed: 95, burst: 78, control: 48, comfort: 52, coreStyle: 'rapid',
    aspects: [{
      id: 'melinoe', name: 'Aspecto de Melínoe', style: 'Rapidez pura', focus: 'Ataque rápido',
      topGods: ['zeus','poseidon','hestia','hephaestus','hermes'],
      buildTypes: {
        attack: { gods: ['zeus','poseidon','hestia'],      duo: ['zeus','poseidon'],    avoid: ['aphrodite'] },
        special:{ gods: ['hestia','poseidon','hephaestus'],duo: ['zeus','hestia'],      avoid: ['hera'] },
        cast:   { gods: ['demeter','apollo'],              duo: ['aphrodite','demeter'],avoid: ['ares'] },
        omega:  { gods: ['demeter','selene'],              duo: ['aphrodite','demeter'],avoid: ['poseidon'] },
      }
    }]
  },
  {
    id: 'staff', icon: '🪄', name: 'Báculo de la Bruja',
    category: 'Técnica / híbrida',
    playstyle: 'Segura, flexible, buena para empezar.',
    speed: 55, burst: 60, control: 78, comfort: 88, coreStyle: 'cast',
    aspects: [{
      id: 'melinoe', name: 'Aspecto de Melínoe', style: 'Equilibrado', focus: 'Ataque / control básico',
      topGods: ['apollo','demeter','hera','hermes'],
      buildTypes: {
        attack: { gods: ['apollo','demeter','aphrodite'],duo: ['apollo','demeter'],  avoid: ['zeus'] },
        special:{ gods: ['apollo','hera','demeter'],     duo: ['apollo','hera'],     avoid: ['hephaestus'] },
        cast:   { gods: ['apollo','demeter','selene'],   duo: ['apollo','demeter'],  avoid: ['ares'] },
        omega:  { gods: ['demeter','hera','selene'],     duo: ['hera','demeter'],    avoid: ['poseidon'] },
      }
    }]
  },
  {
    id: 'skull', icon: '💀', name: 'Cráneo Argénteo',
    category: 'Técnica / burst',
    playstyle: 'Munición y daño muy alto.',
    speed: 52, burst: 88, control: 72, comfort: 50, coreStyle: 'cast',
    aspects: [{
      id: 'melinoe', name: 'Aspecto de Melínoe', style: 'Equilibrado', focus: 'Burst base',
      topGods: ['hera','apollo','aphrodite','demeter'],
      buildTypes: {
        attack: { gods: ['hera','aphrodite','apollo'],  duo: ['hera','aphrodite'],   avoid: ['zeus'] },
        special:{ gods: ['apollo','hera','demeter'],    duo: ['hera','apollo'],      avoid: ['poseidon'] },
        cast:   { gods: ['apollo','demeter','selene'],  duo: ['demeter','apollo'],   avoid: ['hestia'] },
        omega:  { gods: ['hera','selene','demeter'],    duo: ['hera','demeter'],     avoid: ['zeus'] },
      }
    }]
  },
  {
    id: 'coat', icon: '🧥', name: 'Manto Negro',
    category: 'Híbrida / dinámica',
    playstyle: 'Combina combate cercano y presión a distancia.',
    speed: 84, burst: 76, control: 66, comfort: 64, coreStyle: 'rapid',
    aspects: [{
      id: 'melinoe', name: 'Aspecto de Melínoe', style: 'Híbrido base', focus: 'Ritmo y versatilidad',
      topGods: ['zeus','hestia','poseidon','aphrodite','demeter'],
      buildTypes: {
        attack: { gods: ['zeus','hestia','poseidon'],   duo: ['zeus','hestia'],      avoid: ['hera'] },
        special:{ gods: ['poseidon','hestia','hephaestus'],duo:['zeus','poseidon'],  avoid: ['ares'] },
        cast:   { gods: ['apollo','demeter'],           duo: ['aphrodite','demeter'],avoid: ['zeus'] },
        omega:  { gods: ['demeter','selene','hera'],    duo: ['aphrodite','demeter'],avoid: ['poseidon'] },
      }
    }]
  },
  {
    id: 'flames', icon: '🔥', name: 'Llamas Umbrales',
    category: 'Rápida / técnica',
    playstyle: 'Muchos impactos y posicionamiento.',
    speed: 92, burst: 58, control: 70, comfort: 60, coreStyle: 'rapid',
    aspects: [{
      id: 'melinoe', name: 'Aspecto de Melínoe', style: 'Volumen de impactos', focus: 'Ataque y presión',
      topGods: ['zeus','hestia','poseidon','hephaestus'],
      buildTypes: {
        attack: { gods: ['zeus','hestia','poseidon'],   duo: ['zeus','hestia'],      avoid: ['aphrodite'] },
        special:{ gods: ['hestia','hephaestus','poseidon'],duo:['zeus','poseidon'],  avoid: ['hera'] },
        cast:   { gods: ['apollo','demeter'],           duo: ['demeter','apollo'],   avoid: ['ares'] },
        omega:  { gods: ['demeter','selene'],           duo: ['demeter','apollo'],   avoid: ['poseidon'] },
      }
    }]
  },
];
