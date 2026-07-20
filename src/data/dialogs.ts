export type DialogBlock = {
  flavor: string;
  items?: Array<{ id: string; title: string; desc: string; badge?: string }>;
};

export const DIALOGS: Record<string, DialogBlock> = {
  zone_welcome: {
    flavor:
      "Bem-vindo à Cozy Spiral! Eu sou Mira. Explore os setores ou peça um atalho para o catálogo. O chão range, o chá está quente.",
    items: [
      { id: "how", title: "Como funciona", desc: "Ande até um balcão, olhe para ele e aperte A", badge: "?" },
      { id: "start", title: "Ok, vou explorar", desc: "Fechar e voltar ao mapa", badge: "✓" },
    ],
  },
  zone_sealed: {
    flavor: "Caixas lacradas da Spiral Series. Cheiro de cartão novo incluso (quase).",
  },
  zone_singles: {
    flavor: "Dois rivais, um fichário e zero consenso sobre sleeved vs. raw.",
  },
  zone_accessories: {
    flavor: "Sleeves, shields e fichários. Sem proteção eu fico nervoso.",
  },
  zone_toys: {
    flavor: "Pelúcias e figures da linha Spiral Friends. Presente seguro.",
  },
  zone_checkout: {
    flavor: "Caixa da loja. Pode revisar o carrinho ou simular o checkout.",
  },
  zone_pricing: {
    flavor: "Eu estimo valores médios da Spiral Series. É simulação de MVP, ok?",
  },
  banner_event: {
    flavor: "Evento semanal: Noite de Draft Spiral — quinta, 19h. Inscrições no balcão.",
    items: [{ id: "info", title: "Anotar mentalmente", desc: "Leve sleeves e um deck baralho-amigável", badge: "i" }],
  },
  banner_sale: {
    flavor: "Promo da semana: 10% em acessórios Cozy Guard até domingo.",
    items: [{ id: "info", title: "Ir aos acessórios", desc: "Fale com o bot do setor", badge: "%" }],
  },
  banner_new: {
    flavor: "Novidade: Harbor Lights booster acabou de chegar. Cheiro de tinta fresca.",
    items: [{ id: "info", title: "Ver lacrados", desc: "Setor de sealed à esquerda", badge: "★" }],
  },
};

export const RIVAL_LINES = [
  "Rival A: “NM só conta se estiver sleeveada.”",
  "Rival B: “Raw é autenticidade. Discordo com elegância.”",
];
