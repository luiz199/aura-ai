# Aura AI

Assistente com inteligência artificial e controle de merenda escolar em um só painel.

![Controle de merenda](docs/merenda.webp)

## O que faz

- **Chat:** conversa com inteligência artificial, com histórico separado por assunto.
- **Imagens:** envie uma foto e peça uma análise.
- **Merenda escolar:** cadastro de produtos com validade, avisos do que venceu ou está para vencer, edição em lote, importação por CSV e exportação em CSV e JSON.
- **Administração:** usuários e níveis de acesso.
- Interface em português, inglês e espanhol.

![Chat](docs/chat.webp)

## Tecnologias

Next.js 16, React 19, TypeScript, MongoDB, API da OpenAI, Tailwind CSS e Recharts. Autenticação com JWT e bcrypt.

## Como rodar

```bash
npm install
```

Crie um arquivo `.env.local`:

```
MONGODB_URI=
JWT_SECRET=
OPENAI_API_KEY=
```

`JWT_SECRET` precisa ser uma frase longa e só sua.

```bash
npm run dev
```

Abra http://localhost:3000.

<sub>As telas usam dados de exemplo. Os números da página de estatísticas são demonstrativos.</sub>
