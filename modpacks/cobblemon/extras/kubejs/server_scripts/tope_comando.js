// /tope: muestra tu tope de nivel y tus medallas.
// El tope se define en startup_scripts/tope_de_nivel.js.

ServerEvents.commandRegistry(event => {
  let Commands = event.commands
  event.register(Commands.literal('tope').executes(ctx => {
    let player = ctx.source.player
    if (player == null) return 0
    let tope = global.topeNivel
    if (!tope) {
      player.tell('§cEl tope de nivel no se cargó: revisá logs/kubejs/startup.log')
      return 0
    }
    let medallas = tope.medallasDe(player)
    player.tell('§eTu tope de nivel: §f' + tope.topeDe(player) +
      '§e · Medallas (' + medallas.length + '/' + tope.totalMedallas + '): §f' +
      (medallas.length ? medallas.join(', ') : 'ninguna'))
    return 1
  }))
})
