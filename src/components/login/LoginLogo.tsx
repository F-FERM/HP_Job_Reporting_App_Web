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
        className="object-contain object-left"
        
      />
    </div>
  );
};

export default LoginLogo;