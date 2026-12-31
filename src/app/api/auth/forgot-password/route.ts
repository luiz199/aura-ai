import { NextRequest, NextResponse } from "next/server"
import jwt from "jsonwebtoken"
import { getDB } from "@/lib/mongodb"
import { jwtSecret } from "@/lib/auth"

const SENT = "Se o email existir, você receberá o link de recuperação."

/** envia pelo Resend. O link só pode chegar na caixa de entrada do dono da conta, nunca na resposta da API */
async function sendLink(to: string, link: string) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to,
      subject: "Redefinir sua senha no Aura AI",
      text: `Para criar uma senha nova, abra este link em até 15 minutos:\n\n${link}\n\nSe você não pediu isso, ignore este email.`,
    }),
  })
  if (!res.ok) console.error("Falha ao enviar email de recuperação:", res.status)
}

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()
    if (typeof email !== "string" || !email) {
      return NextResponse.json({ error: "Email obrigatório" }, { status: 400 })
    }

    if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
      return NextResponse.json({ error: "A recuperação por email ainda não está ativa. Fale com o administrador." }, { status: 503 })
    }

    const db = await getDB()
    const user = await db.collection("users").findOne({ email })
    if (user) {
      const token = jwt.sign({ id: user._id.toString(), purpose: "reset" }, jwtSecret(), { expiresIn: "15m" })
      await db.collection("users").updateOne(
        { _id: user._id },
        { $set: { resetToken: token, resetTokenExpiry: new Date(Date.now() + 15 * 60 * 1000) } },
      )
      await sendLink(user.email, `${process.env.SITE_URL || request.nextUrl.origin}/auth/redefinir-senha?token=${token}`)
    }

    return NextResponse.json({ message: SENT })
  } catch {
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
