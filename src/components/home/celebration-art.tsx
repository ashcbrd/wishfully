import Image from "next/image";

export function CelebrationArt({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`celebration-art${compact ? " compact-art" : ""}`}
      data-motion-part={compact || undefined}
      aria-hidden="true"
    >
      <span className="orbit orbit-one" />
      <span className="orbit orbit-two" />
      <span className="art-spark spark-one" />
      <span className="art-spark spark-two" />
      <span className="art-orb" />
      <div className="art-object art-gift">
        <Image
          src="/celebration/gift.webp"
          alt=""
          width={1280}
          height={1280}
          sizes={compact ? "200px" : "(max-width: 700px) 260px, 480px"}
          loading={compact ? "lazy" : "eager"}
        />
      </div>
      <div className="art-object art-envelope">
        <div className="art-float">
          <Image
            src="/celebration/envelope.webp"
            alt=""
            width={1280}
            height={1280}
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
          src="/celebration/heart.webp"
          alt=""
          width={1280}
          height={1280}
          sizes={compact ? "160px" : "(max-width: 700px) 160px, 300px"}
          loading={compact ? "lazy" : "eager"}
        />
      </div>
      <span className="art-ticket">A little wish. A lovely surprise.</span>
    </div>
  );
}
