// Borra la base local (con el servidor detenido). La próxima vez arranca con los datos iniciales.
import fs from 'node:fs'
fs.rmSync('.local/pgdata', { recursive: true, force: true })
console.log('Base local borrada.')
