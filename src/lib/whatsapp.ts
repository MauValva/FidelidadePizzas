import {
  FlavorId,
  OrderItem,
  PIZZA_PRICE,
  PublicCustomer,
  REAL_FLAVORS,
  RealFlavorId,
} from "@/types";
import { calculateOrderTotal } from "@/lib/pricing";

export function formatMoney(value: number): string {
  return `R$ ${value.toFixed(2).replace(".", ",")}`;
}

function flavorName(id: RealFlavorId): string {
  return REAL_FLAVORS.find((f) => f.id === id)?.name ?? id;
}

function itemName(item: OrderItem): string {
  if (item.flavor !== "mista") return flavorName(item.flavor);
  const mixed = item.mixedFlavors?.map(flavorName).join(" + ") ?? "2 sabores salgados";
  return `Mista (${mixed})`;
}

/**
 * Monta a mensagem de pedido enviada ao WhatsApp do negócio.
 * Cobre os três cenários do briefing: pedido normal, pedido usando a
 * pizza grátis (com ou sem itens adicionais pagos).
 */
export function buildOrderMessage(params: {
  customer: Pick<PublicCustomer, "name" | "block" | "apartment">;
  pixKey?: string;
  items: OrderItem[]; // itens pagos
  rewardFlavor?: FlavorId | null; // preenchido quando é resgate de recompensa
  rewardMixedFlavors?: [RealFlavorId, RealFlavorId] | null;
  promoActive?: boolean;
}): { message: string; total: number } {
  const { customer, items, rewardFlavor, rewardMixedFlavors, pixKey, promoActive = false } = params;
  const nonZeroItems = items.filter((i) => i.quantity > 0);
  const price = calculateOrderTotal(nonZeroItems, promoActive);

  const lines: string[] = ["Olá! Gostaria de fazer um pedido de pizza.", ""];
  lines.push("📦 Entrega:");
  lines.push(`Bloco ${customer.block} — Apartamento ${customer.apartment}`);
  lines.push("");

  lines.push(`Cliente: ${customer.name}`);

  if (rewardFlavor) {
    lines.push("🎁 Pizza grátis:");
    lines.push(`1x ${rewardFlavor === "mista" ? `Mista (${rewardMixedFlavors?.map(flavorName).join(" + ") ?? "2 sabores salgados"})` : flavorName(rewardFlavor)}`);
    if (nonZeroItems.length > 0) {
      lines.push("");
      lines.push("🍕 Pizzas adicionais:");
      nonZeroItems.forEach((i) =>
        lines.push(`${i.quantity}x ${itemName(i)}`),
      );
    }
  } else {
    lines.push("🍕 Pedido:");
    nonZeroItems.forEach((i) =>
      lines.push(`${i.quantity}x ${itemName(i)}`),
    );
  }

  if (price.paidPizzaCount > 0 && promoActive) {
    lines.push("");
    if (price.promoPairs > 0) lines.push(`${price.promoPairs * 2} pizzas — Promoção: ${formatMoney(price.promoSubtotal)}`);
    if (price.regularPizzas > 0) lines.push(`${price.regularPizzas} pizza${price.regularPizzas === 1 ? "" : "s"} — ${formatMoney(price.regularSubtotal)}`);
  }

  lines.push("");
  lines.push(`💰 Total: ${formatMoney(price.total)}`);

  if (pixKey?.trim()) {
    lines.push(
      "",
      `PIX para pagamento: ${pixKey.trim()}`,
      "Envie o comprovante de pagamento por aqui, por favor.",
    );
  }

  return { message: lines.join("\n"), total: price.total };
}

export function buildWhatsappUrl(phone: string, message: string): string {
  const cleanPhone = phone.replace(/\D/g, "");
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function buildLoyaltyUpdateMessage(params: {
  name: string;
  loyaltyPoints: number;
  rewardAvailable: boolean;
  cardUrl: string;
}): string {
  const { name, loyaltyPoints, rewardAvailable, cardUrl } = params;
  if (rewardAvailable) return buildRewardUnlockedMessage({ name, cardUrl });

  return [
    "🍕 Pizzas Viver Canoas — Fidelidade 🍕",
    "",
    `Oi, ${name}! 😊`,
    "",
    "Seu cartão fidelidade foi atualizado.",
    "",
    `🍕 ${loyaltyPoints} / 10 pizzas`,
    "",
    "Continue acumulando e ganhe uma pizza grátis ao completar o cartão! 🎁",
    "",
    "👉 Acesse seu cartão:",
    `🔗 ${cardUrl}`,
  ].join("\n");
}

export function buildRewardUnlockedMessage(params: {
  name: string;
  cardUrl: string;
}): string {
  const { name, cardUrl } = params;
  return [
    "🍕 Pizzas Viver Canoas — Fidelidade 🎉",
    "",
    `Olá, ${name}! 😊`,
    "",
    "🎁 Parabéns! Você completou seu cartão fidelidade!",
    "",
    "Você ganhou 1 pizza grátis 🍕",
    "",
    "Na sua próxima compra, escolha seu sabor favorito:",
    "🍕 Calabresa",
    "🍕 Mussarela",
    "🍕 Mista",
    "",
    "Seu prêmio já está disponível no seu cartão:",
    "",
    `🔗 ${cardUrl}`,
  ].join("\n");
}

export function buildAccessLinkMessage(params: {
  name: string;
  cardUrl: string;
}): string {
  const { name, cardUrl } = params;
  return [
    "🍕 Pizzas Viver Canoas — Fidelidade 🎉",
    "",
    `Olá, ${name}! 😊`,
    "",
    "Criamos um cartão fidelidade exclusivo para você acompanhar suas pizzas e ficar cada vez mais perto de ganhar uma pizza grátis! 🎁🍕",
    "",
    "Nesse link você pode:",
    "✅ Acompanhar sua fidelidade",
    "🍕 Fazer seus pedidos",
    "🎁 Ver quando sua pizza grátis estiver disponível",
    "",
    "Acesse seu cartão:",
    "",
    `🔗 ${cardUrl}`,
  ].join("\n");
}
