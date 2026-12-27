// Catálogo de minijuegos. Para sumar uno: crear su clase, su vista y agregarlo acá.
import { Crates } from './crates.js';
import { Ice } from './ice.js';
import { Tiles } from './tiles.js';
import { Gol } from './gol.js';
import { Tanques } from './tanques.js';
import { Carrera } from './carrera.js';
import { Martillo } from './martillo.js';
import { Sala } from './sala.js';
import { Jefe } from './jefe.js';
export const GAMES = {
  gol: { sim: Gol, name: 'Chapa y gol', arena: 'La Fosa', color: '#c8431a', time: '1:50', music: 'parque', goal: 'Deslizate en tu máquina de choque y defendé tu arco. Cada gol te saca una vida.', win: 'Gana el último que conserva resistencia.',
    keys: [['A', 'Topetazo: la pelota sale mucho más rápido'], ['B', 'Mantené para imantar la pelota, soltá para disparar']], btns: { A: 'Topetazo', B: 'Imán' } },
  tanques: { sim: Tanques, name: 'Cañonazo', arena: 'Fábrica', color: '#c4801c', time: '1:40', music: 'fabrica', goal: 'Cazá a los otros tanques. Los tiros rebotan una vez y las cajas se rompen.', win: 'Gana el último tanque en pie.',
    keys: [['A', 'Disparar. Arrastrá el botón para apuntar'], ['B', 'Dejar una mina']], btns: { A: 'Disparar', B: 'Mina' } },
  carrera: { sim: Carrera, name: 'Derrape orbital', arena: 'Espacio', color: '#38a8c8', time: '7 vueltas', music: 'espacio', goal: 'Siete vueltas sin salirte de la pista. Derrapar carga el turbo.', win: 'Gana el primero que cruza la meta.',
    keys: [['A', 'Mantené para usar el turbo'], ['B', 'Usar el objeto guardado']], btns: { A: 'Turbo', B: 'Objeto' } },
  martillo: { sim: Martillo, name: 'Martillazo real', arena: 'Castillo', color: '#a8803a', time: '1:00', music: 'castillo', goal: 'Aplastá los cascos de tu color. Los dorados valen 3; los ajenos y las púas restan.', win: 'Gana quien suma más puntos.',
    keys: [['A', 'Martillazo. También aplasta rivales'], ['B', 'Saltar']], btns: { A: 'Martillo', B: 'Saltar' } },
  cajas: { sim: Crates, name: 'Batalla de cajas', arena: 'Selva', color: '#a8622e', time: '1:40', music: 'selva', goal: 'Reventá a los demás a cajazos. Tenés tres corazones.', win: 'Gana el último en pie.',
    keys: [['A', 'Agarrar. Con caja: mantené, apuntá y soltá'], ['B', 'Saltar. En el aire: esquive'], ['X', 'Empujar o patear. Con caja: soltarla']], btns: { A: 'Agarrar', B: 'Saltar', X: 'Empujar' } },
  hielo: { sim: Ice, name: 'Topetazo glacial', arena: 'Mundo helado', color: '#5f9ab8', time: '3 rondas', music: 'hielo', goal: 'Tirá a los demás del témpano con tu jabalí.', win: 'Gana quien suma más en 3 rondas.',
    keys: [['A', 'Mantené para cargar, soltá para embestir']], btns: { A: 'Embestir' } },
  pogo: { sim: Tiles, name: 'Pogo pintura', arena: 'Templo antiguo', color: '#a84a3a', time: '1:30', music: 'templo', goal: 'Pintá el piso con tu color. Si cerrás un borde, lo de adentro es tuyo.', win: 'Gana quien tiene más superficie. Las doradas valen 3.',
    keys: [['A', 'Pisotón: pinta 3×3 y voltea vecinos']], btns: { A: 'Pisotón' } },
};
// Fuera del catálogo de menús: la sala y el jefe de la Historia
const oculto = (k, v) => Object.defineProperty(GAMES, k, { value: v, enumerable: false });
oculto('sala', { sim: Sala, name: 'Las Ruinas', arena: 'Historia', color: '#a8803a', music: 'templo', keys: [], btns: { A: 'Entrar', B: 'Saltar' } });
oculto('jefe', { sim: Jefe, name: 'Yunque', arena: 'Jefe de las Ruinas', color: '#c2582a', time: '2:30', music: 'parque', goal: 'Es enorme y pega fuerte. Esquivá la embestida para que se estrelle contra la baranda.', win: 'Mareado recibe el doble de daño: ahí tirale cajas.', keys: [['A', 'Agarrar. Con caja: mantené, apuntá y soltá'], ['B', 'Saltar: esquiva la onda del pisotón'], ['X', 'Patear una caja']], btns: { A: 'Agarrar', B: 'Saltar', X: 'Empujar' } });
export const CHARS = {
  zorro: { name: 'Tizón', kind: 'Zorro cazador de ruinas', color: '#ff7a1f', bio: 'Busca problemas. Los encuentra.', pitch: .9 },
  oso: { name: 'Bombo', kind: 'Oso de demolición', color: '#a8693a', bio: 'No avisa dos veces.', pitch: .56 },
  lagarto: { name: 'Chispa', kind: 'Lagarto corredor', color: '#4fc22f', bio: 'Rápido, frío y mal perdedor.', pitch: 1.02 },
  mapache: { name: 'Tuerca', kind: 'Mapache mecánico', color: '#8d96a5', bio: 'Si explota, lo armó él.', pitch: .78 },
  toro: { name: 'Yunque', kind: 'Toro herrero', color: '#c2582a', bio: 'Era el guardián de las Ruinas. Hasta que perdió.', pitch: .46, lock: 'Vencelo en la Historia', perk: 'En la Historia arranca cada prueba con escudo.', boost: { shd: 9 } },
  pantera: { name: 'Sombra', kind: 'Pantera cazadora', color: '#38c8c8', bio: 'Cuando la ves, ya te pegó.', pitch: 1.12, lock: 'Ganá las 3 gemas y los 3 cristales de las Ruinas', perk: 'En la Historia arranca cada prueba a toda velocidad.', boost: { spd: 14 } },
};
export const PCOL = ['#d8322c', '#2f7fd8', '#3f9e45', '#e2a51c'], PNAME = ['Rojo', 'Azul', 'Verde', 'Amarillo'], POINTS = [5, 3, 2, 1];
