// The "Sound on / Sound off" button shown in museum rooms (switch museum_sound).
import { t } from '../components.js';

export function roomSoundButtonHTML(on) {
  return `<button id="room-sound" class="room-sound${on ? ' is-on' : ''}" data-act="room-sound" aria-pressed="${on}"
    aria-label="${on ? t('Turn off the room sound') : t('Turn on a quiet room sound')}">
    <span class="room-sound-dot" aria-hidden="true"></span><span>${on ? t('Sound on') : t('Sound off')}</span></button>`;
}
