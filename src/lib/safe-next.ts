/** Destino depois do login: apenas caminhos do próprio site. */
export function safeNext(value: string | null | undefined, fallback = "/conta"): string {
  // o navegador trata "\" como "/" e ignora tabulações: nada disso é aceito
  if (!value || !/^\/(?![/\\])[^\\\s]*$/.test(value)) return fallback;
  return value;
}
