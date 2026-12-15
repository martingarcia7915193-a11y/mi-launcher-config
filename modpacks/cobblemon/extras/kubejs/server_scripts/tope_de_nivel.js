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
// En el juego, /tope muestra tu tope y tus medallas.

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

const CobblemonEvents = Java.loadClass('com.cobblemon.mod.common.api.events.CobblemonEvents')
const Cobblemon = Java.loadClass('com.cobblemon.mod.common.Cobblemon')
const Component = Java.loadClass('net.minecraft.network.chat.Component')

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
  player.displayClientMessage(Component.literal(texto), true)
}

// /reload vuelve a correr este archivo: se sacan los oyentes de la vez anterior
// para no quedar con dos copias.
if (global.topeNivelSubs) {
  global.topeNivelSubs.forEach(sub => {
    try { sub.unsubscribe() } catch (err) { }
  })
}
global.topeNivelSubs = []

function escuchar(evento, oyente) {
  global.topeNivelSubs.push(evento.subscribe(oyente))
}

// Experiencia: frena en el tope.
escuchar(CobblemonEvents.EXPERIENCE_GAINED_EVENT_PRE, event => {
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
})

// Caramelos de experiencia: no se usan en un Pokémon que ya está en el tope.
escuchar(CobblemonEvents.EXPERIENCE_CANDY_USE_PRE, event => {
  const player = event.getPlayer()
  const tope = topeDe(player)
  if (event.getPokemon().getLevel() >= tope) {
    event.cancel()
    avisar(player, '§cTu tope de nivel es ' + tope + '. Conseguí la próxima medalla para subirlo.')
  }
})

// Combates: nadie entra con un Pokémon por encima de su tope.
escuchar(CobblemonEvents.BATTLE_STARTED_PRE, event => {
  const battle = event.getBattle()
  if (battle.isPvW() && !BLOQUEAR_SALVAJES) return
  const jugadores = battle.getPlayers()
  for (let i = 0; i < jugadores.size(); i++) {
    const player = jugadores.get(i)
    const tope = topeDe(player)
    const equipo = Cobblemon.INSTANCE.getStorage().getParty(player).toGappyList()
    for (let j = 0; j < equipo.size(); j++) {
      const pokemon = equipo.get(j)
      if (pokemon == null || pokemon.getLevel() <= tope) continue
      const texto = 'Tu ' + pokemon.getDisplayName(false).getString() + ' (nivel ' + pokemon.getLevel() +
        ') supera tu tope de nivel (' + tope + '). Guardalo en el PC o conseguí la próxima medalla.'
      event.setReason(Component.literal(texto))
      event.cancel()
      player.sendSystemMessage(Component.literal('§c' + texto))
      return
    }
  }
})

ServerEvents.commandRegistry(event => {
  const Commands = event.commands
  event.register(Commands.literal('tope').executes(ctx => {
    const player = ctx.source.player
    if (player == null) return 0
    const medallas = medallasDe(player)
    player.sendSystemMessage(Component.literal(
      '§eTu tope de nivel: §f' + topeDe(player) +
      '§e · Medallas: §f' + (medallas.length ? medallas.join(', ') : 'ninguna')))
    return 1
  }))
})
