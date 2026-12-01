"use client";

import { AppShell } from "../_components/app-shell";
import { AdminScreen } from "../_components/pos/admin-screen";

export default function AdminPage() {
  return (
    <AppShell adminOnly>
      <AdminScreen />
    </AppShell>
  );
}
