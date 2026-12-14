import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { calculateOrderTotal } from "@/lib/pricing";
import { DEFAULT_AVAILABLE_FLAVORS, MENU_FLAVORS, RealFlavorId } from "@/types";

type IncomingItem = { flavor: string; quantity: number; mixedFlavors?: string[] };

function validateFlavor(flavor: string, mixedFlavors: string[] | undefined, available: Set<string>, savory: Set<string>) {
  if (flavor === "mista") {
    return savory.size >= 2 && Array.isArray(mixedFlavors) && mixedFlavors.length === 2 && new Set(mixedFlavors).size === 2 && mixedFlavors.every((id) => available.has(id) && savory.has(id));
  }
  return available.has(flavor);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { token, items, rewardFlavor, rewardMixedFlavors, validateOnly } = body ?? {};
  if (!token || !Array.isArray(items)) return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });

  const supabase = createAdminClient();
  const [{ data: customer, error: customerError }, { data: settings }] = await Promise.all([
    supabase.from("customers").select("id").eq("unique_token", token).single(),
    supabase.from("settings").select("promo_two_for_sixty, available_flavors, not_serving_today").eq("id", 1).single(),
  ]);
  if (customerError || !customer) return NextResponse.json({ error: "Cliente não encontrado." }, { status: 404 });
  if (settings?.not_serving_today) return NextResponse.json({ error: "Hoje não estamos atendendo. Voltamos amanhã com o expediente normal." }, { status: 409 });

  const availableIds = Array.isArray(settings?.available_flavors) ? settings.available_flavors : DEFAULT_AVAILABLE_FLAVORS;
  const available = new Set(MENU_FLAVORS.filter(({ id }) => availableIds.includes(id)).map(({ id }) => id));
  const savory = new Set(MENU_FLAVORS.filter((f) => f.category === "savory").map((f) => f.id));
  const nonZeroItems = items.filter((item: IncomingItem) => Number.isInteger(item.quantity) && item.quantity > 0);
  const invalidItem = nonZeroItems.find((item: IncomingItem) => !validateFlavor(item.flavor, item.mixedFlavors, available, savory));
  const validReward = !rewardFlavor || validateFlavor(rewardFlavor, rewardMixedFlavors, available, savory);
  if (invalidItem || !validReward || (!rewardFlavor && nonZeroItems.length === 0)) {
    return NextResponse.json({ error: "Um sabor ficou indisponível ou a composição da Mista é inválida. Atualize a página e escolha novamente." }, { status: 409 });
  }
  if (validateOnly) return NextResponse.json({ valid: true });

  const price = calculateOrderTotal(nonZeroItems, Boolean(settings?.promo_two_for_sixty));
  const { data: order, error: orderError } = await supabase.from("orders").insert({
    customer_id: customer.id,
    items_json: nonZeroItems,
    reward_item: rewardFlavor ?? null,
    total: price.total,
  }).select().single();
  if (orderError) return NextResponse.json({ error: orderError.message }, { status: 500 });
  return NextResponse.json(order, { status: 201 });
}
