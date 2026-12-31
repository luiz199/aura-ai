import { NextResponse } from "next/server"
import jwt from "jsonwebtoken"
import { getDB } from "./mongodb"
import { ObjectId } from "mongodb"

/** sem uma chave própria o sistema não assina nem aceita sessões: uma chave padrão no código deixaria qualquer um entrar */
export function jwtSecret(): string {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 16) throw new Error("Configure JWT_SECRET com pelo menos 16 caracteres")
  return secret
}

export interface AuthUser {
  id: string
  nome: string
  email: string
  tipo: string
}

export function signToken(payload: { id: string; email: string }) {
  return jwt.sign(payload, jwtSecret(), { expiresIn: "7d" })
}

export function verifyToken(token: string): { id: string; email: string } | null {
  try {
    const data = jwt.verify(token, jwtSecret()) as { id: string; email: string; purpose?: string }
    // o token de redefinir senha não serve para entrar
    return data.purpose ? null : data
  } catch {
    return null
  }
}

export async function requireAuth(request: Request): Promise<AuthUser | NextResponse> {
  const authHeader = request.headers.get("authorization")
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null

  if (!token) {
    return NextResponse.json({ error: "Token não fornecido" }, { status: 401 }) as any
  }

  const decoded = verifyToken(token)
  if (!decoded) {
    return NextResponse.json({ error: "Token inválido" }, { status: 401 }) as any
  }

  const db = await getDB()
  const user = await db.collection("users").findOne({ _id: new ObjectId(decoded.id) })

  if (!user) {
    return NextResponse.json({ error: "Usuário não encontrado" }, { status: 401 }) as any
  }

  return {
    id: user._id.toString(),
    nome: user.nome,
    email: user.email,
    tipo: user.tipo,
  }
}
