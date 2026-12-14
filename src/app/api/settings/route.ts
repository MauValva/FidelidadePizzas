import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminUser } from "@/lib/require-admin";
import { DEFAULT_AVAILABLE_FLAVORS, MENU_FLAVORS, RealFlavorId } from "@/types";

export async function GET() {
  const user = await requireAdminUser();
  if (!user) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const supabase = createAdminClient();
  const { data, error } = await supabase.from("settings").select("*").eq("id", 1).single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function PUT(req: NextRequest) {
  const user = await requireAdminUser();
  if (!user) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { businessPhone, pixKey, promoTwoForSixty, availableFlavors, notServingToday } = await req.json();
  if (!businessPhone) {
    return NextResponse.json({ error: "Telefone é obrigatório." }, { status: 400 });
  }

  const supabase = createAdminClient();
  const validFlavorIds = new Set(MENU_FLAVORS.map((flavor) => flavor.id));
  const normalizedFlavors = Array.isArray(availableFlavors)
    ? [...new Set(availableFlavors.filter((id): id is RealFlavorId => validFlavorIds.has(id)))]
    : DEFAULT_AVAILABLE_FLAVORS;
  const { data, error } = await supabase
    .from("settings")
    .update({
      business_phone: String(businessPhone).replace(/\D/g, ""),
      pix_key: String(pixKey ?? "").trim(),
      promo_two_for_sixty: Boolean(promoTwoForSixty),
      available_flavors: normalizedFlavors,
      not_serving_today: Boolean(notServingToday),
    })
    .eq("id", 1)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
