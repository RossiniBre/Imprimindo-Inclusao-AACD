(() => {
  // Modais reconhecidos: o do Bootstrap (só com .show) e o modal próprio
  const SELETOR = '.modal.show, [class*="-fundo"]';
  const FECHAR = '[data-bs-dismiss="modal"], .btn-close, [data-fechar], [aria-label="Fechar"]';

  const abertos = []; // pilha: { modal, gatilho, bloqueados }

const visivel = (m) => {
  const cs = getComputedStyle(m);
  return !m.hidden &&
    cs.display !== 'none' &&
    cs.visibility !== 'hidden' &&
    m.getClientRects().length > 0;
};

  const focaveis = (raiz) =>
    [...raiz.querySelectorAll(
      'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )].filter((el) => !el.disabled && !el.closest('[hidden], .d-none, [inert]') && el.offsetParent !== null);

  function bloquearFundo(modal) {
    const bloqueados = [];
    let no = modal;
    while (no && no !== document.body) {
      const pai = no.parentElement;
      if (!pai) break;
      [...pai.children].forEach((irmao) => {
        if (irmao === no || irmao.inert || irmao.tagName === 'SCRIPT' ||
            irmao.matches(SELETOR) || irmao.classList.contains('modal-backdrop')) return;
        irmao.inert = true;
        bloqueados.push(irmao);
      });
      no = pai;
    }
    return bloqueados;
  }

  function abrir(modal) {
    const gatilho = document.activeElement;
    abertos.push({ modal, gatilho, bloqueados: bloquearFundo(modal) });

    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.removeAttribute('aria-hidden');
    if (!modal.hasAttribute('tabindex')) modal.setAttribute('tabindex', '-1');

    const titulo = modal.querySelector('.modal-title, h1, h2, h3, h4, h5');
    if (titulo && !modal.hasAttribute('aria-labelledby')) {
      if (!titulo.id) titulo.id = 'titulo-' + Math.random().toString(36).slice(2, 8);
      modal.setAttribute('aria-labelledby', titulo.id);
    }
    (focaveis(modal)[0] || modal).focus({ preventScroll: true });
  }

  function fechar(indice) {
    const [{ gatilho, bloqueados }] = abertos.splice(indice, 1);
    bloqueados.forEach((el) => (el.inert = false));
    if (gatilho && document.contains(gatilho)) gatilho.focus();
  }

  function verificar() {
    // Fecha primeiro (modal escondido ou removido do DOM)
    for (let i = abertos.length - 1; i >= 0; i--) {
      const { modal } = abertos[i];
      if (!document.contains(modal) || !modal.matches(SELETOR) || !visivel(modal)) fechar(i);
    }
    // Depois abre os que ficaram visíveis
    document.querySelectorAll(SELETOR).forEach((m) => {
      if (visivel(m) && !abertos.some((a) => a.modal === m)) abrir(m);
    });
  }

  new MutationObserver(verificar).observe(document.body, {
    attributes: true,
    childList: true,
    subtree: true,
    attributeFilter: ['class', 'style', 'hidden'],
  });

  document.addEventListener('keydown', (e) => {
    if (!abertos.length) return;
    const { modal } = abertos[abertos.length - 1];

    if (e.key === 'Escape') {
      modal.querySelector(FECHAR)?.click();
      return;
    }
    if (e.key !== 'Tab') return;

    const itens = focaveis(modal);
    if (!itens.length) { e.preventDefault(); modal.focus(); return; }
    const primeiro = itens[0];
    const ultimo = itens[itens.length - 1];

    if (!modal.contains(document.activeElement)) {
      e.preventDefault(); primeiro.focus();
    } else if (e.shiftKey && (document.activeElement === primeiro || document.activeElement === modal)) {
      e.preventDefault(); ultimo.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault(); primeiro.focus();
    }
  });

  document.addEventListener('focusin', (e) => {
    if (!abertos.length) return;
    const { modal } = abertos[abertos.length - 1];
    if (!modal.contains(e.target)) (focaveis(modal)[0] || modal).focus();
  });

  verificar();
})();