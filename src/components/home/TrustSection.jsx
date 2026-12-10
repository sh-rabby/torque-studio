import { TRUST_BRANDS } from '../../data/siteData';

export default function TrustSection() {
  return (
    <section id="trust">
      <div className="wrap">
        <p className="trust-line reveal">Our team has worked with</p>
        <div className="trust-row reveal" data-d="1">
          {TRUST_BRANDS.map((brand) => (
            <span key={brand} className="trust-name">
              {brand}
            </span>
          ))}
        </div>
        <p className="trust-note reveal" data-d="2">
          Past roles of our team members. No endorsement implied.
        </p>
      </div>
    </section>
  );
}
