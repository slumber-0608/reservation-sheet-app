import { connection } from "next/server";
import { getJstDate } from "@/lib/date-utils";
import { ReservationSheetApp } from "@/components/ReservationSheetApp";

export default async function Home() {
  await connection();
  return <ReservationSheetApp today={getJstDate()} />;
}

