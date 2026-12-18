import { z } from "zod";

/**
 * O Zod 4 tenta gerar código com `new Function` para validar mais rápido. Nossa política de segurança proíbe isso
 * (sem `unsafe-eval`), e o navegador registra a tentativa como erro a cada página com formulário. Sem o atalho,
 * a validação é a mesma, só um pouco mais lenta, o que aqui não importa.
 */
z.config({ jitless: true });
