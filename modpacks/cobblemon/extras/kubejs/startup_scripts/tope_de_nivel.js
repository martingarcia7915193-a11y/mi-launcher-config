// Tope de nivel por medallas (Cobblemon 1.8.4 + KubeJS)
//
// Cada medalla es un "tag" del jugador. La misión de FTB Quests del gimnasio
// lo da con un comando de recompensa:  /tag {p} add medalla_roca
// El tope del jugador es el más alto de las medallas que tiene; sin ninguna, TOPE_INICIAL.
//
// Con el tope:
//  - los Pokémon dejan de ganar experiencia al llegar al tope (y no se pueden usar caramelos),
//  - si llevás en el equipo un Pokémon por encima del tope, los combates contra
//    entrenadores (NPC, RCT) y jugadores no empiezan.
// En el juego, /tope muestra tu tope y tus medallas (server_scripts/tope_comando.js).
//
// Es un script de inicio: los cambios se ven al reiniciar el juego.

const TOPE_INICIAL = 15

// medalla (tag) -> nivel máximo con esa medalla
const TOPES = {
  medalla_roca: 20,
  // medalla_cascada: 25,
  // medalla_trueno: 30,
}

// true: con un Pokémon por encima del tope tampoco se puede pelear contra salvajes
const BLOQUEAR_SALVAJES = false

// En creativo no hay tope (para armar el mundo y probar)
const SIN_TOPE_EN_CREATIVO = true

const McTexto = Java.loadClass('net.minecraft.network.chat.Component')

function topeDe(player) {
  if (SIN_TOPE_EN_CREATIVO && player.isCreative()) return 100
  let tope = TOPE_INICIAL
  const tags = player.getTags()
  for (let medalla in TOPES) {
    if (tags.contains(medalla) && TOPES[medalla] > tope) tope = TOPES[medalla]
  }
  return tope
}

function medallasDe(player) {
  const tags = player.getTags()
  const tiene = []
  for (let medalla in TOPES) {
    if (tags.contains(medalla)) tiene.push(medalla)
  }
  return tiene
}

function avisar(player, texto) {
  player.displayClientMessage(McTexto.literal(texto), true)
}

// Experiencia: frena en el tope.
function alGanarExperiencia(event) {
  const pokemon = event.getPokemon()
  const player = pokemon.getOwnerPlayer()
  if (player == null) return
  const tope = topeDe(player)
  if (pokemon.getLevel() >= tope) {
    event.cancel()
    return
  }
  const hastaElTope = pokemon.getExperienceGroup().getExperience(tope) - pokemon.getExperience()
  if (event.getExperience() > hastaElTope) event.setExperience(Math.max(0, hastaElTope))
}

// Caramelos de experiencia: no se usan en un Pokémon que ya está en el tope.
function alUsarCaramelo(event) {
  const player = event.getPlayer()
  const tope = topeDe(player)
  if (event.getPokemon().getLevel() >= tope) {
    event.cancel()
    avisar(player, '§cTu tope de nivel es ' + tope + '. Conseguí la próxima medalla para subirlo.')
  }
}

// Combates: nadie entra con un Pokémon por encima de su tope.
function alEmpezarCombate(event) {
  const battle = event.getBattle()
  if (battle.isPvW() && !BLOQUEAR_SALVAJES) return
  const CobMod = Java.loadClass('com.cobblemon.mod.common.Cobblemon')
  const jugadores = battle.getPlayers()
  for (let i = 0; i < jugadores.size(); i++) {
    const player = jugadores.get(i)
    const tope = topeDe(player)
    const equipo = CobMod.INSTANCE.getStorage().getParty(player).toGappyList()
    for (let j = 0; j < equipo.size(); j++) {
      const pokemon = equipo.get(j)
      if (pokemon == null || pokemon.getLevel() <= tope) continue
      const texto = 'Tu ' + pokemon.getDisplayName(false).getString() + ' (nivel ' + pokemon.getLevel() +
        ') supera tu tope de nivel (' + tope + '). Guardalo en el PC o conseguí la próxima medalla.'
      event.setReason(McTexto.literal(texto))
      event.cancel()
      player.sendSystemMessage(McTexto.literal('§c' + texto))
      return
    }
  }
}

// Lo que usan los oyentes y el comando /tope. Si se recargan los scripts de inicio,
// se reemplaza esto y los oyentes usan lo nuevo.
global.topeNivel = {
  topeDe: topeDe,
  medallasDe: medallasDe,
  alGanarExperiencia: alGanarExperiencia,
  alUsarCaramelo: alUsarCaramelo,
  alEmpezarCombate: alEmpezarCombate,
}

// Los oyentes se ponen una sola vez por partida (los eventos de Cobblemon duran todo el juego).
if (!global.topeNivelOyentes) {
  global.topeNivelOyentes = true
  const CobEventos = Java.loadClass('com.cobblemon.mod.common.api.events.CobblemonEvents')
  CobEventos.EXPERIENCE_GAINED_EVENT_PRE.subscribe(event => global.topeNivel.alGanarExperiencia(event))
  CobEventos.EXPERIENCE_CANDY_USE_PRE.subscribe(event => global.topeNivel.alUsarCaramelo(event))
  CobEventos.BATTLE_STARTED_PRE.subscribe(event => global.topeNivel.alEmpezarCombate(event))
}
