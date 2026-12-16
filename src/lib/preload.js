import { gamepix } from './gamepix.js'
const images = [
  "./assets/asteroids/asteroid_1.png",
  "./assets/asteroids/asteroid_2.png",
  "./assets/asteroids/asteroid_3.png",
  "./assets/asteroids/asteroid_4.png",
  "./assets/asteroids/asteroid_5.png",
  "./assets/asteroids/asteroid_6.png",
  "./assets/asteroids/asteroid_7.png",
  "./assets/asteroids/asteroid_8.png",
  "./assets/background/background.png",
  "./assets/background/rings.png",
  "./assets/buttons/btn_next.png",
  "./assets/buttons/btn_reroll.png",
  "./assets/buttons/btn_select.png",
  "./assets/buttons/btn_start.png",
  "./assets/fx/crosshair_dashed.png",
  "./assets/fx/crosshair_solid.png",
  "./assets/fx/orbit_1.png",
  "./assets/fx/orbit_2.png",
  "./assets/fx/particles_blue.png",
  "./assets/fx/particles_orange.png",
  "./assets/fx/spark_1.png",
  "./assets/fx/spark_2.png",
  "./assets/hud/frame_bottom_left.png",
  "./assets/hud/frame_bottom_right.png",
  "./assets/hud/frame_top_left.png",
  "./assets/hud/frame_top_right.png",
  "./assets/hud/hud_full.png",
  "./assets/hud/label_perks_active.png",
  "./assets/hud/panel_perks.png",
  "./assets/hud/panel_score.png",
  "./assets/hud/perk_launch.png",
  "./assets/hud/perk_ricochet.png",
  "./assets/hud/perk_slow.png",
  "./assets/icons/icon_bounce.png",
  "./assets/icons/icon_chain.png",
  "./assets/icons/icon_gravity_well.png",
  "./assets/orbs/orb_blue_1.png",
  "./assets/orbs/orb_blue_2.png",
  "./assets/orbs/orb_green_1.png",
  "./assets/orbs/orb_green_2.png",
  "./assets/orbs/orb_purple_1.png",
  "./assets/orbs/orb_purple_2.png",
  "./assets/orbs/orb_red_1.png",
  "./assets/orbs/orb_red_2.png",
  "./assets/orbs/orb_yellow_1.png",
  "./assets/orbs/orb_yellow_2.png",
  "./assets/ships/black_hole.png",
  "./assets/ships/ship_cyan.png",
  "./assets/ships/ship_orange.png",
  "./assets/ships/ship_purple.png",
  "./assets/_preview.png"
]
export async function preloadGame() {
  gamepix.progress(0)
  let done = 0, failed = false
  await Promise.all(images.map(src => new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => {
      const percentage = Math.floor(++done / images.length * 100)
      gamepix.progress(percentage)
      const label = document.getElementById('boot-progress')
      if (label && !failed) label.textContent = 'Loading… ' + percentage + '%'
      resolve()
    }
    image.onerror = () => { failed = true; reject(new Error('An image could not be loaded.')) }
    image.src = src
  })))
  await Promise.all([document.fonts.load('700 16px Orbitron'), document.fonts.load('400 16px "Exo 2"')])
  await document.fonts.ready
}
