import Image from "next/image";

export function GodfinLogo() {
  return (
    <span className="godfin-logo">
      <Image src="/dial.webp" alt="" width={38} height={38} unoptimized />
      GODFIN
    </span>
  );
}
