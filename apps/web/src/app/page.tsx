import { redirect } from "next/navigation";

export default function Home() {
  // TODO: check auth and redirect appropriately
  redirect("/login");
}
