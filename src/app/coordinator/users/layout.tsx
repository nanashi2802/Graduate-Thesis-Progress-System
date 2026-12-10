// Users (C9 and C11 as two tabs, owner decision of 10 Dec 2026): one title and the tabs Accounts and Privacy.
// Each tab is its own route with its own data and access check. The sidebar marks Users on both.
import { RouteTabs } from "@/components/patterns/tabs/route-tabs";

export default function Layout({ children }: LayoutProps<"/coordinator/users">) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold text-foreground">Users</h1>
        <RouteTabs
          label="Users"
          tabs={[
            { label: "Accounts", href: "/coordinator/users" },
            { label: "Privacy", href: "/coordinator/users/privacy" },
          ]}
        />
      </div>
      {children}
    </div>
  );
}
