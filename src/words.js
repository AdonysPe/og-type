// Listas de palabras por idioma. Se mantienen como texto plano para editarlas con facilidad.
const fromText = (text) => text.trim().split(/\s+/);

export const WORDS = {
  es: fromText(`
  vida tiempo mundo casa trabajo mano forma parte lugar persona momento camino palabra
  historia noche punto nuevo siempre cada desde algo sobre hasta donde ahora mucho antes
  manera mismo aunque claro cerca luego poder hacer tener saber pensar mirar sentir
  escribir aprender ritmo tecla espacio texto calma foco seguir llegar volver empezar
  mejor pequeño grande bueno fácil rápido lento paso día tarde mañana libro gente idea
  aire mesa luz color frase voz signo sonido juego letra curso práctica prueba mente meta
  orden línea fondo vista serie cambio fuerza cuando mientras porque también entre hacia
  después además todavía pronto nunca aquí allá solo todos juntos
`),
  en: fromText(`
  time people year way day thing man world life hand part child eye woman place work week
  case point government company number group problem fact home water room mother area
  money story issue side kind head house service friend power hour game line end member
  law car city community name president team minute idea body information back parent face
  others level office door health person art war history party result change morning
  reason research girl guy moment air teacher force education foot boy age policy process
  music market sense nation plan interest death experience effect use class control care
  field development role effort rate heart drug show leader light voice wife police mind
  price report decision son view relationship town road arm difference value building
  action model season society tax director position player record paper space ground form
  event official matter center couple site project activity star table need court oil
  situation cost industry figure street image phone data picture practice word letter
  sentence keyboard rhythm focus speed accuracy learn improve write type read think begin
  finish start stop calm flow clear simple smooth daily better quick slow steady natural
  comfortable confident progress skill goal result measure session personal'.split(' 
`),
};

// Fragmentos para el modo código: cada token se escribe como una «palabra».
export const CODE_SNIPPETS = [
  'const total = items.reduce((sum, item) => sum + item.price, 0);',
  'if (user.isActive) { return user.name.trim(); }',
  'for (let i = 0; i < list.length; i++) { console.log(list[i]); }',
  'export function debounce(fn, ms) { let id; return (...args) => { clearTimeout(id); id = setTimeout(() => fn(...args), ms); }; }',
  'def greet(name): return f"hola, {name}"',
  'const res = await fetch(url); const data = await res.json();',
  'numbers = [n * 2 for n in range(10) if n % 2 == 0]',
  'document.querySelector(".btn").addEventListener("click", onClick);',
];

// Citas para el modo citas: mayúsculas y puntuación incluidas.
export const QUOTES = {
  es: [
    'La práctica no hace al maestro; la práctica constante, sí.',
    'Primero resuelve el problema. Después, escribe el código.',
    'Lo simple no es fácil, pero casi siempre vale la pena.',
    'Escribe despacio y bien; la velocidad llega sola.',
    'Cada tecla cuenta, sobre todo la que corriges.',
  ],
  en: [
    'Make it work, make it right, make it fast.',
    'Simplicity is prerequisite for reliability.',
    'First, solve the problem. Then, write the code.',
    'Slow is smooth, and smooth is fast.',
    'Practice does not make perfect; it makes permanent.',
  ],
};
