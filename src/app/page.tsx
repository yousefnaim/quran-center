import { redirect } from "next/navigation";

import { ROLE_HOME } from "@/features/auth/routes";
import { getCurrentUser } from "@/features/auth/session";

export default async function HomePage() {
  const user = await getCurrentUser();
  redirect(user ? ROLE_HOME[user.role] : "/login");
}
