import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { BrandLogo } from './BrandLogo';
import './ShowcaseSections.css';

gsap.registerPlugin(ScrollTrigger);

/**
 * Replace with verified business values when ready.
 * Leave `verifiedPrice` / `verifiedMrp` / `verifiedDiscountLabel` undefined
 * until confirmed so no unverified pricing or discount claims are shown.
 */
const PRODUCT_CONFIG = {
  brandName: 'Hikki Pikki Adiwasi Hair Oil',
  netVolume: 'Net Vol. 200 ml',
  orderHref: '#product-order',
  orderLabel: 'Direct Herbal Order',
  verifiedPrice: undefined as string | undefined,
  verifiedMrp: undefined as string | undefined,
  verifiedDiscountLabel: undefined as string | undefined,
};

const FEATURE_HIGHLIGHTS = [
  { id: 'natural', label: '100%\nNatural' },
  { id: 'chemicals', label: 'No\nChemicals' },
  { id: 'mineral-free', label: 'Mineral\nOil Free' },
  { id: 'hair-types', label: 'For All\nHair Types' },
] as const;

const RIGHT_BENEFITS = [
  { id: 'growth', label: 'Promotes Hair Growth' },
  { id: 'hairfall', label: 'Reduces Hair Fall' },
  { id: 'dandruff', label: 'Controls Dandruff' },
  { id: 'roots', label: 'Strengthens Hair Roots' },
] as const;

const TRUST_COLUMNS = [
  { id: 'customers', value: 'Trusted', label: 'Happy Customers' },
  { id: 'ingredients', value: 'Pure', label: 'Herbal Ingredients' },
  { id: 'formulation', value: '100%', label: 'Natural Formulation' },
  { id: 'rating', value: 'Verified', label: 'Customer Rating' },
] as const;

const KEY_INGREDIENTS = [
  { name: 'Bhringraj', image: '/images/ingredient-bhringraj.jpg' },
  { name: 'Amla', image: '/images/ingredient-amla.jpg' },
  { name: 'Brahmi', image: '/images/ingredient-brahmi.jpg' },
  { name: 'Neem', image: '/images/ingredient-neem.jpg' },
  { name: 'Hibiscus', image: '/images/ingredient-hibiscus.jpg' },
  { name: 'Black Sesame', image: '/images/ingredient-sesame.jpg' },
] as const;

const PRODUCT_CHECKLIST = [
  'Reduces Hair Fall',
  'Supports New Hair Growth',
  'Makes Hair Thicker & Stronger',
  'Controls Dandruff & Scalp Itch',
  'Improves Hair Texture & Shine',
] as const;

function FeatureIcon({ id }: { id: (typeof FEATURE_HIGHLIGHTS)[number]['id'] }) {
  switch (id) {
    case 'natural':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M19 5c-7 0-12 4-12 11 0 1.2.2 2.2.5 3 1-.3 2-.5 3-.5 7 0 11-5 11-12 0-.6-.1-1.1-.2-1.5-.7 0-1.5 0-2.3 0Z" />
          <path d="M7 19c1.5-4 4.5-7 9-9" />
        </svg>
      );
    case 'chemicals':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M9 3h6M10 3v5l-4.5 8.2A2 2 0 0 0 7.2 19h9.6a2 2 0 0 0 1.7-2.8L14 8V3" />
          <path d="M4 4l16 16" />
        </svg>
      );
    case 'mineral-free':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M12 3s6 6.8 6 11a6 6 0 1 1-12 0c0-4.2 6-11 6-11Z" />
          <path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5" />
        </svg>
      );
    case 'hair-types':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M12 20V10" />
          <path d="M12 12c-3.5 0-6-2.2-6-5.5 3 0 5.4 1.6 6 5.5Z" />
          <path d="M12 12c3.5 0 6-2.2 6-5.5-3 0-5.4 1.6-6 5.5Z" />
          <path d="M8 20h8" />
        </svg>
      );
  }
}

function BenefitIcon({ id }: { id: (typeof RIGHT_BENEFITS)[number]['id'] }) {
  switch (id) {
    case 'growth':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M4 18c4-1 7-4 8-10 1 6 4 9 8 10" />
          <path d="M12 4v14M9.5 6.5 12 4l2.5 2.5" />
        </svg>
      );
    case 'hairfall':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M5 17c4-1 8-4 14-10" />
          <path d="M15 7h4v4" />
          <path d="M7 10c2 0 3.5 1.5 3.5 3.5" />
        </svg>
      );
    case 'dandruff':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M12 5v14M7 11l5-5 5 5" />
          <circle cx="7" cy="17" r="1" fill="currentColor" />
          <circle cx="17" cy="16" r="1" fill="currentColor" />
        </svg>
      );
    case 'roots':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M12 4v11" />
          <path d="M7 19c1.5-2.5 3.2-4 5-4s3.5 1.5 5 4" />
          <path d="M9 11h6" />
        </svg>
      );
  }
}

function TrustIcon({ id }: { id: (typeof TRUST_COLUMNS)[number]['id'] }) {
  switch (id) {
    case 'customers':
      return (
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M16 19v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 17.5V19" />
          <circle cx="10" cy="7.5" r="3" />
          <path d="M20 19v-1.2a3 3 0 0 0-2.3-2.9" />
          <path d="M15.5 4.7a3 3 0 0 1 0 5.6" />
        </svg>
      );
    case 'ingredients':
      return (
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M19 5c-7 0-12 4-12 11 0 1.2.2 2.2.5 3 1-.3 2-.5 3-.5 7 0 11-5 11-12 0-.6-.1-1.1-.2-1.5-.7 0-1.5 0-2.3 0Z" />
          <path d="M7 19c2-4.5 5-7.5 9.5-9.5" />
        </svg>
      );
    case 'formulation':
      return (
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'rating':
      return (
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.9L12 3Z" />
        </svg>
      );
  }
}

export function ShowcaseSections() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [orderNotice, setOrderNotice] = useState<string | null>(null);

  useEffect(() => {
    const container = rootRef.current;
    if (!container) {
      return;
    }

    const ctx = gsap.context(() => {
      gsap.from('.hp-reveal-showcase', {
        y: 18,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.hp-brand-showcase',
          start: 'top 92%',
          once: true,
        },
      });

      gsap.from('.hp-trust-item', {
        y: 16,
        opacity: 0,
        duration: 0.6,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.hp-trust-bar',
          start: 'top 88%',
          once: true,
        },
      });

      gsap.from('.hp-ingredient-card', {
        y: 22,
        opacity: 0,
        duration: 0.6,
        stagger: 0.07,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.hp-ingredients-grid',
          start: 'top 84%',
          once: true,
        },
      });

      gsap.from('.hp-purchase-card', {
        y: 26,
        opacity: 0,
        duration: 0.75,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.hp-purchase-section',
          start: 'top 84%',
          once: true,
        },
      });
    }, container);

    return () => {
      ctx.revert();
    };
  }, []);

  const handleAddToCart = () => {
    setCartCount((prev) => {
      const next = prev + 1;
      setOrderNotice(`Added to Cart (${next} ${next === 1 ? 'bottle' : 'bottles'} in bag).`);
      return next;
    });
  };

  const handleBuyNow = () => {
    setOrderNotice(
      'Direct herbal order selected for Hikki Pikki Adiwasi Hair Oil (Net Vol. 200 ml).',
    );
  };

  return (
    <div ref={rootRef} className="hp-showcase-root">
      {/* SECTION 1: BRAND SHOWCASE */}
      <section className="hp-brand-showcase" aria-labelledby="brand-showcase-heading">
        <img
          src="/images/showcase-bottle.jpg"
          alt=""
          aria-hidden="true"
          className="hp-showcase-backdrop-img"
        />
        <div className="hp-showcase-left-fade" aria-hidden="true" />
        <div className="hp-showcase-top-blend" aria-hidden="true" />

        <div className="hp-brand-showcase-bg">
          <div className="hp-brand-left hp-reveal-showcase">
            <span className="hp-eyebrow-rule">Our Heritage</span>
            <h2 id="brand-showcase-heading" className="hp-brand-title">
              Hikki Pikki Adiwasi
              <br />
              Hair Oil
            </h2>
            <p className="hp-brand-desc">
              A traditional herbal hair oil made from rare forest herbs, roots and natural
              extracts, inspired by the ancient knowledge of Adivasi communities.
            </p>

            <div className="hp-feature-circles">
              {FEATURE_HIGHLIGHTS.map((item) => (
                <div key={item.id} className="hp-feature-circle-item">
                  <div className="hp-feature-circle-ring">
                    <FeatureIcon id={item.id} />
                  </div>
                  <span className="hp-feature-circle-label">
                    {item.label.split('\n').map((line, idx) => (
                      <span key={line}>
                        {idx > 0 && <br />}
                        {line}
                      </span>
                    ))}
                  </span>
                </div>
              ))}
            </div>

            <a href={PRODUCT_CONFIG.orderHref} className="hp-order-pill-btn">
              <span className="hp-order-pill-icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M6.6 10.8a15.3 15.3 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.24c1.1.36 2.3.55 3.6.55a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.6 21 3 13.4 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.56 3.58a1 1 0 0 1-.25 1.02L6.6 10.8Z" />
                </svg>
              </span>
              <span className="hp-order-pill-copy">
                <span className="hp-order-pill-sub">Call / WhatsApp to Order</span>
                <span className="hp-order-pill-main">{PRODUCT_CONFIG.orderLabel}</span>
              </span>
              <span className="hp-order-pill-arrow" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </a>
          </div>

          <div className="hp-brand-center-spacer" aria-hidden="true" />

          <div className="hp-mobile-bottle-frame hp-reveal-showcase">
            <img
              src="/images/showcase-bottle.jpg"
              alt="Hikki Pikki Adiwasi Hair Oil bottle surrounded by forest herbs, amla, hibiscus, and black sesame"
              className="hp-mobile-bottle-img"
              loading="lazy"
            />
          </div>

          <aside className="hp-brand-right-panel hp-reveal-showcase" aria-label="Product Benefits">
            {RIGHT_BENEFITS.map((benefit) => (
              <div key={benefit.id} className="hp-benefit-row">
                <div className="hp-benefit-gold-circle" aria-hidden="true">
                  <BenefitIcon id={benefit.id} />
                </div>
                <span className="hp-benefit-row-text">{benefit.label}</span>
              </div>
            ))}
          </aside>
        </div>
      </section>

      {/* SECTION 2: TRUST BAR */}
      <section className="hp-trust-bar" aria-label="Quality and Trust Highlights">
        <div className="hp-trust-grid">
          {TRUST_COLUMNS.map((col) => (
            <div key={col.id} className="hp-trust-item">
              <span className="hp-trust-icon" aria-hidden="true">
                <TrustIcon id={col.id} />
              </span>
              <div className="hp-trust-text">
                <span className="hp-trust-value">{col.value}</span>
                <span className="hp-trust-label">{col.label}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 3: KEY INGREDIENTS */}
      <section className="hp-ingredients-section" aria-labelledby="key-ingredients-heading">
        <div className="hp-ingredients-inner">
          <span className="hp-eyebrow-rule">Powered by Nature</span>
          <h2 id="key-ingredients-heading" className="hp-ingredients-title">
            Key Ingredients
          </h2>
          <p className="hp-ingredients-subtitle">
            A powerful blend of rare Adivasi herbs, carefully selected for healthy, strong and
            naturally beautiful hair.
          </p>

          <div className="hp-ingredients-grid">
            {KEY_INGREDIENTS.map((ingredient) => (
              <article key={ingredient.name} className="hp-ingredient-card">
                <div className="hp-ingredient-circle">
                  <img
                    src={ingredient.image}
                    alt={`${ingredient.name} botanical ingredient`}
                    className="hp-ingredient-img"
                    loading="lazy"
                  />
                </div>
                <h3 className="hp-ingredient-name">{ingredient.name}</h3>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: PRODUCT PURCHASE SHOWCASE */}
      <section
        id="product-order"
        className="hp-purchase-section"
        aria-labelledby="purchase-product-heading"
      >
        <div className="hp-purchase-card">
          <div className="hp-purchase-visual">
            <img
              src="/images/product-bundle.jpg"
              alt="Hikki Pikki Adiwasi Hair Oil bottle and packaging box with natural botanicals"
              className="hp-purchase-img"
              loading="lazy"
            />
          </div>

          <div className="hp-purchase-details">
            <span className="hp-eyebrow-rule hp-eyebrow-rule--light">Our Product</span>
            <h2 id="purchase-product-heading" className="hp-purchase-title">
              {PRODUCT_CONFIG.brandName}
            </h2>
            <p className="hp-purchase-desc">
              A complete herbal solution for hair fall, weak roots and slow growth, made with
              traditional Adivasi formulation.
            </p>

            <div className="hp-purchase-meta-row">
              <span className="hp-purchase-price-pill">
                {PRODUCT_CONFIG.verifiedPrice ?? 'Price on Direct Order'}
              </span>
              {PRODUCT_CONFIG.verifiedMrp && (
                <span style={{ textDecoration: 'line-through', opacity: 0.65 }}>
                  {PRODUCT_CONFIG.verifiedMrp}
                </span>
              )}
              {PRODUCT_CONFIG.verifiedDiscountLabel && (
                <span className="hp-purchase-price-pill">
                  {PRODUCT_CONFIG.verifiedDiscountLabel}
                </span>
              )}
              <span className="hp-purchase-volume">{PRODUCT_CONFIG.netVolume}</span>
            </div>

            <div className="hp-purchase-actions">
              <button type="button" className="hp-btn-buy" onClick={handleBuyNow}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="9" cy="20" r="1.5" />
                  <circle cx="18" cy="20" r="1.5" />
                  <path d="M2 3h3l2.2 11h11.3l2-8H6.1" />
                </svg>
                Buy Now
              </button>

              <button type="button" className="hp-btn-cart" onClick={handleAddToCart}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="9" cy="20" r="1.5" />
                  <circle cx="18" cy="20" r="1.5" />
                  <path d="M2 3h3l2.2 11h11.3l2-8H6.1" />
                </svg>
                {cartCount > 0 ? `Add to Cart (${cartCount})` : 'Add to Cart'}
              </button>
            </div>

            {orderNotice && (
              <p className="hp-purchase-feedback" role="status">
                {orderNotice}
              </p>
            )}
          </div>

          <ul className="hp-purchase-checklist" aria-label="Key Formulation Benefits">
            {PRODUCT_CHECKLIST.map((item) => (
              <li key={item} className="hp-checklist-item">
                <span className="hp-check-icon-circle" aria-hidden="true">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="m5 12 4.5 4.5L19 7" />
                  </svg>
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="hp-site-footer">
        <div className="hp-footer-inner">
          <BrandLogo className="hp-footer-logo" />
          <p className="hp-footer-brand-name">{PRODUCT_CONFIG.brandName}</p>
          <p className="hp-footer-tagline">
            Traditional Herbal Formula • Rooted in Forest Alchemy
          </p>
        </div>
      </footer>
    </div>
  );
}
