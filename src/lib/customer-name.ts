export function formatCustomerName(name: string): string {
  return name
    .toLocaleLowerCase("pt-BR")
    .replace(/(^|[\s\-’'])(\p{L})/gu, (_, separator: string, letter: string) =>
      separator + letter.toLocaleUpperCase("pt-BR"),
    );
}
