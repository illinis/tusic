// Share the same permission across the studio page and both workspace footers.
(() => {
  const credit = document.querySelector(".art-credit");
  const author = credit.textContent;
  const label = "Usage terms";
  const permission = "You may freely use anything Pio creates unless a notice or license explicitly states otherwise.";
  const sharing = "If you’ve found our work helpful, we’d be grateful if you shared it with others.";
  const translations = window.PioTranslations;
  Object.assign(translations["pt-BR"], {
    [label]: "Termos de uso",
    [permission]: "Você pode usar livremente tudo o que o Pio cria, salvo quando um aviso ou uma licença indicar expressamente o contrário.",
    [sharing]: "Se o nosso trabalho foi útil para você, ficaremos muito felizes se puder compartilhá-lo com outras pessoas.",
    "Close usage terms": "Fechar termos de uso",
  });
  Object.assign(translations["es-ES"], {
    [label]: "Condiciones de uso",
    [permission]: "Puedes utilizar libremente todo lo que crea Pio, salvo que un aviso o una licencia indique expresamente lo contrario.",
    [sharing]: "Si nuestro trabajo te ha resultado útil, te agradeceríamos que lo compartieras con otras personas.",
    "Close usage terms": "Cerrar las condiciones de uso",
  });
  Object.assign(translations["fr-FR"], {
    [label]: "Conditions d’utilisation",
    [permission]: "Vous pouvez utiliser librement toutes les créations de Pio, sauf mention explicite contraire dans un avis ou une licence.",
    [sharing]: "Si notre travail vous a été utile, nous vous serions reconnaissants de le partager avec d’autres personnes.",
    "Close usage terms": "Fermer les conditions d’utilisation",
  });
  Object.assign(translations["ja-JP"], {
    [label]: "利用条件",
    [permission]: "注意書きやライセンスに別の定めが明記されていない限り、Pioが制作したものはすべて自由にご利用いただけます。",
    [sharing]: "私たちの作品がお役に立ちましたら、ほかの方にもご紹介いただけるとうれしいです。",
    "Close usage terms": "利用条件を閉じる",
  });

  const terms = document.createElement("div");
  terms.className = "art-terms";
  const title = document.createElement("h2");
  title.id = "art-title";
  title.textContent = author;
  terms.append(title);
  for (const text of [permission, sharing]) {
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    terms.append(paragraph);
  }
  if (credit.hasAttribute("data-expanded")) {
    credit.replaceChildren(terms);
    return;
  }

  const dialog = document.createElement("dialog");
  dialog.className = "art-dialog";
  dialog.setAttribute("aria-labelledby", "art-title");
  dialog.innerHTML = '<form method="dialog"><button aria-label="Close usage terms">×</button></form>';
  dialog.append(terms);
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.setAttribute("aria-haspopup", "dialog");
  button.addEventListener("click", () => dialog.showModal());
  credit.append(" ", button, dialog);
})();
