# Como contribuir

Este é um projeto pessoal, mas issues e pull requests são bem-vindos.

## Antes de começar

- **Falha de segurança?** Não abra issue: siga o [SECURITY.md](SECURITY.md).
- **Bug ou ideia?** Abra uma issue usando um dos modelos. Para mudanças grandes, combine na
  issue antes de escrever código.

## Ambiente de desenvolvimento

Siga a seção [Desenvolvimento local](README.md#desenvolvimento-local) do README. Copie o `.env.example` para `.env`
e **nunca** faça commit de um `.env` real.

## Pull requests

1. Crie uma branch a partir da `main` (ex.: `fix/validacao-whatsapp`).
2. Mantenha o PR pequeno e focado em um assunto.
3. Antes de abrir, rode:
   ```bash
   npm run lint
   npx tsc --noEmit
   ```
4. Use mensagens de commit no padrão do histórico: `feat:`, `fix:`, `docs:`, `refactor:`,
   seguido de uma descrição curta em português.
5. Preencha o modelo de PR.

Ao contribuir, você concorda que seu código seja distribuído sob a [licença MIT](LICENSE).
