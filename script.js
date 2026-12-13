/* =========================================================
   Primavera Toldos — Calculadora de orçamento (protótipo)
   Todos os valores abaixo são de DEMONSTRAÇÃO.
   Ajuste a tabela CONFIG com os preços reais.
   ========================================================= */

const CONFIG = {
  whatsapp: "5518981359866", // DDI + DDD + número, só dígitos

  // Preço por m² de lona, conforme o tipo de compra
  precoM2: {
    completo:   185, // lona + tubos + kit
    "sem-tubos": 145, // lona + kit
    lona:        95, // só a lona
  },

  // Valor fixo do kit/tubos (somado ao m²)
  adicionalFixo: {
    completo:   180,
    "sem-tubos": 110,
    lona:         0,
  },

  instalacao: { base: 150, porM2: 15 }, // só quando "Com instalação"
  areaMinima: 2,       // m² cobrados no mínimo
  parcelas: 10,        // parcelas sem juros
  descontoPix: 0.05,   // 5%

  limites: {
    largura: { min: 0.5, max: 8 },
    altura:  { min: 0.5, max: 5 },
  },
};

const NOMES_TIPO = {
  completo:   "Toldo completo",
  "sem-tubos": "Toldo sem tubos (lona + kit)",
  lona:       "Somente lona",
};

const CORES = [
  { id: "BEGE",        nome: "Bege",        hex: "#E9DCC3" },
  { id: "BRANCO",      nome: "Branco",      hex: "#FFFFFF" },
  { id: "CINZA",       nome: "Cinza",       hex: "#9AA3A6" },
  { id: "AZUL",        nome: "Azul",        hex: "#1F5FB4" },
  { id: "VERDE",       nome: "Verde",       hex: "#1E7D3E" },
  { id: "VERDE_LIMAO", nome: "Verde-limão", hex: "#9BD12E" },
  { id: "AMARELO",     nome: "Amarelo",     hex: "#FFD23F" },
  { id: "LARANJA",     nome: "Laranja",     hex: "#F28C28" },
  { id: "MARROM",      nome: "Marrom",      hex: "#6B4226" },
  { id: "PRETO",       nome: "Preto",       hex: "#1C1C1C" },
  { id: "VERMELHO",    nome: "Vermelho",    hex: "#C62828" },
];

/* ---------- utilidades ---------- */
const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

const brl = (v) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 });

const metros = (v) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Aceita "3,5", "3.50", "3" → número; inválido → NaN
function parseMedida(txt) {
  const limpo = String(txt).trim().replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(limpo)) return NaN;
  return parseFloat(limpo);
}

function waLink(mensagem) {
  return `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(mensagem)}`;
}

function gerarCodigo() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let c = "";
  for (let i = 0; i < 5; i++) c += chars[Math.floor(Math.random() * chars.length)];
  return `#PT${c}`;
}

/* ---------- estado ---------- */
let corSelecionada = CORES[0];

/* ---------- cores (swatches) ---------- */
function montarSwatches() {
  const box = $("#swatches");
  box.setAttribute("role", "radiogroup");
  box.setAttribute("aria-label", "Cor da lona");

  CORES.forEach((cor, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "swatch";
    b.style.background = cor.hex;
    b.title = cor.nome;
    b.setAttribute("role", "radio");
    b.setAttribute("aria-label", cor.nome);
    b.setAttribute("aria-checked", i === 0 ? "true" : "false");
    b.addEventListener("click", () => selecionarCor(cor, b));
    box.appendChild(b);
  });
}

function selecionarCor(cor, botao) {
  corSelecionada = cor;
  $$(".swatch").forEach((s) => s.setAttribute("aria-checked", "false"));
  botao.setAttribute("aria-checked", "true");
  $("#corNome").textContent = `— ${cor.nome}`;
  atualizarPreview();
}

/* ---------- preview no topo ---------- */
function atualizarPreview() {
  const visor = $('input[name="visor"]:checked').value === "com" ? "com visor" : "sem visor";
  $("#previewText").textContent = `${corSelecionada.nome} • ${visor}`;
  $("#previewDot").style.background = corSelecionada.hex;
}

/* ---------- validação ---------- */
function validarCampo(id) {
  const input = $(`#${id}`);
  const err = $(`[data-err="${id}"]`);
  const valor = parseMedida(input.value);
  const { min, max } = CONFIG.limites[id];

  let msg = "";
  if (input.value.trim() === "") msg = "Informe a medida.";
  else if (Number.isNaN(valor)) msg = "Use apenas números, ex.: 3,00";
  else if (valor < min || valor > max) msg = `Entre ${metros(min)} m e ${metros(max)} m.`;

  err.textContent = msg;
  input.classList.toggle("invalid", Boolean(msg));
  return msg ? null : valor;
}

/* ---------- cálculo ---------- */
function calcular({ largura, altura, tipo, instalar }) {
  const area = largura * altura;
  const areaCobrada = Math.max(area, CONFIG.areaMinima);

  let total = areaCobrada * CONFIG.precoM2[tipo] + CONFIG.adicionalFixo[tipo];
  let valorInstalacao = 0;
  if (instalar) {
    valorInstalacao = CONFIG.instalacao.base + areaCobrada * CONFIG.instalacao.porM2;
    total += valorInstalacao;
  }

  total = Math.round(total);
  return {
    area,
    total,
    valorInstalacao: Math.round(valorInstalacao),
    parcela: total / CONFIG.parcelas,
    pix: Math.round(total * (1 - CONFIG.descontoPix)),
  };
}

/* ---------- exibição ---------- */
function mostrarResultado(dados, r) {
  const codigo = gerarCodigo();
  const visorTxt = dados.visor === "com" ? "Com visor transparente" : "Sem visor";
  const instTxt = dados.instalar ? `Sim (${brl(r.valorInstalacao)})` : "Não — retiro na fábrica";

  $("#rCodigo").textContent = codigo;
  $("#rProduto").textContent = NOMES_TIPO[dados.tipo];
  $("#rMedidas").textContent = `${metros(dados.largura)} m × ${metros(dados.altura)} m`;
  $("#rArea").textContent = `${metros(r.area)} m²`;
  $("#rCor").textContent = corSelecionada.nome;
  $("#rVisor").textContent = visorTxt;
  $("#rInstalacao").textContent = instTxt;

  $("#rTotal").textContent = brl(r.total);
  $("#rParcelas").textContent = `ou ${CONFIG.parcelas}x de ${brl(r.parcela)} sem juros`;
  $("#rPix").textContent = `ou ${brl(r.pix)} no PIX (${Math.round(CONFIG.descontoPix * 100)}% off)`;

  const msg = [
    `Olá, Primavera Toldos! Fiz um orçamento pelo site:`,
    ``,
    `Código: ${codigo}`,
    `Produto: ${NOMES_TIPO[dados.tipo]}`,
    `Medidas: ${metros(dados.largura)} m x ${metros(dados.altura)} m`,
    `Cor: ${corSelecionada.nome}`,
    `Modelo: ${visorTxt}`,
    `Instalação: ${dados.instalar ? "Sim" : "Não"}`,
    `Valor estimado: ${brl(r.total)}`,
    ``,
    `Gostaria de confirmar o pedido.`,
  ].join("\n");
  $(".js-wa-quote").href = waLink(msg);

  const sec = $("#resultado");
  sec.hidden = false;
  // reinicia a animação
  sec.style.animation = "none";
  void sec.offsetWidth;
  sec.style.animation = "";
  sec.scrollIntoView({ behavior: "smooth", block: "start" });
}

/* ---------- eventos ---------- */
function onSubmit(e) {
  e.preventDefault();
  const largura = validarCampo("largura");
  const altura = validarCampo("altura");
  if (largura === null || altura === null) {
    $(".input-unit input.invalid")?.focus();
    return;
  }

  const dados = {
    largura,
    altura,
    tipo: $('input[name="tipo"]:checked').value,
    visor: $('input[name="visor"]:checked').value,
    instalar: $('input[name="instalacao"]:checked').value === "sim",
  };

  mostrarResultado(dados, calcular(dados));
}

function configurarLinksWhatsApp() {
  const geral = waLink("Olá, Primavera Toldos! Vim pelo site e gostaria de um orçamento.");
  $$(".js-wa-link").forEach((a) => (a.href = geral));

  $$(".js-wa-service").forEach((a) => {
    const servico = a.dataset.servico;
    a.href = waLink(`Olá, Primavera Toldos! Gostaria de um orçamento de ${servico}.`);
  });

  // Placeholder até o primeiro cálculo
  $(".js-wa-quote").href = geral;
}

function init() {
  montarSwatches();
  atualizarPreview();
  configurarLinksWhatsApp();

  $("#quoteForm").addEventListener("submit", onSubmit);
  $$('input[name="visor"]').forEach((r) => r.addEventListener("change", atualizarPreview));

  // valida ao sair do campo
  ["largura", "altura"].forEach((id) => {
    const input = $(`#${id}`);
    input.addEventListener("blur", () => input.value && validarCampo(id));
    input.addEventListener("input", () => {
      input.classList.remove("invalid");
      $(`[data-err="${id}"]`).textContent = "";
    });
  });

  $("#ano").textContent = new Date().getFullYear();
}

document.addEventListener("DOMContentLoaded", init);
