# Política de segurança

## Versões suportadas

Só a versão atual da branch `main`, que é a que roda em produção em <https://qrcode.neojr.com>.
Versões antigas e forks não recebem correção.

## Como reportar uma vulnerabilidade

**Não abra uma issue pública** para falhas de segurança. Use um destes canais privados:

1. **GitHub**: aba *Security* → *Report a vulnerability* (relato privado).
2. **E-mail**: contato@neojr.com, com o assunto `[segurança] qrcode-sys`.

Inclua, se possível:

- o tipo de falha (ex.: IDOR, XSS, injeção) e onde ela está (rota, arquivo ou componente);
- os passos para reproduzir, ou uma prova de conceito mínima;
- o impacto que você enxerga.

## O que esperar

- Confirmação de recebimento em até **3 dias úteis**.
- Uma avaliação inicial em até **7 dias**, dizendo se a falha foi confirmada e o plano de correção.
- Crédito no registro da correção, se você quiser.

## Escopo

**Dentro**: o código deste repositório e a instância em `qrcode.neojr.com`.

**Fora**:

- negação de serviço (DoS/DDoS) e testes de carga;
- engenharia social, phishing e ataques físicos;
- relatórios automáticos de scanner sem prova de impacto;
- falhas em serviços de terceiros (Google, Microsoft, Cloudflare), que devem ser reportadas a eles.

## Pesquisa de boa-fé

Testes feitos de boa-fé, dentro do escopo, sem acessar ou alterar dados de outros usuários e
sem degradar o serviço, não serão alvo de nenhuma ação. Use suas próprias contas para testar.
