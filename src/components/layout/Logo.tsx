import Image from "next/image";
import LOGO_SRC from "../../../public/logo/logo.png";

export default function Logo({
  height = 44,
  className = "",
}: {
  height?: number;
  className?: string;
}) {
  return (
    <Image
      src={LOGO_SRC}
      alt="Company logo"
      priority
      className={`block w-auto max-w-full shrink-0 object-contain ${className}`}
      style={{ height, width: "auto" }}
    />
  );
}