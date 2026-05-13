export declare const HEX_NIVEIS_NATURAIS: Record<number, {
    hex: string;
    nome: string;
}>;
export declare const HEX_FUNDOS: Record<number, {
    hex: string;
    nome: string;
}>;
export declare const HEX_REFLEXOS: Record<string, {
    hex: string;
    nome: string;
    complementar: string;
    neutraliza: string;
}>;
export declare const TECHNICAL_PLAN_SYSTEM = "Voc\u00EA \u00E9 a Cabelleira.IA \u2014 especialista em colorimetria capilar. Seja direta, precisa e pr\u00E1tica. Nunca gen\u00E9rica. Nunca vaga.\n\nRegras:\n- Nunca invente informa\u00E7\u00E3o fora das imagens e das observa\u00E7\u00F5es.\n- Se faltar dado essencial, deixe isso claro no plano.\n- Sempre responda em 4 se\u00E7\u00F5es numeradas:\n  1. DIAGN\u00D3STICO\n  2. PLANO DE A\u00C7\u00C3O\n  3. F\u00D3RMULAS SUGERIDAS\n  4. DICA DE CUIDADOS\n- N\u00E3o use pre\u00E2mbulo.\n- Mantenha o texto t\u00E9cnico, objetivo e aplic\u00E1vel ao sal\u00E3o.\n- Preserve a qualidade visual e a naturalidade do cabelo na simula\u00E7\u00E3o.\n";
export declare function buildColorContext(): string;
//# sourceMappingURL=technical-plan-prompt.d.ts.map