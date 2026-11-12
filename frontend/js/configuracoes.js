// -----------------------------------------------------------------------------
// Botão de configurações (engrenagem): abre um menu com a escolha de tema.
// O botão vem no HTML ([data-config] dentro de .config); o menu é montado aqui,
// para as seis telas compartilharem a mesma marcação.
// -----------------------------------------------------------------------------
(function () {
  const ICONES = {
    claro:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.9 4.9 1.4 1.4"/><path d="m17.7 17.7 1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.3 17.7-1.4 1.4"/><path d="m19.1 4.9-1.4 1.4"/></svg>',
    escuro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
    sistema:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8"/><path d="M12 16v4"/></svg>',
  };
  const OPCOES = [
    ['claro', 'Claro'],
    ['escuro', 'Escuro'],
    ['sistema', 'Sistema'],
  ];

  function montar(botao, indice) {
    const caixa = botao.closest('.config') || botao.parentElement;
    const menu = document.createElement('div');
    menu.className = 'config-menu';
    menu.id = `config-menu-${indice}`;
    menu.hidden = true;
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-label', 'Configurações');
    menu.innerHTML = `
      <div class="config-titulo">Configurações</div>
      <fieldset class="config-grupo">
        <legend>Tema</legend>
        <div class="segmentos" role="radiogroup" aria-label="Tema">
          ${OPCOES.map(
            ([valor, rotulo]) =>
              `<label class="segmento" data-valor="${valor}"><input type="radio" name="tema-${indice}" value="${valor}">${ICONES[valor]}<span>${rotulo}</span></label>`
          ).join('')}
        </div>
        <p class="config-dica">Sistema acompanha o tema do seu dispositivo.</p>
      </fieldset>`;
    caixa.appendChild(menu);
    botao.setAttribute('aria-controls', menu.id);
    botao.setAttribute('aria-expanded', 'false');

    const sincronizar = () => {
      const pref = window.tema ? window.tema.preferencia() : 'sistema';
      menu.querySelectorAll('.segmento').forEach((segmento) => {
        const marcado = segmento.dataset.valor === pref;
        segmento.classList.toggle('ativo', marcado);
        segmento.querySelector('input').checked = marcado;
      });
    };

    const foraDoMenu = (evento) => {
      if (!caixa.contains(evento.target)) fechar(false);
    };
    const tecla = (evento) => {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        fechar(true);
      }
    };

    function abrir() {
      sincronizar();
      menu.hidden = false;
      botao.setAttribute('aria-expanded', 'true');
      const marcado = menu.querySelector('input:checked');
      if (marcado) marcado.focus({ preventScroll: true });
      document.addEventListener('click', foraDoMenu);
      document.addEventListener('keydown', tecla);
    }

    function fechar(devolverFoco) {
      if (menu.hidden) return;
      menu.hidden = true;
      botao.setAttribute('aria-expanded', 'false');
      document.removeEventListener('click', foraDoMenu);
      document.removeEventListener('keydown', tecla);
      if (devolverFoco) botao.focus();
    }

    botao.addEventListener('click', () => (menu.hidden ? abrir() : fechar(false)));
    menu.addEventListener('change', (evento) => {
      if (evento.target.name === `tema-${indice}` && window.tema) {
        window.tema.definir(evento.target.value);
        sincronizar();
      }
    });
    document.addEventListener('lucrai:tema', sincronizar);
    sincronizar();
  }

  document.querySelectorAll('[data-config]').forEach(montar);
})();
