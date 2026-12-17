import { connection } from "next/server";
import { auth } from "@/lib/auth";

async function handle(request: Request) {
  await connection();
  return auth().handler(request);
}

export { handle as GET, handle as POST };
