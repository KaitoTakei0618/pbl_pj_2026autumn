
import AuthBrand from "../../components/auth/AuthBrand";
import AuthGuard from "../../components/auth/AuthGuard";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard mode="guest">

      <main className="auth-layout">

        <section className="auth-visual">

          <div className="auth-message">

            <p className="auth-tagline">
              思い出と、
              <br />
              もっと間近に。
            </p>

            <svg
              className="auth-underline"
              viewBox="0 0 500 35"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M5 28 Q160 2 280 15 T495 5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>

          </div>

        </section>

        <section className="auth-panel-area">

          <div className="auth-panel fade-in">

            <AuthBrand />

            {children}

          </div>

        </section>

      </main>

    </AuthGuard>
  );
}
