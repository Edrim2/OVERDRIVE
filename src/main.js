// OVERDRIVE SIM — bootstrap (Etapa 1).
// Monta o motor de passo fixo, uma cena de validação do pipeline de render
// e o menu principal (tela inicial estilo jogo).

import * as THREE from 'three';
import { Engine } from './core/Engine.js';
import { createSportCar } from '../public/legacy/src/vehicle/createSportCar.js';

const canvas = document.getElementById('game-canvas');
const engine = new Engine(canvas);

const { scene } = engine;

// lighting
scene.background = new THREE.Color(0x0e1420);
scene.fog = new THREE.Fog(0x0e1420, 60, 260);
scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x27313f, 0.9));
const sun = new THREE.DirectionalLight(0xfff2d8, 2.0);
sun.name = 'sun';
sun.position.set(30, 50, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

// validation ground
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(400, 400),
  new THREE.MeshStandardMaterial({ color: 0x1c2430, roughness: 0.95 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
scene.add(new THREE.GridHelper(400, 80, 0x2e3d52, 0x223044));

// carro procedural da Fase 1 (assets escritos do zero) — placeholder do modelo
const car = createSportCar();
car.group.position.y = 0.47; // rodas tocam o chão
scene.add(car.group);

engine.camera.position.set(8, 4, -10);
engine.camera.lookAt(0, 1, 0);

// ---------------- qualidade gráfica (Configurações) ----------------
function applyQuality(v) {
  const px = v === 'low' ? 0.6 : v === 'high' ? 1.25 : 1.0;
  engine.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * px);
  if (sun.shadow) sun.shadow.map?.dispose?.();
}
const savedQuality = localStorage.getItem('overdrive.quality') || 'med';
applyQuality(savedQuality);

// slow turntable so the pipeline is visibly alive
engine.add({
  update(dt) {
    if (!document.body.classList.contains('playing')) {
      car.group.rotation.y += dt * 0.4;
      const t = performance.now() * 0.00012;
      engine.camera.position.set(Math.cos(t) * 11, 4.5, Math.sin(t) * 11);
      engine.camera.lookAt(0, 1, 0);
    }
    for (const w of car.wheels) w.spin.rotation.x += dt * 2.5;

    const fpsEl = document.getElementById('hud-fps');
    if (fpsEl) fpsEl.textContent = `${Math.round(engine.fps)} FPS`;
  },
});

// ---------------- menu principal (tela inicial) ----------------
const menuEl = document.getElementById('menu');
const panelEl = document.getElementById('panel');
const panelBox = document.getElementById('panel-box');

const PANELS = {
  settings: () => `
    <h2>CONFIGU<span>RAÇÕES</span></h2>
    <div class="panel-row"><span>Qualidade gráfica</span>
      <div class="seg" data-key="quality">
        <button data-v="low">Baixa</button>
        <button data-v="med" class="on">Média</button>
        <button data-v="high">Alta</button>
      </div>
    </div>
    <div class="panel-row"><span>Som</span>
      <div class="seg" data-key="sound">
        <button data-v="on" class="on">Ligado</button>
        <button data-v="off">Desligado</button>
      </div>
    </div>
    <p>Controles completos (teclado, gamepad, volante e touch) chegam na Etapa 2.
       Física realista: Etapas 1–5 da Fase 2.</p>
    <button class="panel-close" data-close>VOLTAR</button>`,
  credits: () => `
    <h2>CRÉD<span>ITOS</span></h2>
    <p><strong>OVERDRIVE SIM</strong> — simulador automotivo de mundo aberto escrito
       do zero em JavaScript + Three.js. Física própria (nada copiado de jogos
       comerciais); referências: Milliken &amp; Milliken, Gillespie, Heywood, Pacejka.</p>
    <p>Código e assets: <a href="https://github.com/Edrim2/OVERDRIVE" target="_blank"
       rel="noreferrer" style="color:#ff3b30">github.com/Edrim2/OVERDRIVE</a> · MIT License</p>
    <button class="panel-close" data-close>VOLTAR</button>`,
};

function openPanel(kind) {
  panelBox.innerHTML = PANELS[kind]();
  panelEl.classList.add('open');
  panelBox.querySelectorAll('.seg').forEach((seg) => {
    const saved = localStorage.getItem(`overdrive.${seg.dataset.key}`);
    if (saved) seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === saved));
  });
  panelBox.querySelectorAll('.seg button').forEach((b) => {
    b.addEventListener('click', () => {
      b.parentElement.querySelectorAll('button').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      if (b.parentElement.dataset.key === 'quality') applyQuality(b.dataset.v);
      localStorage.setItem(`overdrive.${b.parentElement.dataset.key}`, b.dataset.v);
    });
  });
  panelBox.querySelector('[data-close]').addEventListener('click', () => panelEl.classList.remove('open'));
}

function startGame() {
  menuEl.classList.add('hidden');
  document.body.classList.add('playing');
  const banner = document.getElementById('stage-banner');
  banner.style.display = 'block';
  setTimeout(() => { banner.style.display = 'none'; }, 2600);
}

function showMenu() {
  menuEl.classList.remove('hidden');
  document.body.classList.remove('playing');
}

menuEl.querySelectorAll('.menu-item').forEach((item) => {
  item.addEventListener('click', () => {
    const action = item.dataset.action;
    if (action === 'play') startGame();
    else if (action === 'settings') openPanel('settings');
    else if (action === 'credits') openPanel('credits');
  });
});

// navegação por teclado no menu (setas + enter) — estilo jogo
let selected = 0;
const items = [...menuEl.querySelectorAll('.menu-item')];
const refreshSelection = () => items.forEach((el, i) => el.classList.toggle('selected', i === selected));
refreshSelection();

window.addEventListener('keydown', (e) => {
  if (panelEl.classList.contains('open')) {
    if (e.key === 'Escape') panelEl.classList.remove('open');
    return;
  }
  if (menuEl.classList.contains('hidden')) {
    if (e.key === 'Escape') showMenu();
    return;
  }
  if (e.key === 'ArrowDown' || e.key === 's') { selected = (selected + 1) % items.length; refreshSelection(); e.preventDefault(); }
  else if (e.key === 'ArrowUp' || e.key === 'w') { selected = (selected - 1 + items.length) % items.length; refreshSelection(); e.preventDefault(); }
  else if (e.key === 'Enter') { items[selected].click(); e.preventDefault(); }
});

engine.start();

// handle backgrounding (battery on mobile)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) engine.stop();
  else engine.start();
});

window.OVERDRIVE = { engine, version: '0.1.0-etapa1' };
