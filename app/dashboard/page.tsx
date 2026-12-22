import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardIndexPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  switch (session.role) {
    case "ADMIN":
      redirect("/dashboard/admin");
    case "RECRUITER":
      redirect("/dashboard/recruiter");
    case "COORDINATOR":
      redirect("/dashboard/coordinator");
    default:
      redirect("/dashboard/student");
  }
}
