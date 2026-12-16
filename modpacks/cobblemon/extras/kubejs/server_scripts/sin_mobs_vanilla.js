// Sin mobs vanilla: solo aparecen Pokémon (y los entrenadores de RCT).
//
// Al abrir cualquier mundo se ponen estas reglas. Cobblemon usa su propia regla
// (doPokemonSpawning), así que los Pokémon siguen apareciendo.
// Los generadores de las mazmorras y fortalezas siguen andando (blazes para las varas).
// Para volver a tener mobs vanilla, sacá la regla de esta lista y en el mundo:
//   /gamerule doMobSpawning true

const REGLAS_DEL_MUNDO = [
  'doMobSpawning false',     // zombis, creepers, vacas, ovejas...
  'doPatrolSpawning false',  // patrullas de saqueadores
  'doTraderSpawning false',  // vendedor ambulante
  'doInsomnia false',        // phantoms
]

ServerEvents.loaded(event => {
  REGLAS_DEL_MUNDO.forEach(regla => {
    event.server.runCommandSilent('gamerule ' + regla)
  })
})
