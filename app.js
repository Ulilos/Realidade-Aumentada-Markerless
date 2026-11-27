/*
 * RA Campus – lógica principal
 * ----------------------------
 * 1. Carrega os pontos (pontos.js ou os salvos na calibração – localStorage).
 * 2. Cria um pino 3D + nome para cada ponto usando o componente
 *    "gps-new-entity-place" do AR.js (posiciona pela latitude/longitude).
 * 3. Mostra na tela a distância até cada ponto (fórmula de Haversine).
 * 4. Permite calibrar as coordenadas reais com o GPS do celular.
 *
 * Teste no computador: abra index.html?sim=-23.2000,-46.9000
 * (simula o GPS nessa posição).
 */

const CHAVE_STORAGE = "ra-campus-pontos";
const MIN = window.DISTANCIA_MINIMA || 50;

// ---------- Utilidades ----------

// Distância em metros entre duas coordenadas (Haversine)
function distancia(lat1, lon1, lat2, lon2) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad, dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 +
            Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// Direção (rumo) de 0 a 360° do usuário até o ponto
function rumo(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180;
  const y = Math.sin((lon2 - lon1) * rad) * Math.cos(lat2 * rad);
  const x = Math.cos(lat1 * rad) * Math.sin(lat2 * rad) -
            Math.sin(lat1 * rad) * Math.cos(lat2 * rad) * Math.cos((lon2 - lon1) * rad);
  return (Math.atan2(y, x) / rad + 360) % 360;
}

function seta(graus) {
  const s = ["↑ N", "↗ NE", "→ L", "↘ SE", "↓ S", "↙ SO", "← O", "↖ NO"];
  return s[Math.round(graus / 45) % 8];
}

function formatarDist(m) {
  return m >= 1000 ? (m / 1000).toFixed(2) + " km" : Math.round(m) + " m";
}

function carregarPontos() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_STORAGE));
    if (Array.isArray(salvo) && salvo.length) return salvo;
  } catch (e) { /* storage indisponível */ }
  return JSON.parse(JSON.stringify(window.PONTOS_PADRAO));
}

function salvarPontos(lista) {
  try { localStorage.setItem(CHAVE_STORAGE, JSON.stringify(lista)); } catch (e) {}
}

// Posição de simulação via URL (?sim=lat,lon)
function posicaoSimulada() {
  const p = new URLSearchParams(location.search).get("sim");
  if (!p) return null;
  const [lat, lon] = p.split(",").map(Number);
  return isFinite(lat) && isFinite(lon) ? { lat, lon } : null;
}

// ---------- Componentes A-Frame ----------

/*
 * "pino-visual": mantém o pino e o texto sempre virados para a câmera
 * e ajusta o tamanho conforme a distância, para continuarem legíveis
 * mesmo a 50 m, 100 m ou mais.
 */
AFRAME.registerComponent("pino-visual", {
  init() {
    this.camera = document.getElementById("camera");
    this.posCam = new THREE.Vector3();
    this.posEl = new THREE.Vector3();
  },
  tick() {
    if (!this.camera) return;
    this.camera.object3D.getWorldPosition(this.posCam);
    this.el.parentEl.object3D.getWorldPosition(this.posEl);
    const d = this.posCam.distanceTo(this.posEl);
    // escala proporcional à distância (aparência ~constante na tela)
    const escala = Math.min(Math.max(d / 7, 2), 80);
    this.el.object3D.scale.set(escala, escala, escala);
    // levanta um pouco acima do horizonte para não sumir atrás de obstáculos
    this.el.object3D.position.y = d * 0.04;
    // gira só no eixo Y para ficar de frente para o usuário (billboard)
    const dx = this.posCam.x - this.posEl.x, dz = this.posCam.z - this.posEl.z;
    this.el.object3D.rotation.y = Math.atan2(dx, dz);
  }
});

/*
 * "rotulo": placa com o nome do prédio (e a distância) desenhada em um
 * <canvas> e aplicada como textura num plano. Funciona offline e aceita
 * acentos (ex.: "Prédio").
 */
AFRAME.registerComponent("rotulo", {
  schema: { nome: { type: "string" }, dist: { type: "string", default: "" } },
  init() {
    this.canvas = document.createElement("canvas");
    this.canvas.width = 512; this.canvas.height = 192;
    this.textura = new THREE.CanvasTexture(this.canvas);
    const mat = new THREE.MeshBasicMaterial({ map: this.textura, transparent: true, side: THREE.DoubleSide, depthTest: false });
    const malha = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.675), mat);
    malha.renderOrder = 999; // sempre visível por cima
    this.el.setObject3D("mesh", malha);
  },
  update() {
    const c = this.canvas.getContext("2d"), w = 512, h = 192, r = 36;
    c.clearRect(0, 0, w, h);
    c.fillStyle = "rgba(11,61,145,0.92)";
    c.beginPath();
    c.moveTo(r, 0); c.arcTo(w, 0, w, h, r); c.arcTo(w, h, 0, h, r);
    c.arcTo(0, h, 0, 0, r); c.arcTo(0, 0, w, 0, r); c.closePath(); c.fill();
    c.strokeStyle = "#FFC20E"; c.lineWidth = 8; c.stroke();
    c.textAlign = "center"; c.textBaseline = "middle";
    c.fillStyle = "#FFFFFF"; c.font = "bold 76px system-ui, Arial, sans-serif";
    c.fillText(this.data.nome, w / 2, this.data.dist ? 72 : h / 2);
    if (this.data.dist) {
      c.fillStyle = "#FFD23F"; c.font = "bold 46px system-ui, Arial, sans-serif";
      c.fillText(this.data.dist, w / 2, 145);
    }
    this.textura.needsUpdate = true;
  }
});

// Animação simples: o pino "flutua" e gira devagar
AFRAME.registerComponent("flutuar", {
  tick(t) {
    this.el.object3D.position.y = 0.08 * Math.sin(t / 500);
    this.el.object3D.rotation.y = t / 1500;
  }
});

// ---------- Criação dos pontos na cena ----------

function criarPontos(cena, pontos) {
  pontos.forEach(p => {
    // Entidade âncora posicionada pelo GPS
    const lugar = document.createElement("a-entity");
    lugar.setAttribute("gps-new-entity-place", `latitude: ${p.lat}; longitude: ${p.lon}`);
    lugar.setAttribute("id", "poi-" + p.id);

    // Grupo visual (escala/rotação controladas por "pino-visual")
    const visual = document.createElement("a-entity");
    visual.setAttribute("pino-visual", "");

    // Marcador 3D (map_pin.fbx convertido para .glb)
    const pino = document.createElement("a-entity");
    pino.setAttribute("gltf-model", "#modelo-pin");
    pino.setAttribute("flutuar", "");
    visual.appendChild(pino);

    // Nome do prédio (e distância) logo acima do marcador
    const placa = document.createElement("a-entity");
    placa.setAttribute("class", "placa");
    placa.setAttribute("rotulo", { nome: p.nome, dist: "" });
    placa.setAttribute("position", "0 1.45 0");
    visual.appendChild(placa);

    lugar.appendChild(visual);
    cena.appendChild(lugar);
  });
}

// ---------- HUD (lista com distâncias) ----------

function atualizarHUD(pontos, pos) {
  const status = document.getElementById("status-gps");
  const lista = document.getElementById("lista-pontos");
  if (!pos) return;

  status.textContent = `GPS: ${pos.lat.toFixed(6)}, ${pos.lon.toFixed(6)}` +
    (pos.acc ? `  (±${Math.round(pos.acc)} m)` : "  (simulado)");
  status.className = "barra-topo " + (!pos.acc || pos.acc <= 15 ? "ok" : "fraco");

  const itens = pontos.map(p => {
    const d = distancia(pos.lat, pos.lon, p.lat, p.lon);
    return { p, d, r: rumo(pos.lat, pos.lon, p.lat, p.lon) };
  }).sort((a, b) => a.d - b.d);

  lista.innerHTML = itens.map(({ p, d, r }) => `
    <div class="item">
      <span class="nome">📍 ${p.nome}</span>
      <span class="dist">${formatarDist(d)} <small>${seta(r)}</small></span>
      <span class="tag ${d >= MIN ? "ok" : "perto"}">${d >= MIN ? "≥ " + MIN + " m" : "perto"}</span>
    </div>`).join("");

  // Atualiza o texto de distância em cima de cada pino
  itens.forEach(({ p, d }) => {
    const t = document.querySelector(`#poi-${p.id} .placa`);
    const txt = formatarDist(d);
    if (t && t.getAttribute("rotulo").dist !== txt) t.setAttribute("rotulo", "dist", txt);
  });
}

// ---------- Calibração ----------

function iniciarCalibracao(pontos, getPos) {
  const painel = document.getElementById("painel-calibrar");
  const sel = document.getElementById("cal-ponto");
  const lat = document.getElementById("cal-lat");
  const lon = document.getElementById("cal-lon");
  const avisos = document.getElementById("cal-avisos");

  sel.innerHTML = pontos.map((p, i) => `<option value="${i}">${p.nome}</option>`).join("");

  function preencher() {
    const p = pontos[sel.value];
    lat.value = p.lat; lon.value = p.lon;
  }

  function validar() {
    const msgs = [];
    for (let i = 0; i < pontos.length; i++)
      for (let j = i + 1; j < pontos.length; j++) {
        const d = distancia(pontos[i].lat, pontos[i].lon, pontos[j].lat, pontos[j].lon);
        if (d < MIN) msgs.push(`⚠️ ${pontos[i].nome} e ${pontos[j].nome} estão a ${Math.round(d)} m (mínimo ${MIN} m)`);
      }
    avisos.innerHTML = msgs.length ? msgs.join("<br>") : `✅ Todos os pontos estão a pelo menos ${MIN} m entre si.`;
  }

  sel.onchange = preencher;
  document.getElementById("btn-calibrar").onclick = () => { preencher(); validar(); painel.classList.remove("oculto"); };
  document.getElementById("cal-usar").onclick = () => {
    const pos = getPos();
    if (!pos) { alertar("GPS ainda sem posição. Aguarde alguns segundos."); return; }
    lat.value = pos.lat.toFixed(6); lon.value = pos.lon.toFixed(6);
  };
  document.getElementById("cal-salvar").onclick = () => {
    const p = pontos[sel.value];
    p.lat = parseFloat(lat.value); p.lon = parseFloat(lon.value);
    salvarPontos(pontos); validar();
    avisos.innerHTML = `💾 ${p.nome} salvo.<br>` + avisos.innerHTML;
  };
  document.getElementById("cal-copiar").onclick = () => {
    const txt = JSON.stringify(pontos, null, 2);
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject())
      .then(() => alertar("JSON copiado! Cole em js/pontos.js."))
      .catch(() => { avisos.innerHTML = `<textarea readonly>${txt}</textarea>`; });
  };
  document.getElementById("cal-restaurar").onclick = () => {
    try { localStorage.removeItem(CHAVE_STORAGE); } catch (e) {}
    location.reload();
  };
  document.getElementById("cal-fechar").onclick = () => location.reload();
}

/*
 * Segurança: se o primeiro sinal de GPS chegar antes da câmera terminar de
 * iniciar, o A-Frame pode recolocar a câmera na origem (0,0). Aqui
 * reposicionamos a câmera pelo GPS caso isso aconteça.
 */
function corrigirCamera(camera, pos) {
  const comp = camera.components && camera.components["gps-new-camera"];
  const p = camera.object3D.position;
  if (comp && comp.threeLoc && p.x === 0 && p.z === 0) {
    comp.threeLoc.setWorldPosition(camera.object3D, pos.lon, pos.lat);
  }
}

function alertar(msg) {
  const a = document.getElementById("cal-avisos");
  a.innerHTML = msg;
}

// ---------- Inicialização ----------

document.addEventListener("DOMContentLoaded", () => {
  const pontos = carregarPontos();
  const sim = posicaoSimulada();
  const cena = document.getElementById("cena");
  const camera = document.getElementById("camera");
  let posAtual = sim ? { lat: sim.lat, lon: sim.lon, acc: 0 } : null;

  // Modo simulação (teste em computador)
  if (sim) {
    camera.setAttribute("gps-new-camera",
      `gpsMinDistance: 3; simulateLatitude: ${sim.lat}; simulateLongitude: ${sim.lon}`);
  }

  const montar = () => criarPontos(cena, pontos);
  cena.hasLoaded ? montar() : cena.addEventListener("loaded", montar);

  // GPS para o HUD (independente do AR.js)
  if (!sim && "geolocation" in navigator) {
    navigator.geolocation.watchPosition(
      p => {
        posAtual = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy };
        corrigirCamera(camera, posAtual);
        atualizarHUD(pontos, posAtual);
      },
      e => { document.getElementById("status-gps").textContent = "Erro de GPS: " + e.message; },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 27000 }
    );
  }
  setInterval(() => {
    if (posAtual && !sim) corrigirCamera(camera, posAtual);
    atualizarHUD(pontos, posAtual);
  }, 1000);

  iniciarCalibracao(pontos, () => posAtual);

  // Botão iniciar: pede permissão dos sensores (necessário no iPhone)
  document.getElementById("btn-iniciar").onclick = async () => {
    try {
      if (typeof DeviceOrientationEvent !== "undefined" &&
          typeof DeviceOrientationEvent.requestPermission === "function") {
        await DeviceOrientationEvent.requestPermission();
      }
    } catch (e) { /* usuário negou ou não suportado */ }
    document.getElementById("tela-inicio").classList.add("oculto");
    document.getElementById("hud").classList.remove("oculto");
  };
});
