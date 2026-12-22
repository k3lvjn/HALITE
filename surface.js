import {insideIsland,nearby} from './arena.js'
export const wet=(x,z)=>!insideIsland(x,z,.85)||nearby(x,z).some(b=>b.pond&&(x-b.x)**2+(z-b.z)**2<(b.r+.85)**2)
