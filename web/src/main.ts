import './style.css';
import { Keypair } from '@stellar/stellar-sdk';
import { opening } from './demo.ts';
import { wallpaper } from './doodles.ts';
import { how } from './how.ts';
import { newChat } from './new.ts';
import { room } from './room.ts';
import { on, setSound, soundLabel } from './sound.ts';

const root = document.querySelector<HTMLElement>('#app')!;
document.documentElement.style.setProperty('--doodles', wallpaper());
function invited(secret: string): void {
  try {
    room(root, Keypair.fromSecret(secret).publicKey(), secret);
  } catch {
    root.innerHTML = '<p class="loading">This invite is broken. Ask for a new one. <a href="#/">Go back</a></p>';
  }
}
function route(): void {
  document.title = 'Chat Said No';
  const [, where, id] = location.hash.split('/');
  if (where === 'new') newChat(root);
  else if (where === 'chat') room(root, id);
  else if (where === 'in') invited(id);
  else opening(root);
}
document.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('#how, [data-how]')) return void how();
  const b = (e.target as HTMLElement).closest('#mute');
  if (b) {
    setSound(!on);
    b.innerHTML = soundLabel();
  }
});
addEventListener('hashchange', route);
route();
