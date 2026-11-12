// -----------------------------------------------------------------------------
// Tema claro/escuro. Carregado sem defer no <head>, antes do CSS pintar, para a
// preferência salva valer já na primeira tela (sem piscar).
//   - "claro" e "escuro" são fixos; "sistema" acompanha o dispositivo.
//   - A escolha fica em localStorage (lucrai_tema) e vale para todas as telas.
//   - O <html> recebe data-tema="claro|escuro"; o CSS redefine os tokens para
//     o escuro em :root[data-tema='escuro'].
//   - Quem precisa reagir (gráficos, menu) escuta o evento "lucrai:tema".
// -----------------------------------------------------------------------------
(function () {
  const CHAVE = 'lucrai_tema';
  const PREFERENCIAS = ['claro', 'escuro', 'sistema'];
  const raiz = document.documentElement;
  const midia = window.matchMedia('(prefers-color-scheme: dark)');
  let temporizador = null;

  function preferencia() {
    try {
      const salvo = localStorage.getItem(CHAVE);
      return PREFERENCIAS.includes(salvo) ? salvo : 'sistema';
    } catch (erro) {
      return 'sistema';
    }
  }

  function resolver(pref) {
    if (pref === 'sistema') return midia.matches ? 'escuro' : 'claro';
    return pref;
  }

  function aplicar(pref, animar) {
    const tema = resolver(pref);
    if (animar) {
      raiz.classList.add('tema-mudando');
      clearTimeout(temporizador);
      temporizador = setTimeout(() => raiz.classList.remove('tema-mudando'), 260);
    }
    raiz.dataset.tema = tema;
    raiz.dataset.temaPreferencia = pref;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = tema === 'escuro' ? '#0f3a2b' : '#0b2e21';
    document.dispatchEvent(new CustomEvent('lucrai:tema', { detail: { tema, preferencia: pref } }));
  }

  function definir(pref) {
    if (!PREFERENCIAS.includes(pref)) return;
    try {
      localStorage.setItem(CHAVE, pref);
    } catch (erro) {
      /* sem armazenamento: vale só nesta página */
    }
    aplicar(pref, true);
  }

  midia.addEventListener('change', () => {
    if (preferencia() === 'sistema') aplicar('sistema', true);
  });

  aplicar(preferencia(), false);

  window.tema = {
    preferencia,
    atual: () => raiz.dataset.tema,
    definir,
  };
})();
