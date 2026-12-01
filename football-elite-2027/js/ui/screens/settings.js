// Configurações: gráficos, áudio, controles (teclado/controle/toque), câmera, jogo e idioma.
import { el } from '../../core/util.js';
import { t, LANGS } from '../../core/i18n.js';
import { getSettings, setSetting, resetSettings, DEFAULT_KEYS, ACTION_LABELS, DIFFICULTIES } from '../../core/settings.js';
import { input } from '../../core/input.js';
import { audio } from '../../core/audio.js';
import { ui, header, button, selector, slider, toggle, ICONS } from '../ui.js';
import { CAMERA_MODES } from '../../game/camera.js';
import { TouchControls } from '../touch.js';

const TABS = ['Gráficos', 'Áudio', 'Controles', 'Câmera', 'Jogo', 'Idioma'];

function keyName(code) {
  if (!code) return '—';
  return code.replace('Key', '').replace('Digit', '').replace('Arrow', '').replace('Numpad', 'Num ').replace('Left', ' Esq').replace('Right', ' Dir')
    .replace('Up', '↑').replace('Down', '↓').replace('Space', 'Espaço').replace('Escape', 'Esc');
}

export class SettingsScreen {
  constructor(app, opts = {}) {
    this.app = app;
    this.tab = opts.tab || 'Gráficos';
    this.el = el('div', { class: 'screen panelled' });
  }

  async enter() { this.app.useMenuBg(); this.render(); }

  render() {
    this.el.innerHTML = '';
    const tabs = el('div', { class: 'tabs' }, TABS.map((tb) => {
      const b = el('button', { class: 'tab' + (tb === this.tab ? ' on' : '') }, el('span', {}, t(tb)));
      b.addEventListener('click', () => { this.tab = tb; audio.play('ui', { hi: true }); this.render(); });
      return b;
    }));
    this.el.appendChild(header(t('CONFIGURAÇÕES'), () => this.back(), tabs));
    const body = el('div', { class: 'screen-body' });
    const panel = el('div', { class: 'panel', style: { maxWidth: '860px', margin: '0 auto' } });
    const grid = el('div', { class: 'grid', style: { gap: '10px' } });
    panel.appendChild(el('h3', {}, t(this.tab)));
    panel.appendChild(grid);
    const s = getSettings();
    const add = (...x) => x.forEach((e) => grid.appendChild(e));
    const pct = (v) => `${Math.round(v * 100)}`;
    switch (this.tab) {
      case 'Gráficos':
        add(
          selector(t('Qualidade gráfica'), [['auto', 'Automática'], ['low', 'Baixa'], ['medium', 'Média'], ['high', 'Alta']].map(([v, l]) => ({ value: v, label: t(l) })), s.quality, (v) => { setSetting('quality', v); ui.toast('Qualidade aplicada. Estádio e jogadores serão recriados na próxima tela.'); this.app.menuBg?.build(); this.app.useMenuBg(); }),
          slider(t('Escala de resolução'), s.resolution, 0.5, 1, 0.05, (v) => setSetting('resolution', v), pct),
          toggle(t('Sombras'), s.shadows, (v) => setSetting('shadows', v)),
          slider(t('Densidade da torcida'), s.crowdDensity, 0, 1, 0.1, (v) => setSetting('crowdDensity', v), pct),
          toggle(t('Mostrar FPS'), s.fpsCounter, (v) => setSetting('fpsCounter', v)),
          el('p', { class: 'muted', style: { fontSize: '13px', margin: '4px 2px' } },
            'Automática: celulares e tablets usam a qualidade Baixa (materiais leves, sem sombras dinâmicas, menos torcida). O jogo também reduz a resolução sozinho se o FPS cair abaixo de 42.'));
        break;
      case 'Áudio':
        add(
          slider(t('Volume da música'), s.musicVolume, 0, 1, 0.05, (v) => setSetting('musicVolume', v), pct),
          slider(t('Volume dos efeitos'), s.sfxVolume, 0, 1, 0.05, (v) => { setSetting('sfxVolume', v); audio.play('kick'); }, pct),
          slider(t('Volume da torcida'), s.crowdVolume, 0, 1, 0.05, (v) => setSetting('crowdVolume', v), pct),
          toggle(t('Narração'), s.commentary, (v) => { setSetting('commentary', v); if (v) audio.speak('Narração ativada. Bola rolando!', 2); }),
          toggle(t('Vibração'), s.vibration, (v) => setSetting('vibration', v)),
          el('p', { class: 'muted', style: { fontSize: '13px' } }, 'Toda a trilha e os efeitos são sintetizados em tempo real pelo jogo. A narração usa a voz sintetizada do seu sistema.'));
        break;
      case 'Controles': this.controlsTab(grid, s); break;
      case 'Câmera':
        add(
          selector(t('Tipo de câmera'), CAMERA_MODES.map((c) => ({ value: c.id, label: t(c.name) })), s.camera, (v) => setSetting('camera', v)),
          slider(t('Altura da câmera'), s.camHeight, 0.5, 1.6, 0.05, (v) => setSetting('camHeight', v), pct),
          slider(t('Distância da câmera'), s.camDistance, 0.6, 1.5, 0.05, (v) => setSetting('camDistance', v), pct),
          slider(t('Campo de visão'), s.camFov, 0.7, 1.5, 0.05, (v) => setSetting('camFov', v), pct),
          el('p', { class: 'muted', style: { fontSize: '13px' } }, 'Durante a partida, pressione C (ou Select no controle) para alternar entre Transmissão, Lateral, Próxima e Personalizada. Altura/distância/campo de visão afetam a câmera Personalizada e ajustam as demais.'));
        break;
      case 'Jogo':
        add(
          selector(t('Dificuldade'), DIFFICULTIES.map((d, i) => ({ value: i, label: t(d) })), s.difficulty, (v) => setSetting('difficulty', v)),
          selector(t('Duração do tempo'), [2, 3, 4, 5, 6, 8, 10].map((m) => ({ value: m, label: `${m} min` })), s.halfLength, (v) => setSetting('halfLength', v)),
          toggle(t('Regra de impedimento'), s.offside, (v) => setSetting('offside', v)),
          toggle(t('Troca automática'), s.autoSwitch, (v) => setSetting('autoSwitch', v)),
          toggle(t('Radar'), s.showRadar, (v) => setSetting('showRadar', v)),
          toggle(t('Nomes dos jogadores'), s.showNames, (v) => setSetting('showNames', v)));
        break;
      case 'Idioma':
        add(selector(t('Idioma'), LANGS.map(([v, l]) => ({ value: v, label: l })), s.lang, (v) => { setSetting('lang', v); this.render(); }));
        break;
      default: break;
    }
    body.appendChild(panel);
    body.appendChild(el('div', { class: 'bottom-bar', style: { maxWidth: '860px', margin: '16px auto 0' } },
      button(t('Restaurar padrão'), async () => { if (await ui.confirm(t('Restaurar padrão'), 'Voltar todas as configurações ao padrão?')) { resetSettings(); this.render(); } }),
      button(t('Voltar'), () => this.back(), { primary: true })));
    this.el.appendChild(body);
  }

  controlsTab(grid, s) {
    grid.appendChild(el('div', { class: 'field-label' }, t('Teclado') + ' — clique numa tecla para trocar'));
    const km = el('div', { class: 'keymap' });
    for (const action of Object.keys(DEFAULT_KEYS)) {
      const keys = s.keys[action] || [];
      const keysEl = el('div', { class: 'km-keys' });
      [0, 1].forEach((slot) => {
        const kb = el('button', { class: 'kbtn' }, keyName(keys[slot]));
        kb.addEventListener('click', () => {
          kb.classList.add('wait');
          kb.textContent = t('Pressione uma tecla...');
          input.captureKey((code) => {
            const all = { ...getSettings().keys };
            const arr = [...(all[action] || [])];
            arr[slot] = code === 'Backspace' ? undefined : code;
            all[action] = arr.filter(Boolean);
            setSetting('keys', all);
            this.render();
          });
        });
        keysEl.appendChild(kb);
      });
      km.appendChild(el('span', {}, t(ACTION_LABELS[action])));
      km.appendChild(keysEl);
    }
    grid.appendChild(km);
    grid.appendChild(el('div', { class: 'field-label' }, 'Controle (Xbox / PlayStation)'));
    const pad = [
      ['Analógico esquerdo', 'Mover'], ['A / ✕', 'Passe curto · Desarme'], ['B / ○', 'Chute (segurar) · Carrinho'], ['X / □', 'Passe longo · Cruzamento · Marcação'],
      ['Y / △', 'Lançamento · Pressão'], ['RT / R2', 'Corrida'], ['LB / L1', 'Trocar jogador'], ['RB / R1 + B', 'Chute colocado'], ['LT / L2 + B', 'Chute forte'],
      ['Analógico direito / R3', 'Drible'], ['Start', 'Pausa'], ['Select', 'Câmera'],
    ];
    grid.appendChild(el('table', { class: 'table' }, pad.map(([k, v]) => el('tr', {}, el('td', { class: 'strong' }, k), el('td', {}, v)))));
    grid.appendChild(slider(t('Sensibilidade'), s.sensitivity, 0.6, 1.6, 0.05, (v) => setSetting('sensitivity', v), (v) => v.toFixed(2)));
    grid.appendChild(slider(t('Zona morta do analógico'), s.deadzone, 0.05, 0.4, 0.01, (v) => setSetting('deadzone', v), (v) => v.toFixed(2)));
    grid.appendChild(el('div', { class: 'field-label' }, t('Toque') + ' (celular e tablet)'));
    grid.appendChild(slider(t('Tamanho dos botões'), s.touchScale, 0.7, 1.5, 0.05, (v) => setSetting('touchScale', v), (v) => `${Math.round(v * 100)}%`));
    grid.appendChild(slider(t('Opacidade dos botões'), s.touchOpacity, 0.3, 1, 0.05, (v) => setSetting('touchOpacity', v), (v) => `${Math.round(v * 100)}%`));
    grid.appendChild(button(t('Ajustar controles de toque'), () => this.touchEditor(), { icon: ICONS.brush }));
  }

  touchEditor() {
    const tc = new TouchControls(document.getElementById('ui'), { editor: true });
    const bar = el('div', { class: 'touch-editor-bar' },
      el('span', {}, 'Arraste os botões para reposicionar'),
      button(t('Restaurar padrão'), () => tc.resetLayout(), { small: true }),
      button('OK', () => { tc.dispose(); bar.remove(); }, { small: true, primary: true }));
    document.getElementById('ui').appendChild(bar);
    // mouse também pode arrastar (para testar no computador)
    let drag = null;
    tc.root.addEventListener('mousedown', (e) => { const b = e.target.closest('.tc-btn'); if (b) drag = b; });
    window.addEventListener('mousemove', (e) => {
      if (!drag) return;
      const W = window.innerWidth, H = window.innerHeight, sz = drag.offsetWidth;
      drag.style.right = ((W - e.clientX - sz / 2) / W) * 100 + '%';
      drag.style.bottom = ((H - e.clientY - sz / 2) / H) * 100 + '%';
    });
    window.addEventListener('mouseup', () => {
      if (!drag) return;
      const lay = { ...(getSettings().touchLayout || {}) };
      lay[drag.dataset.id] = { r: parseFloat(drag.style.right), b: parseFloat(drag.style.bottom) };
      setSetting('touchLayout', lay);
      drag = null;
    });
  }

  back() { this.app.mainMenu(); }
  update(dt) { this.app.menuBg?.update(dt); }
}
