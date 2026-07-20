(function () {
  const uiRoot = document.getElementById("uiRoot");
  const uiBackdrop = document.getElementById("uiBackdrop");
  const uiTitle = document.getElementById("uiTitle");
  const uiPanel = document.getElementById("uiPanel");
  const uiHint = document.getElementById("uiHint");
  const btnA = document.getElementById("uiBtnA");
  const btnB = document.getElementById("uiBtnB");

  const stack = [];
  let selectedIndex = 0;

  let isOpen = false;
  let currentZoneId = null;

  let CATALOG = null;

  const CART_KEY = "tcg_cart_v1";

  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const data = raw ? JSON.parse(raw) : { items: [] };
      if (!data.items) data.items = [];
      return data;
    } catch {
      return { items: [] };
    }
  }

  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }

  function cartCount() {
    const cart = loadCart();
    return cart.items.reduce((acc, it) => acc + (Number(it.qty) || 1), 0);
  }

  function addToCart(product, qty = 1) {
    const cart = loadCart();
    const idx = cart.items.findIndex((i) => i.sku === product.sku);
    if (idx >= 0) cart.items[idx].qty += qty;
    else cart.items.push({ sku: product.sku, name: product.name, price: product.price, qty });
    saveCart(cart);
  }

  function cartTotal() {
    const cart = loadCart();
    return cart.items.reduce((sum, it) => sum + (Number(it.price) || 0) * (Number(it.qty) || 1), 0);
  }

  function formatBRL(n) {
    try {
      return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n);
    } catch {
      return `R$ ${Number(n).toFixed(2)}`;
    }
  }

  async function ensureCatalog() {
    if (CATALOG) return CATALOG;
    try {
      const res = await fetch("./catalog.json", { cache: "no-store" });
      CATALOG = await res.json();
      return CATALOG;
    } catch (e) {
      console.warn("Falha ao carregar catalog.json. Usando fallback vazio.", e);
      CATALOG = { version: 0, currency: "BRL", categories: {} };
      return CATALOG;
    }
  }

  function findProductBySku(zoneId, sku) {
    if (!CATALOG) return null;

    const mapZoneToCategory = {
      zone_sealed: "sealed",
      zone_singles: "singles",
      zone_accessories: "accessories",
      zone_toys: "toys"
    };

    const catKey = mapZoneToCategory[zoneId];
    if (!catKey) return null;

    const list = (CATALOG.categories && CATALOG.categories[catKey]) || [];
    return list.find((p) => p.sku === sku) || null;
  }

  function buildMenuForZone(zoneId) {
    const c = CATALOG || { categories: {} };

    switch (zoneId) {
      case "zone_sealed":
        return {
          title: "Lacrados",
          items: ((c.categories && c.categories.sealed) || []).map(p => ({
            id: p.sku, title: p.name, desc: p.desc, badge: formatBRL(p.price)
          }))
        };

      case "zone_singles":
        return {
          title: "Singles",
          items: ((c.categories && c.categories.singles) || []).map(p => ({
            id: p.sku, title: p.name, desc: p.desc, badge: formatBRL(p.price)
          })),
          flavor: "Os dois rivais discordam até na organização do fichário."
        };

      case "zone_accessories":
        return {
          title: "Acessórios",
          items: ((c.categories && c.categories.accessories) || []).map(p => ({
            id: p.sku, title: p.name, desc: p.desc, badge: formatBRL(p.price)
          })),
          flavor: "Se chegou sem shield eu choro."
        };

      case "zone_toys":
        return {
          title: "Brinquedos",
          items: ((c.categories && c.categories.toys) || []).map(p => ({
            id: p.sku, title: p.name, desc: p.desc, badge: formatBRL(p.price)
          })),
          flavor: "Colecionável é o melhor tipo de presente. Não discuto."
        };

      case "zone_checkout":
        return {
          title: "Caixa / Carrinho",
          items: [
            { id: "view_cart", title: "Ver carrinho", desc: "Itens desta sessão (localStorage)", badge: String(cartCount()) },
            { id: "go_checkout", title: "Finalizar compra", desc: "No MVP: simulado", badge: "→" },
            { id: "clear_cart", title: "Limpar carrinho", desc: "Remove todos os itens", badge: "!" }
          ]
        };

      case "zone_pricing":
        return { title: "Avaliação de Carta", view: "pricing" };

      case "zone_welcome":
        return {
          title: "Boas-vindas",
          items: [
            { id: "how", title: "Como funciona", desc: "Explore e interaja com os balcões", badge: "?" },
            { id: "start", title: "Ok, vou explorar", desc: "Fechar e voltar pro mapa", badge: "✓" }
          ]
        };

      case "banner_event":
      case "banner_sale":
      case "banner_new":
        return {
          title: "Avisos",
          items: [
            { id: "info", title: "Detalhes", desc: `Conteúdo do banner: ${zoneId}`, badge: "i" }
          ]
        };

      default:
        return { title: "Menu", items: [{ id: "close", title: "Fechar", desc: "", badge: "B" }] };
    }
  }

  function setTitle(t) { uiTitle.textContent = t || "Menu"; }

  function renderList(screen) {
    const items = screen.items || [];
    selectedIndex = Math.max(0, Math.min(selectedIndex, items.length - 1));

    const flavor = screen.flavor ? `<div class="content__p">${escapeHtml(screen.flavor)}</div>` : "";

    uiPanel.innerHTML = `
      <div class="content">
        ${flavor}
        <div class="list" id="uiList">
          ${items.map((it, idx) => `
            <div class="item ${idx === selectedIndex ? "is-selected" : ""}" data-idx="${idx}">
              <div class="item__left">
                <div class="item__title">${escapeHtml(it.title)}</div>
                <div class="item__desc">${escapeHtml(it.desc || "")}</div>
              </div>
              <div class="item__right">
                ${it.badge ? `<span class="badge">${escapeHtml(String(it.badge))}</span>` : ""}
                <span class="chev">›</span>
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    `;

    uiPanel.querySelectorAll(".item").forEach((el) => {
      el.addEventListener("click", () => {
        selectedIndex = Number(el.getAttribute("data-idx") || 0);
        updateSelection();
        onA();
      });
    });

    uiHint.textContent = "Use A para selecionar • B para voltar";
  }

  function renderPricing() {
    uiPanel.innerHTML = `
      <div class="content">
        <div class="content__p">
          Me diga o código/nome e o estado, e eu te dou uma <b>estimativa</b> (valor médio).
        </div>

        <div class="field">
          <div class="label">Código ou nome da carta</div>
          <input class="input" id="cardQuery" placeholder="Ex: 123/198 ou Charizard EX" autocomplete="off" />
        </div>

        <div class="row">
          <div class="field">
            <div class="label">Estado</div>
            <input class="input" id="cardCondition" placeholder="Ex: NM / LP / MP" autocomplete="off" />
          </div>
          <div class="field">
            <div class="label">Quantidade</div>
            <input class="input" id="cardQty" placeholder="1" inputmode="numeric" autocomplete="off" />
          </div>
        </div>

        <div class="item" id="btnEstimate">
          <div class="item__left">
            <div class="item__title">Calcular estimativa</div>
            <div class="item__desc">No MVP: valor simulado</div>
          </div>
          <div class="item__right">
            <span class="badge">A</span>
            <span class="chev">›</span>
          </div>
        </div>

        <div class="content__p" id="estimateOut" style="display:none;"></div>
      </div>
    `;

    const q = uiPanel.querySelector("#cardQuery");
    const btn = uiPanel.querySelector("#btnEstimate");
    const out = uiPanel.querySelector("#estimateOut");

    setTimeout(() => q?.focus(), 0);
    btn?.addEventListener("click", () => simulateEstimate(out));

    uiHint.textContent = "A: Calcular • B: Voltar";
  }

  function simulateEstimate(outEl) {
    if (!outEl) return;
    const query = uiPanel.querySelector("#cardQuery")?.value?.trim() || "Carta";
    const cond = uiPanel.querySelector("#cardCondition")?.value?.trim() || "NM";
    const qty = uiPanel.querySelector("#cardQty")?.value?.trim() || "1";

    const base = 49.9;
    const mult =
      cond.toUpperCase() === "NM" ? 1.0 :
      cond.toUpperCase() === "LP" ? 0.85 :
      cond.toUpperCase() === "MP" ? 0.65 :
      0.5;

    const total = (base * mult * Number(qty || 1));
    outEl.style.display = "block";
    outEl.innerHTML = `Estimativa para <b>${escapeHtml(query)}</b> (${escapeHtml(cond)} x ${escapeHtml(qty)}): <b>${formatBRL(total)}</b><br><span style="opacity:.8">*valor médio simulado no MVP</span>`;
  }

  function updateSelection() {
    const els = uiPanel.querySelectorAll(".item");
    els.forEach((el, idx) => el.classList.toggle("is-selected", idx === selectedIndex));
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
    }[c]));
  }

  function pushScreen(screen) {
    stack.push(screen);
    selectedIndex = 0;
    renderCurrent();
  }

  function popScreen() {
    if (stack.length > 1) {
      stack.pop();
      selectedIndex = 0;
      renderCurrent();
      return;
    }
    closeUI();
  }

  function renderCurrent() {
    const screen = stack[stack.length - 1];
    if (!screen) return;

    setTitle(screen.title);

    if (screen.view === "pricing") renderPricing();
    else renderList(screen);
  }

  async function openUI({ zoneId }) {
    isOpen = true;
    currentZoneId = zoneId || null;

    uiRoot.classList.add("is-open");
    uiRoot.setAttribute("aria-hidden", "false");

    await ensureCatalog();

    const rootScreen = buildMenuForZone(zoneId);
    stack.length = 0;
    pushScreen(rootScreen);

    window.dispatchEvent(new CustomEvent("ui", { detail: { type: "opened" } }));
  }

  function closeUI() {
    isOpen = false;
    currentZoneId = null;
    stack.length = 0;

    uiRoot.classList.remove("is-open");
    uiRoot.setAttribute("aria-hidden", "true");

    window.dispatchEvent(new CustomEvent("ui", { detail: { type: "closed" } }));
  }

  function buildCartScreen() {
    const cart = loadCart();
    const items = cart.items || [];
    if (!items.length) {
      return {
        title: "Seu carrinho",
        items: [{ id: "back", title: "Voltar", desc: "Retorna ao menu anterior", badge: "B" }],
        flavor: "Carrinho vazio."
      };
    }

    return {
      title: "Seu carrinho",
      items: [
        ...items.map((it, idx) => ({
          id: `cart_${idx}`,
          title: `${it.name} x${it.qty}`,
          desc: `Subtotal: ${formatBRL((Number(it.price) || 0) * (Number(it.qty) || 1))}`,
          badge: formatBRL(Number(it.price) || 0)
        })),
        { id: "back", title: "Voltar", desc: "Retorna ao menu anterior", badge: "B" }
      ],
      flavor: `Total: ${formatBRL(cartTotal())}`
    };
  }

  function onA() {
    if (!isOpen) return;

    const screen = stack[stack.length - 1];
    if (!screen) return;

    if (screen.view === "pricing") {
      simulateEstimate(uiPanel.querySelector("#estimateOut"));
      return;
    }

    const items = screen.items || [];
    const it = items[selectedIndex];
    if (!it) return;

    if (it.id === "start" || it.id === "close" || it.id === "back") {
      if (it.id === "back") popScreen();
      else closeUI();
      return;
    }

    if (currentZoneId === "zone_checkout") {
      if (it.id === "view_cart") { pushScreen(buildCartScreen()); return; }
      if (it.id === "clear_cart") {
        saveCart({ items: [] });
        stack.length = 0;
        pushScreen(buildMenuForZone("zone_checkout"));
        return;
      }
      if (it.id === "go_checkout") {
        pushScreen({
          title: "Checkout (MVP)",
          items: [{ id: "back", title: "Voltar", desc: "Retorna ao menu anterior", badge: "B" }],
          flavor: `No MVP, o checkout é simulado. Total atual: ${formatBRL(cartTotal())}`
        });
        return;
      }
    }

    const product = findProductBySku(currentZoneId, it.id);
    if (product) {
      addToCart(product, 1);
      pushScreen({
        title: "Adicionado!",
        items: [
          { id: "back", title: "Continuar comprando", desc: "Volta para o setor", badge: "✓" },
          { id: "to_cart", title: "Ir ao carrinho", desc: "Abrir caixa/carrinho", badge: "→" }
        ],
        flavor: `${product.name} foi adicionado ao carrinho.`
      });
      return;
    }

    pushScreen({
      title: it.title,
      items: [{ id: "back", title: "Voltar", desc: "Retorna ao menu anterior", badge: "B" }],
      flavor: it.desc
    });
  }

  function onB() {
    if (!isOpen) return;
    popScreen();
  }

  function onKeyDown(e) {
    if (!isOpen) return;

    if (e.key === "Escape") { e.preventDefault(); onB(); return; }
    if (e.key === "Enter") { e.preventDefault(); onA(); return; }

    const screen = stack[stack.length - 1];
    if (!screen || screen.view === "pricing") return;

    const max = (screen.items || []).length - 1;
    if (e.key === "ArrowDown") { e.preventDefault(); selectedIndex = Math.min(max, selectedIndex + 1); updateSelection(); }
    if (e.key === "ArrowUp") { e.preventDefault(); selectedIndex = Math.max(0, selectedIndex - 1); updateSelection(); }
  }

  uiBackdrop?.addEventListener("click", closeUI);
  btnA?.addEventListener("click", onA);
  btnB?.addEventListener("click", onB);
  window.addEventListener("keydown", onKeyDown);

  window.addEventListener("ui", (ev) => {
    const d = ev.detail;
    if (!d) return;
    if (d.type === "open") openUI(d);
    if (d.type === "close") closeUI();
  });

  window.addEventListener("pad", (ev) => {
    const d = ev.detail;
    if (!d || !isOpen) return;
    if (d.type === "A") onA();
    if (d.type === "B") onB();
  });
})();
