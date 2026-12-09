import Image from "next/image";
import { brandArtwork, brandSparkPath } from "@/components/brand-artwork";

export function CelebrationArt({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`celebration-art${compact ? " compact-art" : ""}`}
      data-motion-part={compact || undefined}
      aria-hidden="true"
    >
      <span className="orbit orbit-one" />
      <span className="orbit orbit-two" />
      {["spark-one", "spark-two"].map((position) => (
        <svg
          key={position}
          className={`art-spark ${position}`}
          viewBox="-50 -50 100 100"
          focusable="false"
        >
          <path d={brandSparkPath} />
        </svg>
      ))}
      <span className="art-disc" />
      <div className="art-object art-gift">
        <Image
          src={brandArtwork.gift}
          alt=""
          width={1200}
          height={1200}
          sizes={compact ? "200px" : "(max-width: 700px) 260px, 480px"}
          loading={compact ? "lazy" : "eager"}
        />
      </div>
      <div className="art-object art-envelope">
        <div className="art-float">
          <Image
            src={brandArtwork.envelope}
            alt=""
            width={1200}
            height={1200}
            sizes={compact ? "300px" : "(max-width: 700px) 350px, 650px"}
            loading={compact ? "lazy" : "eager"}
          />
          <span className="envelope-note">
            For you.
            <br />
            <small>With love.</small>
          </span>
        </div>
      </div>
      <div className="art-object art-heart">
        <Image
          src={brandArtwork.heart}
          alt=""
          width={1200}
          height={1200}
          sizes={compact ? "160px" : "(max-width: 700px) 160px, 300px"}
          loading={compact ? "lazy" : "eager"}
        />
      </div>
      <span className="art-ticket">A few ideas, from me to you.</span>
    </div>
  );
}
