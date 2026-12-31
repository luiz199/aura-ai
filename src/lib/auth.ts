import { NextResponse } from "next/server"
import jwt from "jsonwebtoken"
import { getDB } from "./mongodb"
import { ObjectId } from "mongodb"

const JWT_SECRET = process.env.JWT_SECRET || "aura-ai-jwt-secret-dev"

export interface AuthUser {
  id: string
  nome: string
  email: string
  tipo: string
}

export function signToken(payload: { id: string; email: string }) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" })
}

export function verifyToken(token: string): { id: string; email: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { id: string; email: string }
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
