"use client";

import { useState } from "react";
import { FLAVORS, FlavorId, LOYALTY_GOAL, PIZZA_PRICE, PublicCustomer, REAL_FLAVORS, RealFlavorId } from "@/types";
import { calculateOrderTotal } from "@/lib/pricing";
import { buildOrderMessage, buildWhatsappUrl, formatMoney } from "@/lib/whatsapp";

type Props = { customer: PublicCustomer; businessPhone: string; pixKey: string; promoActive: boolean; availableFlavors: RealFlavorId[]; notServingToday: boolean };
type Quantities = Record<RealFlavorId, number>;
type OrderItem = { flavor: FlavorId; quantity: number; mixedFlavors?: [RealFlavorId, RealFlavorId] };
const emptyQuantities = (): Quantities => ({ calabresa: 0, mussarela: 0, frango_requeijao: 0, chocolate: 0 });

export function CustomerCard({ customer, businessPhone, pixKey, promoActive, availableFlavors, notServingToday }: Props) {
  const [modalOpen, setModalOpen] = useState(false);
  const [quantities, setQuantities] = useState<Quantities>(emptyQuantities);
  const [mixedItems, setMixedItems] = useState<OrderItem[]>([]);
  const [rewardFlavor, setRewardFlavor] = useState<FlavorId>("calabresa");
  const [rewardMixedFlavors, setRewardMixedFlavors] = useState<[RealFlavorId, RealFlavorId] | null>(null);
  const [mixedSelection, setMixedSelection] = useState<RealFlavorId[]>([]);
  const [mixedTarget, setMixedTarget] = useState<"paid" | "reward" | null>(null);
  const [rewardStage, setRewardStage] = useState<"reward" | "additional">("reward");
  const [sending, setSending] = useState(false);
  const isRewardOrder = customer.rewardAvailable;
  const available = REAL_FLAVORS.filter((flavor) => availableFlavors.includes(flavor.id));
  const savory = available.filter((flavor) => flavor.category === "savory");
  const mixedAvailable = savory.length >= 2;
  const needsMixedSelection = savory.length >= 3;
  const items: OrderItem[] = [...available.map((f) => ({ flavor: f.id, quantity: quantities[f.id] })), ...mixedItems];
  const price = calculateOrderTotal(items, promoActive);
  const remaining = LOYALTY_GOAL - customer.loyaltyPoints;

  if (notServingToday) {
    return <div style={{ maxWidth: 480, margin: "0 auto", minHeight: "100vh", background: "var(--dough)" }}>
      <div style={{ background: "var(--char)", color: "var(--dough)", padding: "28px 22px 34px" }}><p style={{ fontSize: 13, color: "var(--cheese)", fontWeight: 600, margin: "0 0 6px" }}>Pizzas Viver Canoas</p><h1 style={{ margin: 0, fontSize: 26, fontWeight: 600 }}>Olá, {customer.name}!</h1><p style={{ marginTop: 2, fontSize: 15, color: "rgba(251,243,230,0.7)" }}>Bloco {customer.block} — Apartamento {customer.apartment}</p></div>
      <div style={{ margin: "-20px 16px 0", background: "white", borderRadius: 20, boxShadow: "var(--shadow)", padding: "24px 20px", position: "relative", zIndex: 2, textAlign: "center" }}>
        <div style={{ fontSize: 48, lineHeight: 1, marginBottom: 14 }}>🍕</div>
        <h2 style={{ margin: "0 0 10px", fontSize: 23, color: "var(--crust)" }}>Hoje não estamos atendendo</h2>
        <p style={{ margin: 0, color: "var(--crust-soft)", fontSize: 15, lineHeight: 1.55 }}>Nosso forno está descansando hoje, mas amanhã voltamos com o expediente normal e com tudo pronto para receber seu pedido.</p>
        <div style={{ marginTop: 18, padding: "12px 14px", borderRadius: 12, background: "#fff0c2", color: "var(--crust)", fontSize: 14, fontWeight: 600 }}>Volte amanhã — esperamos você! 💛</div>
      </div>
      <div style={{ margin: "22px 16px", background: "white", borderRadius: 20, boxShadow: "var(--shadow)", padding: "20px" }}><p style={{ margin: "0 0 10px", color: "var(--crust-soft)", fontSize: 13.5 }}>Seu cartão fidelidade continua salvo:</p><div style={{ fontSize: 32, fontWeight: 600 }}>{customer.loyaltyPoints}<small style={{ fontSize: 16, fontWeight: 400, color: "var(--crust-soft)" }}>/{LOYALTY_GOAL} pizzas</small></div><div style={{ display: "flex", gap: 7, marginTop: 12, flexWrap: "wrap" }}>{Array.from({ length: LOYALTY_GOAL }).map((_, i) => <span key={i} role="img" aria-label={i < customer.loyaltyPoints ? "Pizza acumulada" : "Pizza restante"} style={{ fontSize: 22, lineHeight: 1, filter: i < customer.loyaltyPoints ? "none" : "grayscale(1)", opacity: i < customer.loyaltyPoints ? 1 : 0.35 }}>🍕</span>)}</div></div>
    </div>;
  }

  function updateQty(flavor: RealFlavorId, delta: number) { setQuantities((prev) => ({ ...prev, [flavor]: Math.max(0, prev[flavor] + delta) })); }
  function openOrderModal() { setQuantities(emptyQuantities()); setMixedItems([]); setRewardFlavor(available[0]?.id ?? "calabresa"); setRewardMixedFlavors(null); setRewardStage(isRewardOrder ? "reward" : "additional"); setMixedTarget(null); setModalOpen(true); }
  function selectMixed(target: "paid" | "reward") {
    if (mixedAvailable && !needsMixedSelection) {
      const pair = [savory[0].id, savory[1].id] as [RealFlavorId, RealFlavorId];
      if (target === "reward") { setRewardFlavor("mista"); setRewardMixedFlavors(pair); }
      else setMixedItems((prev) => [...prev, { flavor: "mista", quantity: 1, mixedFlavors: pair }]);
      setMixedTarget(null);
      return;
    }
    setMixedTarget(target);
    setMixedSelection(target === "reward" && rewardMixedFlavors ? [...rewardMixedFlavors] : []);
  }
  function toggleMixedFlavor(flavor: RealFlavorId) { setMixedSelection((prev) => prev.includes(flavor) ? prev.filter((id) => id !== flavor) : prev.length < 2 ? [...prev, flavor] : prev); }
  function confirmMixed() {
    if (mixedSelection.length !== 2) return;
    const pair = mixedSelection as [RealFlavorId, RealFlavorId];
    if (mixedTarget === "reward") { setRewardFlavor("mista"); setRewardMixedFlavors(pair); }
    else setMixedItems((prev) => [...prev, { flavor: "mista", quantity: 1, mixedFlavors: pair }]);
    setMixedTarget(null);
  }
  function removeMixed(index: number) { setMixedItems((prev) => prev.filter((_, i) => i !== index)); }

  async function handleSendWhatsapp() {
    setSending(true);
    const reward = isRewardOrder ? rewardFlavor : null;
    const { message } = buildOrderMessage({ customer, items, rewardFlavor: reward, rewardMixedFlavors, pixKey, promoActive });
    const whatsappUrl = buildWhatsappUrl(businessPhone, message);
    const win = window.open("", "_blank");
    if (!win) { setSending(false); alert("Não consegui abrir o WhatsApp automaticamente. Toque no botão novamente."); return; }
    const validation = await fetch("/api/public/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: customer.uniqueToken, items, rewardFlavor: reward, rewardMixedFlavors, validateOnly: true }) });
    if (!validation.ok) { win.close(); setSending(false); const error = await validation.json().catch(() => ({})); alert(error.error ?? "Um sabor ficou indisponível. Atualize a página e escolha novamente."); return; }
    win.location.href = whatsappUrl;
    setModalOpen(false); setSending(false);
    fetch("/api/public/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: customer.uniqueToken, items, rewardFlavor: reward, rewardMixedFlavors }) }).catch(() => undefined);
  }

  const flavorOptions = available as (typeof FLAVORS)[number][];
  return <div style={{ maxWidth: 480, margin: "0 auto", minHeight: "100vh", background: "var(--dough)" }}>
    <div style={{ background: "var(--char)", color: "var(--dough)", padding: "28px 22px 34px" }}><p style={{ fontSize: 13, color: "var(--cheese)", fontWeight: 600, margin: "0 0 6px" }}>Pizzas Viver Canoas</p><h1 style={{ margin: 0, fontSize: 26, fontWeight: 600 }}>Olá, {customer.name}!</h1><p style={{ marginTop: 2, fontSize: 15, color: "rgba(251,243,230,0.7)" }}>Bloco {customer.block} — Apartamento {customer.apartment}</p></div>
    <div style={{ margin: "-20px 16px 0", background: "white", borderRadius: 20, boxShadow: "var(--shadow)", padding: "22px 20px", position: "relative", zIndex: 2 }}><div style={{ fontSize: 34, fontWeight: 600, lineHeight: 1 }}>{customer.loyaltyPoints}<small style={{ fontSize: 16, fontWeight: 400, color: "var(--crust-soft)" }}>/{LOYALTY_GOAL} pizzas</small></div><div style={{ display: "flex", gap: 7, margin: "14px 0", flexWrap: "wrap" }}>{Array.from({ length: LOYALTY_GOAL }).map((_, i) => <span key={i} role="img" aria-label={i < customer.loyaltyPoints ? "Pizza acumulada" : "Pizza restante"} style={{ fontSize: 22, lineHeight: 1, filter: i < customer.loyaltyPoints ? "none" : "grayscale(1)", opacity: i < customer.loyaltyPoints ? 1 : 0.35 }}>🍕</span>)}</div>{isRewardOrder ? <div style={{ background: "linear-gradient(135deg, var(--tomato), var(--tomato-deep))", color: "white", borderRadius: 16, padding: 18, textAlign: "center" }}><h2 style={{ margin: "0 0 4px", fontSize: 20, color: "var(--cheese)" }}>Você ganhou uma pizza! 🎉</h2><p style={{ margin: 0, fontSize: 14 }}>Escolha seu sabor grátis e decida depois se quer adicionar outras.</p></div> : <p style={{ fontSize: 14.5, color: "var(--crust-soft)", margin: 0 }}>Faltam apenas <b style={{ color: "var(--tomato-deep)" }}>{remaining} pizza{remaining === 1 ? "" : "s"}</b> para você ganhar uma pizza grátis 🎁</p>}<button onClick={openOrderModal} disabled={available.length === 0} style={{ width: "100%", marginTop: 18, background: available.length === 0 ? "var(--crust-soft)" : "var(--tomato)", color: "white", border: "none", padding: 16, borderRadius: 14, fontSize: 16.5, fontWeight: 600, cursor: available.length === 0 ? "default" : "pointer" }}>{available.length === 0 ? "Pedidos indisponíveis" : `🍕 ${isRewardOrder ? "Resgatar minha pizza grátis" : "Fazer pedido"}`}</button></div>
    <div style={{ padding: "22px 20px 40px" }}>{promoActive && available.length > 0 && <div style={{ background: "linear-gradient(135deg, #fff0c2, #ffd36b)", borderRadius: 16, padding: 16, marginBottom: 22, boxShadow: "var(--shadow)" }}><strong style={{ display: "block", fontSize: 17 }}>🔥 Hoje tem promoção!</strong><span style={{ display: "block", fontSize: 21, fontWeight: 700, margin: "4px 0 6px" }}>🍕 2 pizzas por R$ 60</span><span style={{ fontSize: 13.5 }}>A oferta vale para cada par de pizzas pagas.</span></div>}{available.length === 0 ? <div style={{ textAlign: "center", padding: "28px 8px", color: "var(--crust-soft)" }}><strong style={{ display: "block", color: "var(--crust)" }}>No momento estamos sem sabores disponíveis para pedido. 🍕</strong><span>Volte em breve!</span></div> : <><h3 style={{ fontSize: 16, margin: "0 0 12px" }}>Pizzas salgadas</h3>{savory.map((f) => <FlavorRow key={f.id} name={f.name} price={PIZZA_PRICE} />)}{mixedAvailable && <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--line)", fontSize: 15 }}><span>Mista <small style={{ display: "block", color: "var(--crust-soft)" }}>Escolha 2 sabores</small></span><span style={{ color: "var(--tomato-deep)", fontWeight: 600, fontSize: 14 }}>{formatMoney(PIZZA_PRICE)} cada</span></div>} {available.some((f) => f.category === "sweet") && <><h3 style={{ fontSize: 16, margin: "22px 0 4px" }}>Pizza doce</h3>{available.filter((f) => f.category === "sweet").map((f) => <FlavorRow key={f.id} name={f.name} price={PIZZA_PRICE} />)}</>}</>}</div>
    {modalOpen && <div onClick={(e) => { if (e.target === e.currentTarget) setModalOpen(false); }} style={overlay}><div style={sheet}><button onClick={() => setModalOpen(false)} style={closeBtn}>×</button>{mixedTarget ? <MixedPicker flavors={savory} selection={mixedSelection} toggle={toggleMixedFlavor} confirm={confirmMixed} /> : <><h2 style={{ margin: "0 0 16px", fontSize: 21 }}>{isRewardOrder && rewardStage === "reward" ? "Escolha sua pizza grátis 🎁" : "Fazer pedido"}</h2>{isRewardOrder && rewardStage === "reward" ? <><p style={mutedText}>Escolha o sabor da sua recompensa:</p>{flavorOptions.map((f) => <label key={f.id} style={radioRow}><input type="radio" name="rewardFlavor" checked={rewardFlavor === f.id} onChange={() => f.id === "mista" ? selectMixed("reward") : (setRewardFlavor(f.id), setRewardMixedFlavors(null))} />{f.name}</label>)}{mixedAvailable && <button onClick={() => selectMixed("reward")} style={secondaryBtn}>{rewardFlavor === "mista" ? `Mista — ${rewardMixedFlavors?.map((id) => REAL_FLAVORS.find((f) => f.id === id)?.name).join(" + ")}` : "Escolher Mista"}</button>}<div style={{ display: "grid", gap: 9, marginTop: 18 }}><button onClick={handleSendWhatsapp} disabled={sending || (rewardFlavor === "mista" && !rewardMixedFlavors)} style={orderBtn}>Fechar pedido</button><button onClick={() => setRewardStage("additional")} style={{ ...orderBtn, background: "var(--char)" }}>Adicionar +</button></div></> : <><div>{savory.map((f) => <QuantityRow key={f.id} name={f.name} quantity={quantities[f.id]} update={() => updateQty(f.id, 1)} remove={() => updateQty(f.id, -1)} />)}{available.filter((f) => f.category === "sweet").map((f) => <QuantityRow key={f.id} name={f.name} quantity={quantities[f.id]} update={() => updateQty(f.id, 1)} remove={() => updateQty(f.id, -1)} />)}{mixedAvailable && <><button onClick={() => selectMixed("paid")} style={{ ...secondaryBtn, marginTop: 12 }}>+ Adicionar Mista (escolher 2 sabores)</button>{mixedItems.map((item, index) => <div key={index} style={summaryRow}><span>{item.quantity}x Mista — {item.mixedFlavors?.map((id) => REAL_FLAVORS.find((f) => f.id === id)?.name).join(" + ")}</span><button onClick={() => removeMixed(index)} style={removeBtn}>Remover</button></div>)}</>}</div>{promoActive && price.paidPizzaCount > 0 && <div style={promoSummary}>{price.promoPairs > 0 && <div>{price.promoPairs * 2} pizzas — Promoção 2 por R$ 60</div>}{price.regularPizzas > 0 && <div>{price.regularPizzas} pizza{price.regularPizzas === 1 ? "" : "s"} — {formatMoney(price.regularSubtotal)}</div>}</div>}<div style={totalRow}><span>{isRewardOrder ? "Total (pizzas adicionais)" : "Total"}</span><strong>{formatMoney(price.total)}</strong></div><button onClick={handleSendWhatsapp} disabled={sending || price.paidPizzaCount === 0 && !isRewardOrder} style={{ ...orderBtn, marginTop: 18 }}>{sending ? "Validando pedido..." : "PEDIR PELO WHATSAPP"}</button></>}</>}</div></div>}
  </div>;
}

function FlavorRow({ name, price }: { name: string; price: number }) { return <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--line)", fontSize: 15 }}><span>{name}</span><span style={{ color: "var(--tomato-deep)", fontWeight: 600, fontSize: 14 }}>{formatMoney(price)} cada</span></div>; }
function QuantityRow({ name, quantity, update, remove }: { name: string; quantity: number; update: () => void; remove: () => void }) { return <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 0", borderBottom: "1px solid var(--line)" }}><span>{name}</span><div style={{ display: "flex", alignItems: "center", gap: 12 }}><button onClick={remove} disabled={quantity <= 0} style={stepperBtnStyle(quantity <= 0)}>−</button><span style={{ minWidth: 18, textAlign: "center", fontWeight: 600 }}>{quantity}</span><button onClick={update} style={stepperBtnStyle(false)}>+</button></div></div>; }
function MixedPicker({ flavors, selection, toggle, confirm }: { flavors: typeof REAL_FLAVORS[number][]; selection: RealFlavorId[]; toggle: (id: RealFlavorId) => void; confirm: () => void }) { return <><h2 style={{ margin: "0 0 8px", fontSize: 21 }}>Escolha os 2 sabores da sua Mista</h2><p style={mutedText}>Selecione exatamente dois sabores salgados diferentes.</p>{flavors.map((f) => <label key={f.id} style={radioRow}><input type="checkbox" checked={selection.includes(f.id)} onChange={() => toggle(f.id)} />{f.name}</label>)}<p style={{ margin: "16px 0 8px", fontSize: 14 }}><strong>Sua Mista:</strong> {selection.map((id) => flavors.find((f) => f.id === id)?.name).join(" + ") || "escolha 2 sabores"}</p><button onClick={confirm} disabled={selection.length !== 2} style={{ ...orderBtn, opacity: selection.length === 2 ? 1 : 0.45 }}>Confirmar</button></>; }

const overlay: React.CSSProperties = { position: "fixed", inset: 0, background: "rgba(36,21,18,0.55)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 50 };
const sheet: React.CSSProperties = { background: "var(--dough)", width: "100%", maxWidth: 480, borderRadius: "22px 22px 0 0", padding: "22px 20px 26px", maxHeight: "88vh", overflowY: "auto", position: "relative" };
const closeBtn: React.CSSProperties = { position: "absolute", top: 16, right: 18, background: "none", border: "none", fontSize: 25, cursor: "pointer", color: "var(--crust-soft)" };
const mutedText: React.CSSProperties = { margin: "-4px 0 14px", color: "var(--crust-soft)", fontSize: 13.5 };
const radioRow: React.CSSProperties = { display: "flex", alignItems: "center", gap: 10, padding: "10px 0", fontSize: 15 };
const orderBtn: React.CSSProperties = { width: "100%", background: "var(--tomato)", color: "white", border: "none", padding: 16, borderRadius: 14, fontSize: 16, fontWeight: 600, cursor: "pointer" };
const secondaryBtn: React.CSSProperties = { width: "100%", background: "white", color: "var(--tomato-deep)", border: "1.5px solid var(--tomato)", padding: 12, borderRadius: 12, fontSize: 14, cursor: "pointer" };
const summaryRow: React.CSSProperties = { display: "flex", justifyContent: "space-between", gap: 8, padding: "10px 0", fontSize: 13.5 };
const removeBtn: React.CSSProperties = { border: "none", background: "none", color: "var(--tomato-deep)", cursor: "pointer" };
const promoSummary: React.CSSProperties = { marginTop: 12, padding: 12, background: "#fff0c2", borderRadius: 10, fontSize: 13.5 };
const totalRow: React.CSSProperties = { display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 18, paddingTop: 14, borderTop: "2px solid var(--crust)" };
function stepperBtnStyle(disabled: boolean): React.CSSProperties { return { width: 34, height: 34, borderRadius: "50%", border: "1.5px solid var(--tomato)", background: "white", color: "var(--tomato)", fontSize: 18, cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.3 : 1, lineHeight: 1 }; }
