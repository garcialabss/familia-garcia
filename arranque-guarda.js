// Guarda do arranque: corre antes da app (script simples, sem módulos) e vigia se ela arranca.
// - Regista os erros que acontecerem antes de a app ligar ao Firebase (ficheiro que não carrega, erro no telemóvel).
// - Se ao fim de 12 s a app continuar no ecrã "A abrir…", mostra o que se passa e um botão "Tentar de novo".
// - Se a app nem sequer começou a correr, tenta sozinha uma vez: desliga o service worker (sem apagar dados) e
//   recarrega a página da rede, para nunca ficar presa numa cópia guardada estragada.
(function () {
  var erros = [], K = 'fg_guarda';
  function nota(t) { erros.push(String(t).slice(0, 200)); }
  addEventListener('error', function (e) {
    var t = e.target;
    if (t && t !== window && (t.src || t.href)) nota('Não carregou: ' + String(t.src || t.href).split('/').pop());
    else nota((e.message || 'erro') + (e.filename ? ' (' + String(e.filename).split('/').pop() + ':' + e.lineno + ')' : ''));
  }, true);
  addEventListener('unhandledrejection', function (e) { var r = e.reason; nota('Promise: ' + (r && (r.message || r.code) || r)); });

  function recomecar() {
    var sw = navigator.serviceWorker;
    var p = sw && sw.getRegistrations ? sw.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); }) : Promise.resolve();
    p.catch(function () {}).then(function () { location.replace(location.pathname + '?r=' + Date.now()); });
  }
  function visivel(id) { var e = document.getElementById(id); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; }

  setTimeout(function () {
    if (!(visivel('gate') && visivel('g-load'))) return; // já passou do "A abrir…": está tudo bem
    // fica guardado para a app o enviar para o Diagnóstico quando voltar a abrir
    try { localStorage.setItem('fg_guarda_erros', JSON.stringify((window.__arrancou ? ['app a correr, presa no "A abrir…"'] : ['app não começou a correr']).concat(erros.slice(-4)))); } catch (x) {}
    var tentou = false;
    try { tentou = sessionStorage.getItem(K) === '1'; } catch (x) {}
    if (!window.__arrancou && !tentou) { try { sessionStorage.setItem(K, '1'); } catch (x) {} recomecar(); return; }
    var g = document.getElementById('g-load');
    g.innerHTML = '<p>A app está a demorar a abrir.</p><p class="gerr"></p><button class="gb" type="button">Tentar de novo</button>';
    g.querySelector('.gerr').textContent = erros.length ? erros.slice(-3).join(' · ') : (window.__arrancou ? 'A ligação ao servidor está lenta.' : 'A app não começou a correr.');
    g.querySelector('button').onclick = recomecar;
  }, 12000);
})();
