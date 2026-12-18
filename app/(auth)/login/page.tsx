import { redirect } from "next/navigation";
import { currentUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { AuthForm } from "./AuthForm";
export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in · C.A.R.E Guardian" };
export default function Login() {
  if (currentUser()) redirect("/");
  return <AuthForm setup={db().users.length === 0} />;
}
