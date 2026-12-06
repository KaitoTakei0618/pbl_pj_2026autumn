
import Sidebar from "../../components/layout/Sidebar";
import Header from "../../components/layout/Header";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="app-shell">
      <Sidebar />

      <div className="app-content">
        <Header />

        <main className="page-content">
          {children}
        </main>
      </div>
    </div>
  );
}
