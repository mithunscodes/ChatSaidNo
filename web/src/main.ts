import '@fontsource-variable/rubik';
import './style.css';
import { Keypair } from '@stellar/stellar-sdk';
import { opening } from './demo.ts';
import { room, start } from './room.ts';
import { on, setSound } from './sound.ts';

const root = document.querySelector<HTMLElement>('#app')!;
function invited(secret: string): void {
  try { room(root, Keypair.fromSecret(secret).publicKey(), secret); } catch { root.innerHTML = '<p class="loading">This invite is broken. Ask for a new one. <a href="#/">Go back</a></p>'; }
}
function route(): void {
  const [, where, id] = location.hash.split('/');
  if (where === 'new') start(root); else if (where === 'chat') room(root, id); else if (where === 'in') invited(id); else opening(root);
}
document.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('#mute');
  if (b) { setSound(!on); b.textContent = on ? 'Sound on' : 'Sound off'; }
});
addEventListener('hashchange', route);
route();
