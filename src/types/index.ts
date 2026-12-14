export const REAL_FLAVORS = [
  { id: "calabresa", name: "Calabresa", category: "savory" },
  { id: "mussarela", name: "Mussarela", category: "savory" },
  { id: "frango_requeijao", name: "Frango com requeijão", category: "savory" },
  { id: "chocolate", name: "Chocolate", category: "sweet" },
  { id: "alho", name: "Alho", category: "savory" },
  { id: "bacon_milho", name: "Bacon com Milho", category: "savory" },
] as const;

export const MENU_FLAVORS: readonly (typeof REAL_FLAVORS)[number][] = REAL_FLAVORS.filter((flavor) => flavor.id !== "chocolate");
export const DEFAULT_AVAILABLE_FLAVORS: RealFlavorId[] = ["calabresa", "mussarela", "frango_requeijao"];

export const MIXED_FLAVOR = { id: "mista", name: "Mista", category: "virtual" } as const;
export const FLAVORS = [...REAL_FLAVORS, MIXED_FLAVOR] as const;
export type RealFlavorId = (typeof REAL_FLAVORS)[number]["id"];
export type FlavorId = RealFlavorId | "mista";
export type FlavorCategory = (typeof REAL_FLAVORS)[number]["category"];

export const PIZZA_PRICE = 35;
export const LOYALTY_GOAL = 10;

export type OrderItem = {
  flavor: FlavorId;
  quantity: number;
  mixedFlavors?: [RealFlavorId, RealFlavorId];
};

export type AppSettings = {
  business_phone: string;
  pix_key: string;
  promo_two_for_sixty: boolean;
  available_flavors: RealFlavorId[];
  not_serving_today: boolean;
};

export type PublicCustomer = {
  id: string;
  name: string;
  block: string;
  apartment: string;
  loyaltyPoints: number;
  rewardAvailable: boolean;
  uniqueToken: string;
};

export type TransactionType = "purchase" | "reward_redeemed";

// Formato "cru" como vem do Supabase (colunas em snake_case)
export type CustomerListItem = {
  id: string;
  name: string;
  whatsapp: string;
  block: string;
  apartment: string;
  loyalty_points: number;
  reward_available: boolean;
  total_pizzas: number;
  unique_token: string;
  last_purchase_at: string | null;
  created_at: string;
  updated_at: string;
};

export type HistoryItem = {
  id: string;
  type: TransactionType;
  points: number;
  balance_after: number;
  description: string | null;
  created_at: string;
};
