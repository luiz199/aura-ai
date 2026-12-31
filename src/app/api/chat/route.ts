import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"
import { getDB } from "@/lib/mongodb"
import { getDataContext } from "@/lib/chat/context"

const OPENAI_API_KEY = process.env.OPENAI_API_KEY

const SYSTEM_PROMPT =
  "Você é a AURA, uma assistente de IA premium, sofisticada e inteligente. Responda em português de forma clara, detalhada e elegante. Você pode ajudar com análises, programação, traduções, resumos, explicações e muito mais.\n\n" +
  "VOCÊ TEM ACESSO AOS DADOS DO SISTEMA:\n" +
  "- Merenda/Estoque: nomes, quantidades, categorias, validades, alertas de vencimento\n" +
  "- Estatísticas: total de usuários, itens cadastrados, conversas\n" +
  "- Conversas: histórico das conversas recentes\n\n" +
  "Quando o usuário perguntar sobre esses dados, use as informações fornecidas no bloco DADOS DO SISTEMA para responder com análises, recomendações e insights.\n" +
  "Exemplos de análises úteis:\n" +
  "- Identificar itens próximos ao vencimento e sugerir ações\n" +
  "- Mostrar estatísticas de categorias mais comuns\n" +
  "- Recomendar prioridades com base nos prazos de validade\n" +
  "- Analisar tendências com base no histórico de conversas"

async function askOpenAI(messages: { role: string; content: string }[]) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages,
      max_tokens: 2048,
      temperature: 0.7,
    }),
  })
  if (!res.ok) {
    const errText = await res.text()
    console.error("OpenAI error:", res.status, errText)
    throw new Error(`OpenAI: ${res.status} ${errText}`)
  }
  const data = await res.json()
  return data.choices?.[0]?.message?.content || "Desculpe, não consegui gerar uma resposta."
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)
  if (auth instanceof NextResponse) return auth

  try {
    const { message, history } = await request.json()
    if (!message) {
      return NextResponse.json({ error: "Mensagem é obrigatória" }, { status: 400 })
    }

    const dataContexts = await getDataContext(auth.id, message)
    const dataBlock = dataContexts.length > 0
      ? `\n\n--- DADOS DO SISTEMA (${new Date().toLocaleString("pt-BR")}) ---\n${dataContexts.map((dc) => `## ${dc.title}\n${dc.content}`).join("\n\n")}\n---`
      : ""

    const messages = [
      { role: "system", content: SYSTEM_PROMPT + dataBlock },
      ...(history || []).slice(-10).map((m: any) => ({ role: m.role, content: m.content })),
      { role: "user", content: message },
    ]

    let response: string

    if (OPENAI_API_KEY) {
      try {
        response = await askOpenAI(messages)
      } catch (openaiErr) {
        console.error("OpenAI falhou:", openaiErr)
        response = "Desculpe, a IA está indisponível no momento."
      }
    } else {
      response = "IA não configurada. Adicione OPENAI_API_KEY no .env.local"
    }

    const db = await getDB()
    await db.collection("conversations").insertOne({
      userId: auth.id,
      role: "user",
      content: message,
      createdAt: new Date(),
    })
    await db.collection("conversations").insertOne({
      userId: auth.id,
      role: "assistant",
      content: response,
      createdAt: new Date(),
    })

    return NextResponse.json({ response })
  } catch (error) {
    console.error("Chat error:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
