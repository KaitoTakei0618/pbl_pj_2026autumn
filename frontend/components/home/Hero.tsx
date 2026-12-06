
export default function Hero() {
  return (
    <section className="home-hero">
      <div className="hero-title-wrapper">
        <h1 className="hero-title">
          思い出と、もっと間近に。
        </h1>

        <svg
          className="hero-underline"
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
  );
}
