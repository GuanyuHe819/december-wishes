import shore from './winter-shore.svg?url'
import aurora from './aurora.svg?url'
import beacon from './beacon.svg?url'
import belfry from './belfry.svg?url'

export const panoramas={shore,aurora,beacon,belfry}
export function horizon(app,key='shore'){
  app.dataset.landscape=key
  app.style.setProperty('--scenery','url("'+panoramas[key]+'")')
}
