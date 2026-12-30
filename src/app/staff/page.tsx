import React from "react";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default function StaffPage() {
  return <AdminDashboardClient initialTab="scanner" />;
}
