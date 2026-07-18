import { redirect } from "next/navigation";
import {
  getChatGPTUser,
  requireChatGPTUser,
  type ChatGPTUser,
} from "@/app/chatgpt-auth";
import { ensureAccount, getUserByEmail } from "./database";
import type { AppUser } from "./types";

function displayNameFor(identity: ChatGPTUser): string {
  return identity.fullName ?? identity.displayName ?? identity.email.split("@")[0];
}

export async function getOptionalAppUser(): Promise<AppUser | null> {
  const identity = await getChatGPTUser();
  if (!identity) return null;
  await ensureAccount(identity.email, displayNameFor(identity));
  return getUserByEmail(identity.email);
}

export async function requireAppUser(returnTo: string): Promise<AppUser> {
  const identity = await requireChatGPTUser(returnTo);
  await ensureAccount(identity.email, displayNameFor(identity));
  const user = await getUserByEmail(identity.email);
  if (!user || user.status !== "ACTIVE") {
    redirect("/account-unavailable");
  }
  return user;
}

export async function requireAdmin(returnTo: string): Promise<AppUser> {
  const user = await requireAppUser(returnTo);
  if (user.role !== "ADMIN") redirect("/home");
  return user;
}
