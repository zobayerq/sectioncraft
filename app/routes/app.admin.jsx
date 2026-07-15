import { Outlet } from "react-router";
import AdminLayout from "../components/AdminLayout";
import adminStyles from "../styles/admin.css?url";

export const links = () => [
  { rel: "stylesheet", href: adminStyles }
];

export default function AdminLayoutRoute() {
  return (
    <AdminLayout>
      <Outlet />
    </AdminLayout>
  );
}
