import { ITENS, CATEGORIAS } from "./itens.js";
import { abrirLoja } from "./loja.js";

const $ = (i) => document.getElementById(i);
const QUINZE_MIN = 15 * 60 * 1000;
let comprados = null;      // null = ainda não sabemos
let loja = null, cat = "todos", agradecendo = null;

const ler = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch { return v; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

const reais = (p) => "R$ " + p.toLocaleString("pt-BR", { minimumFractionDigits: 2 });
const foto = (i, alt = "") => i.semFoto || SEM_FOTO.has(i.id)
  ? `<span class="foto">${desenho(i.id)}</span>`
  : `<span class="foto"><img src="fotos/${i.id}.jpg" alt="${alt}" width="526" height="526" loading="lazy"></span>`;

// Itens ainda sem foto do anúncio ganham um desenho.
const SEM_FOTO = new Set(["lixeira-antiodor", "lixeira-pedal", "escova-sanitaria", "ralador", "maquina-lavar"]);
const FORMAS = {
  "lixeira-antiodor": '<path d="M62 74h76l-7 90H69z" fill="#c3cbe0"/><path d="M112 74h26l-7 90h-22z" fill="#9aa6c4"/><path d="M56 58q44-22 88 0v18H56z" fill="#22163f"/>',
  "lixeira-pedal": '<path d="M64 70h72v94H64z" fill="#c3cbe0"/><path d="M114 70h22v94h-22z" fill="#9aa6c4"/><path d="M60 70q4-28 40-28t40 28z" fill="#22163f"/><path d="M84 164h32v10H84z" fill="#22163f"/>',
  "escova-sanitaria": '<path d="M95 28h10v80H95z" fill="#9aa6c4"/><circle cx="100" cy="28" r="9" fill="#22163f"/><path d="M74 100h52v66H74z" fill="#c3cbe0"/><path d="M110 100h16v66h-16z" fill="#9aa6c4"/><path d="M70 94h60v12H70z" fill="#22163f"/>',
  ralador: '<path d="M72 60h56l14 104H58z" fill="#c3cbe0"/><path d="M112 60h16l14 104h-22z" fill="#9aa6c4"/><path d="M82 60V42q18-14 36 0v18h-9V48q-9-5-18 0v12z" fill="#22163f"/><g fill="#5d5378"><circle cx="80" cy="84" r="4"/><circle cx="98" cy="84" r="4"/><circle cx="78" cy="106" r="4"/><circle cx="98" cy="106" r="4"/><circle cx="76" cy="128" r="4"/><circle cx="98" cy="128" r="4"/></g>',
  "maquina-lavar": '<path d="M52 44h96v124H52z" fill="#fff"/><path d="M52 44h96v26H52z" fill="#c3cbe0"/><circle cx="68" cy="57" r="6" fill="#4b2bb3"/><path d="M106 53h32v8h-32z" fill="#22163f"/><circle cx="100" cy="118" r="34" fill="#9aa6c4"/><circle cx="100" cy="118" r="25" fill="#1f66e5"/><path d="M76 122q12-10 24 0t24 0a25 25 0 0 1-48 0" fill="#8fc3ff"/>',
};
const desenho = (id) => `<svg class="semfoto" viewBox="0 0 200 200" aria-hidden="true">${FORMAS[id] || ""}</svg>`;

/* casa que acende */
const JAN = [[122, 184], [160, 184], [122, 230], [160, 230], [290, 184], [328, 184], [290, 230], [328, 230]];
$("janelas").innerHTML = JAN.map(([x, y]) => `<rect x="${x}" y="${y}" width="30" height="34" rx="4"/><path d="M${x + 15} ${y}v34M${x} ${y + 17}h30"/>`).join("");
function pintarTopo() {
  const n = ITENS.filter((i) => comprados?.has(i.id)).length;
  $("feitos").textContent = n;
  $("fraseConta").textContent = `de ${ITENS.length} presentes já escolhidos`;
  const acesas = n ? Math.max(1, Math.floor(n / ITENS.length * JAN.length)) : 0;
  document.querySelectorAll("#janelas rect").forEach((r, i) => r.classList.toggle("acesa", i < acesas));
}

/* lista */
function pintarChips() {
  const livres = ITENS.filter((i) => !comprados?.has(i.id));
  $("chips").innerHTML = [["todos", "Todos"], ...Object.entries(CATEGORIAS)].map(([k, t]) =>
    `<button type="button" data-cat="${k}" aria-pressed="${k === cat}">${t} (${k === "todos" ? livres.length : livres.filter((i) => i.cat === k).length})</button>`).join("");
}
function pintarLista() {
  pintarChips();
  $("carregando").hidden = !!comprados;
  if (!comprados) return;
  const o = $("ordem").value, s = o === "menor" ? 1 : -1;
  const v = ITENS.filter((i) => !comprados.has(i.id) && (cat === "todos" || i.cat === cat));
  if (o !== "lista") v.sort((a, b) => a.preco === null ? 1 : b.preco === null ? -1 : (a.preco - b.preco) * s);
  $("grade").innerHTML = v.map((i) => `<li data-id="${i.id}"><a href="#${i.id}">${foto(i)}<span class="txt"><b>${i.nome}</b>${preco(i)}</span></a></li>`).join("");
  $("vazio").hidden = v.length > 0;
  $("vazio").textContent = ITENS.every((i) => comprados.has(i.id)) ? "Todos os presentes já foram escolhidos. Muito obrigada!" : "Tudo desta parte já foi escolhido. Veja as outras.";
}
const preco = (i) => i.preco === null ? `<span class="preco sem">Ver preço no site</span>` : `<span class="preco">${reais(i.preco)}</span>`;

$("chips").onclick = (e) => {
  const b = e.target.closest("button"); if (!b) return;
  cat = b.dataset.cat; pintarLista(); $("chips").querySelector(`[data-cat="${cat}"]`).focus();
};
$("ordem").onchange = pintarLista;

/* página do item */
const atual = () => ITENS.find((i) => i.id === location.hash.slice(1));
const VOLTA = `<a class="volta" href="#lista">Voltar para a lista</a>`;

function rota(rolar) {
  const i = atual();
  if (agradecendo && agradecendo !== i?.id) agradecendo = null;
  $("lista").hidden = !!i; $("pagina").hidden = !i; $("topo").hidden = !!i;
  document.title = i ? i.nome : "Casa nova da Mari";
  if (i) pintarItem(i); else pintarLista();
  if (rolar) scrollTo({ top: i ? 0 : ler("presentes-rolagem", 0), behavior: "instant" });
}
function pintarItem(i) {
  const p = $("pagina");
  if (agradecendo === i.id) return pintarFim(i);
  if (comprados?.has(i.id)) {
    p.innerHTML = `${VOLTA}<div class="fim">${foto(i)}<h2>Este já foi escolhido</h2><p>Alguém já comprou: ${i.nome}. Ainda tem outros presentes na lista.</p>
      <div class="acoes"><a class="bt roxo" href="#lista">Ver os outros presentes</a>${podeDesfazer(i.id) ? '<button class="bt claro" id="desfazer" type="button">Fui eu, desfazer</button>' : ""}</div><p class="erro" id="erro" role="alert"></p></div>`;
    ligarDesfazer(i); return;
  }
  p.innerHTML = `${VOLTA}<article class="item">${foto(i, i.nome)}<div>
    <h2>${i.nome}</h2><p class="det">${i.detalhe}</p>${preco(i)}${i.preco === null ? "" : "<small>Preço visto em 24/12. Pode ter mudado.</small>"}
    <div class="passos" id="passos">
      <a class="bt azul" id="comprar" href="${i.link.replaceAll("&", "&amp;")}" target="_blank" rel="noopener">Comprar no Mercado Livre</a>
      <button class="bt claro" id="ja" type="button">Já comprei este presente</button>
      <p class="nota">Para receber na casa certa, peça o endereço de entrega para a Mari.</p>
    </div></div></article>`;
  $("comprar").onclick = () => $("passos").classList.add("voltou");
  $("ja").onclick = () => pintarForm(i);
}
function pintarForm(i) {
  $("ja").outerHTML = `<form id="form"><p><b>Você já comprou mesmo?</b> Ao confirmar, este item sai da lista para todo mundo.</p>
    <label for="nome">Seu nome <span>(opcional, só a Mari vê)</span><input id="nome" maxlength="60" autocomplete="name"></label>
    <label for="recado">Um recado <span>(opcional, só a Mari vê)</span><textarea id="recado" maxlength="400"></textarea></label>
    <button class="bt roxo" id="confirmar">Sim, já comprei</button><button class="bt" id="nao" type="button">Ainda não</button>
    <p class="erro" id="erro" role="alert"></p></form>`;
  $("nome").value = ler("presentes-nome", "");
  $("confirmar").focus({ preventScroll: true });
  $("form").scrollIntoView({ block: "nearest" });
  $("nao").onclick = () => pintarItem(i);
  $("form").onsubmit = async (e) => {
    e.preventDefault();
    const nome = $("nome").value.trim(), b = $("confirmar"), erro = $("erro");
    if (!loja || !comprados) { erro.textContent = "Ainda estou conectando à lista. Tente de novo em alguns segundos."; return; }
    b.disabled = true; b.textContent = "Marcando…"; erro.textContent = "";
    gravar("presentes-nome", nome);
    agradecendo = i.id;
    try {
      const r = await loja.marcar(i.id, nome, $("recado").value.trim());
      if (r === null) { agradecendo = null; comprados.add(i.id); return rota(); }
      gravar("presentes-meus", { ...ler("presentes-meus", {}), [i.id]: { r, em: Date.now() } });
      comprados.add(i.id); pintarTopo(); rota(true); festa();
    } catch (x) {
      console.error(x); agradecendo = null;
      b.disabled = false; b.textContent = "Sim, já comprei";
      erro.textContent = "Não consegui marcar. Confira a internet e tente de novo.";
    }
  };
}
function pintarFim(i) {
  if ($("form") && !comprados.has(i.id)) return;
  $("pagina").innerHTML = `<div class="fim">${foto(i)}<h2>Muito obrigada!</h2><p>${i.nome} já saiu da lista, então ninguém vai repetir o seu presente.</p>
    <div class="acoes"><a class="bt roxo" href="#lista">Voltar para a lista</a><button class="bt claro" id="desfazer" type="button">Marquei sem querer</button></div>
    <p class="nota">Dá para desfazer por 15 minutos.</p><p class="erro" id="erro" role="alert"></p></div>`;
  ligarDesfazer(i);
}
const podeDesfazer = (id) => { const m = ler("presentes-meus", {})[id]; return m && Date.now() - m.em < QUINZE_MIN; };
function ligarDesfazer(i) {
  const b = $("desfazer"); if (!b) return;
  b.onclick = async () => {
    b.disabled = true;
    try {
      await loja.desfazer(i.id, ler("presentes-meus", {})[i.id].r);
      const m = ler("presentes-meus", {}); delete m[i.id]; gravar("presentes-meus", m);
      agradecendo = null; comprados.delete(i.id); pintarTopo(); rota();
    } catch (x) { console.error(x); b.disabled = false; $("erro").textContent = "Não consegui desfazer. Se já passou de 15 minutos, avise a Mari."; }
  };
}
function festa() {
  const cores = ["#7c4dff", "#1f66e5", "#8fc3ff", "#cdbcff", "#4b2bb3"];
  for (let n = 0; n < 60; n++) {
    const d = document.createElement("i"); d.className = "papel";
    d.style.cssText = `left:${Math.random() * 100}%;background:${cores[n % 5]};animation-delay:${Math.random() * .8}s`;
    document.body.append(d); setTimeout(() => d.remove(), 3600);
  }
}

/* mudanças vindas de outras pessoas */
function mudou(novo) {
  const antes = comprados; comprados = novo; pintarTopo();
  const i = atual();
  if (i) {
    // Não apaga o que a pessoa está digitando, a não ser que o item tenha sido levado.
    if (!antes || antes.has(i.id) !== novo.has(i.id)) { if (!($("form") && !novo.has(i.id)) && agradecendo !== i.id) pintarItem(i); }
    return;
  }
  const saindo = antes ? [...document.querySelectorAll("#grade li")].filter((l) => novo.has(l.dataset.id)) : [];
  saindo.forEach((l) => l.classList.add("saindo"));
  if (saindo.length) setTimeout(() => atual() || pintarLista(), 500); else pintarLista();
}
const avisar = (t) => { $("aviso").textContent = t; $("aviso").hidden = false; };
const falhou = (e) => {
  console.error(e); avisar("Não consegui conferir a lista agora. Recarregue a página antes de comprar.");
  $("carregando").hidden = true;
};

addEventListener("scroll", () => { if (!atual() && !$("lista").hidden) gravar("presentes-rolagem", scrollY); }, { passive: true });
addEventListener("hashchange", () => rota(true));
pintarTopo(); rota();
const relogio = setTimeout(() => comprados || falhou("demorou"), 12000);
abrirLoja((s) => { clearTimeout(relogio); if (loja || !comprados) $("aviso").hidden = !loja?.teste; mudou(s); }, falhou)
  .then((l) => { loja = l; if (l.teste) avisar("Modo de teste: as marcações só aparecem neste aparelho."); }, falhou);
