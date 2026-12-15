import type { NextAuthOptions } from "next-auth";
import GoogleProvider, { type GoogleProfile } from "next-auth/providers/google";
import AzureADProvider from "next-auth/providers/azure-ad";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { prisma } from "@/lib/prisma";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
    // Sem isto, AccessDenied cai na página de erro crua do NextAuth.
    error: "/login",
  },
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    AzureADProvider({
      // Callback fixo em /api/auth/callback/microsoft-entra-id — é a redirect
      // URI já cadastrada no app registration do Azure (nome do provider no
      // Auth.js v5); o default do NextAuth v4 seria "azure-ad", por isso o
      // override explícito aqui em vez de recadastrar a URI no Azure.
      id: "microsoft-entra-id",
      clientId: process.env.AZURE_AD_CLIENT_ID!,
      clientSecret: process.env.AZURE_AD_CLIENT_SECRET!,
      // "common" accepts both personal Microsoft accounts (outlook.com,
      // hotmail.com) and work/school (Entra ID) accounts.
      tenantId: "common",
      // O provider do v4 só liga "state" por padrão; PKCE amarra o code à
      // sessão que iniciou o login (contra interceptação/injeção de code).
      checks: ["pkce", "state"],
    }),
  ],
  callbacks: {
    async signIn({ account, profile }) {
      // E-mail não verificado no Google não entra: impede "reservar" o e-mail
      // de outra pessoa. (A conta é identificada pelo sub, não pelo e-mail, e
      // o vínculo automático por e-mail segue desligado.)
      if (account?.provider === "google") {
        return (profile as GoogleProfile | undefined)?.email_verified === true;
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
};
