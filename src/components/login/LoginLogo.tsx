import Image from "next/image";
import logo from "../../../public/logo/logo.png";

const LoginLogo = () => {
  return (
    <div>
      <Image
        src={logo}
        alt="HP Logo"
        width={200}
        height={40}
        priority
        className="object-contain object-left h-auto w-[130px] sm:w-[160px] lg:w-[200px]"
      />
    </div>
  );
};

export default LoginLogo;