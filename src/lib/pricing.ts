import { OrderItem, PIZZA_PRICE } from "@/types";

export const PROMO_PAIR_PRICE = 60;

export type OrderPriceBreakdown = {
  paidPizzaCount: number;
  promoPairs: number;
  regularPizzas: number;
  promoSubtotal: number;
  regularSubtotal: number;
  total: number;
};

export function calculateOrderTotal(
  items: Pick<OrderItem, "quantity">[] | number,
  promoActive: boolean,
): OrderPriceBreakdown {
  const paidPizzaCount = typeof items === "number"
    ? Math.max(0, Math.floor(items))
    : items.reduce((sum, item) => sum + Math.max(0, Math.floor(item.quantity)), 0);
  const promoPairs = promoActive ? Math.floor(paidPizzaCount / 2) : 0;
  const regularPizzas = promoActive ? paidPizzaCount % 2 : paidPizzaCount;
  const promoSubtotal = promoPairs * PROMO_PAIR_PRICE;
  const regularSubtotal = regularPizzas * PIZZA_PRICE;

  return {
    paidPizzaCount,
    promoPairs,
    regularPizzas,
    promoSubtotal,
    regularSubtotal,
    total: promoSubtotal + regularSubtotal,
  };
}
