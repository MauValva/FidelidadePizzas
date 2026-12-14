import { useState } from "react";
import { searchKey } from "@/lib/search";
import { MENU_FLAVORS, RealFlavorId } from "@/types";

type Ingredient = { name: string } & (
  | { amount: number; unit: "g" | "colheres de sopa" | "pontos" }
  | { amount?: undefined; unit: "pitadas" }
);

const base: readonly Ingredient[] = [
  { name: "Molho", amount: 3, unit: "colheres de sopa" },
  { name: "Queijo", amount: 150, unit: "g" },
];

const toppingsByFlavor: Partial<Record<RealFlavorId, readonly Ingredient[]>> = {
  mussarela: [
    { name: "Mussarela", amount: 100, unit: "g" },
    { name: "Manjericão", unit: "pitadas" },
  ],
  calabresa: [
    { name: "Calabresa", amount: 200, unit: "g" },
  ],
  alho: [
    { name: "Mussarela", amount: 80, unit: "g" },
    { name: "Pasta de alho", amount: 13, unit: "pontos" },
  ],
  bacon_milho: [
    { name: "Milho", amount: 150, unit: "g" },
    { name: "Bacon", amount: 80, unit: "g" },
  ],
  frango_requeijao: [
    { name: "Requeijão", amount: 13, unit: "pontos" },
    { name: "Frango", amount: 130, unit: "g" },
  ],
};
const number = new Intl.NumberFormat("pt-BR");
const recipes = [...MENU_FLAVORS].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

export function RecipesPanel() {
  const [search, setSearch] = useState("");
  const [mixed, setMixed] = useState(false);
  const query = searchKey(search);
  const visibleRecipes = recipes.filter(({ name }) => searchKey(name).includes(query));

  return (
    <section aria-label="Receitas de pizza">
      <section aria-labelledby="pizza-base-title" style={{ background: "#fff0c2", borderRadius: 14, padding: 16, marginBottom: 16 }}>
        <h2 id="pizza-base-title" style={{ fontSize: 17, margin: "0 0 6px" }}>Base por pizza</h2>
        <IngredientList ingredients={base} divisor={1} />
      </section>
      <label style={{ display: "grid", gap: 6, fontWeight: 600 }}>
        Buscar sabor
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Ex. calabresa"
          style={{ width: "100%", padding: 12, border: "1px solid var(--line)", borderRadius: 10 }}
        />
      </label>
      <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 14 }}>
        <input type="checkbox" checked={mixed} onChange={(event) => setMixed(event.target.checked)} />
        Pizza mista
      </label>
      <p style={{ margin: "5px 0 18px", color: "var(--crust-soft)", fontSize: 13 }}>
        {mixed ? "Use a base uma vez por pizza. O recheio é por metade." : "Quantidades para uma pizza inteira."}
      </p>

      <div style={{ display: "grid", gap: 12 }}>
        {visibleRecipes.length === 0 && <p role="status">Nenhum sabor encontrado.</p>}
        {visibleRecipes.map(({ id, name }) => {
          const toppings = toppingsByFlavor[id];

          return (
            <article key={id} style={{ background: "white", borderRadius: 14, padding: 16, boxShadow: "var(--shadow)" }}>
              <h2 style={{ fontSize: 17, margin: "0 0 10px" }}>{name}</h2>
              {toppings ? (
                <IngredientList ingredients={toppings} divisor={mixed ? 2 : 1} />
              ) : (
                <p style={{ fontSize: 13, color: "var(--crust-soft)", margin: "10px 0 0" }}>
                  Quantidades do recheio a confirmar.
                </p>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function IngredientList({ ingredients, divisor }: { ingredients: readonly Ingredient[]; divisor: number }) {
  return (
    <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
      {ingredients.map(({ name, amount, unit }) => (
        <li key={name} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "4px 0" }}>
          <span>{name}</span>
          <strong>{amount === undefined ? unit : `${number.format(Math.ceil(amount / divisor))} ${unit}`}</strong>
        </li>
      ))}
    </ul>
  );
}
