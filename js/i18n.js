/* Coin Quest Play - tiny PT-MZ / EN language helper (no libraries).
   Default language: Portuguese (Mozambique). The choice is remembered in localStorage ('cq-lang').
   Page text is written twice in the HTML (data-l="pt" / data-l="en") and CSS shows one of them;
   this file holds the strings that JavaScript draws (canvas, status messages, buttons). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CQI18N = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var KEY = 'cq-lang';
  var DEFAULT = 'pt';
  var HTML_LANG = { pt: 'pt-MZ', en: 'en' };

  // Any pt-* (pt, pt-MZ, pt-PT...) is Portuguese, any en-* is English, anything else: null.
  function normalize(v) {
    var s = String(v == null ? '' : v).toLowerCase();
    if (s === 'pt' || s.indexOf('pt-') === 0 || s.indexOf('pt_') === 0) return 'pt';
    if (s === 'en' || s.indexOf('en-') === 0 || s.indexOf('en_') === 0) return 'en';
    return null;
  }

  var DICT = {
    sound_on:      { pt: 'Som: ligado', en: 'Sound: On' },
    sound_off:     { pt: 'Som: desligado', en: 'Sound: Off' },
    sound_na:      { pt: 'Som: indisponível', en: 'Sound: unavailable' },
    sound_na_msg:  { pt: 'O navegador bloqueou o som. O jogo continua a funcionar sem som.',
                     en: 'The browser blocked sound. The game still works without it.' },
    restarted:     { pt: 'Jogo reiniciado', en: 'Game restarted' },
    level_complete:{ pt: 'Nível concluído!', en: 'Level complete!' },
    all_coins_msg: { pt: 'Todas as moedas recolhidas!', en: 'All coins collected!' },
    game_over:     { pt: 'Fim de jogo', en: 'Game over' },
    times_up_msg:  { pt: 'O tempo acabou', en: "Time's up" },
    you_win:       { pt: 'Ganhaste!', en: 'You win!' },
    overlay_hint:  { pt: 'Toca aqui, prime R ou usa Reiniciar', en: 'Tap here, press R or use Restart' },
    reach_flag:    { pt: 'Chega à bandeira!', en: 'Reach the flag!' },
    ov_moved:      { pt: 'Moveste-te e saltaste até à bandeira.', en: 'You moved and jumped to the flag.' },
    jumps_used:    { pt: 'Saltos usados: {n}', en: 'Jumps used: {n}' },
    all_coins:     { pt: 'Todas as moedas!', en: 'All coins!' },
    final_score:   { pt: 'Pontuação final: {n}', en: 'Final score: {n}' },
    coins_of:      { pt: '{a} de {b} moedas', en: '{a} of {b} coins' },
    score_n:       { pt: 'Pontuação: {n}', en: 'Score: {n}' },
    hud_score:     { pt: 'Pontos {n}', en: 'Score {n}' },
    stomp_hint:    { pt: 'Pisa os slimes por cima!', en: 'Stomp the slimes from above!' },
    made_it:       { pt: 'Conseguiste!', en: 'Made it!' },
    time_bonus:    { pt: 'Tempo restante: {t}  (bónus {b})', en: 'Time left: {t}  (bonus {b})' },
    times_up:      { pt: 'O tempo acabou!', en: "Time's up!" },
    ride_hint:     { pt: 'Anda nas plataformas e não caias!', en: 'Ride the platforms and do not fall!' },
    final_level:   { pt: 'Último nível: tudo junto', en: 'Final level: everything together' },
    start:         { pt: 'INICIAR', en: 'START' },
    menu_hint:     { pt: 'Enter / Espaço / toca em SALTAR para iniciar', en: 'Enter / Space / tap Jump to start' },
    play_again:    { pt: 'Jogar de novo', en: 'Play again' },
    menu:          { pt: 'Menu', en: 'Menu' },
    coins_time:    { pt: 'Moedas {a}/{b}   Tempo restante {t}', en: 'Coins {a}/{b}   Time left {t}' },
    out_of_lives:  { pt: 'Sem vidas!', en: 'Out of lives!' },
    go:            { pt: 'JÁ!', en: 'GO!' },
    // home page
    levels_done:   { pt: '{n} de 5 níveis concluídos', en: '{n} of 5 levels done' },
    well_played:   { pt: ' - muito bem!', en: ' - well played!' },
    stars_of:      { pt: '{n} de 3 estrelas', en: '{n} of 3 stars' },
    not_played:    { pt: 'Ainda não jogado', en: 'Not played yet' }
  };

  var lang = DEFAULT, listeners = [];

  function readStored() {
    try { return normalize(localStorage.getItem(KEY)); } catch (e) { return null; }
  }
  lang = readStored() || DEFAULT;

  function fill(s, vars) {
    if (!vars) return s;
    return s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] === undefined ? m : String(vars[k]); });
  }
  // t('key', {n: 3}) -> text in the current language; falls back to English, then to the key itself.
  function t(key, vars, forLang) {
    var e = DICT[key], l = forLang || lang;
    if (!e) return key;
    return fill(e[l] !== undefined ? e[l] : (e.en !== undefined ? e.en : key), vars);
  }
  function get() { return lang; }
  function htmlLang(l) { return HTML_LANG[l || lang] || HTML_LANG[DEFAULT]; }
  function set(l, opts) {
    var n = normalize(l);
    if (!n) return lang;
    var changed = n !== lang;
    lang = n;
    if (!opts || opts.store !== false) { try { localStorage.setItem(KEY, n); } catch (e) { /* ignore */ } }
    if (changed) listeners.slice().forEach(function (fn) { try { fn(n); } catch (e) { /* ignore */ } });
    return lang;
  }
  function onChange(fn) { if (typeof fn === 'function') listeners.push(fn); }

  return { KEY: KEY, DEFAULT: DEFAULT, DICT: DICT, normalize: normalize, t: t, get: get, set: set,
           htmlLang: htmlLang, onChange: onChange };
});
